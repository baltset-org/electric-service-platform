#!/usr/bin/env python3
"""
Telegram Bot для Web App аутентификации
API Token: 8440709303:AAHnPcx_m5fDj7yrAxhZ-lFvlSTQJu7GHEc

Этот бот предоставляет Web App для регистрации/входа пользователей
"""

import asyncio
import logging
import os
import uuid
import time
from typing import Optional, Dict
from telegram import Update, WebAppInfo, KeyboardButton, ReplyKeyboardMarkup, InlineKeyboardButton, InlineKeyboardMarkup
from telegram.ext import Application, CommandHandler, MessageHandler, filters, ContextTypes
import httpx

# Настройка логирования
logging.basicConfig(
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    level=logging.INFO
)
logger = logging.getLogger(__name__)

# Конфигурация
BOT_TOKEN = "8440709303:AAHnPcx_m5fDj7yrAxhZ-lFvlSTQJu7GHEc"
WEBAPP_URL = os.getenv("WEBAPP_URL", "https://electro39.ru")
BACKEND_API = os.getenv("BACKEND_API", "https://electro39.ru/api")
SUPABASE_URL = os.getenv("SUPABASE_URL", "https://uidcfmtlgdrtvylrttih.supabase.co")

# Хранилище токенов (в памяти, для production использовать Redis)
auth_tokens: Dict[str, dict] = {}

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    """Обработчик команды /start - запрашиваем номер телефона"""
    user = update.effective_user

    # Создаем кнопку для отправки номера телефона
    keyboard = [
        [KeyboardButton(
            text="📱 Отправить номер телефона",
            request_contact=True
        )]
    ]
    reply_markup = ReplyKeyboardMarkup(keyboard, resize_keyboard=True, one_time_keyboard=True)

    welcome_message = f"""
🎉 Привет, {user.first_name}!

⚡️ *Электрик в Калининграде*
Быстрый вызов мастера через Telegram

Для входа на сайт отправь свой номер телефона 👇
"""

    await update.message.reply_text(
        welcome_message,
        reply_markup=reply_markup,
        parse_mode='Markdown'
    )

async def help_command(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    """Обработчик команды /help"""
    help_text = """
📚 *Команды бота*

┌─────────────────────┐
│ /start - Главное меню
│ /services - Услуги
│ /myorders - Заказы
│ /help - Помощь
└─────────────────────┘

⚡️ *Что умеет бот:*

• Вход на сайт одной кнопкой
• Заказ услуг электрика
• Отслеживание заказов
• Уведомления о статусе
• Связь с мастером

Начни с команды /start
"""
    await update.message.reply_text(help_text, parse_mode='Markdown')

async def services_command(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    """Показать список услуг"""
    user = update.effective_user
    keyboard = [
        [InlineKeyboardButton(
            "📋 Каталог услуг",
            web_app=WebAppInfo(url=f"{WEBAPP_URL}/products?tg_id={user.id}")
        )],
        [InlineKeyboardButton(
            "🧮 Калькулятор",
            web_app=WebAppInfo(url=f"{WEBAPP_URL}/calculator?tg_id={user.id}")
        )]
    ]
    reply_markup = InlineKeyboardMarkup(keyboard)

    services_text = """
⚡️ *Наши услуги*

┌─────────────────────┐
│ 🔌 Проводка         │
│ 💡 Освещение        │
│ ⚡️ Электрощит       │
│ 🔆 Розетки          │
│ 🏠 Умный дом        │
│ 🔧 Ремонт           │
└─────────────────────┘

Открой каталог 👇
"""

    await update.message.reply_text(
        services_text,
        reply_markup=reply_markup,
        parse_mode='Markdown'
    )

async def button_callback(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    """Обработчик нажатия на инлайн кнопки"""
    query = update.callback_query
    await query.answer()

    if query.data == "request_phone":
        # Показываем кнопку для отправки номера
        keyboard = [
            [KeyboardButton(
                text="📱 Отправить мой номер",
                request_contact=True
            )]
        ]
        reply_markup = ReplyKeyboardMarkup(keyboard, resize_keyboard=True, one_time_keyboard=True)

        await query.message.reply_text(
            "📱 Для быстрой регистрации отправь свой номер телефона\n\n"
            "Нажми кнопку ниже 👇",
            reply_markup=reply_markup
        )

async def handle_contact(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    """Обработчик получения контакта (номера телефона)"""
    contact = update.message.contact
    user = update.effective_user

    if contact:
        phone = contact.phone_number

        # Создаем временный токен для авторизации (действителен 5 минут)
        auth_token = str(uuid.uuid4())
        expires_at = time.time() + 300  # 5 минут

        # Сохраняем токен с данными пользователя
        auth_tokens[auth_token] = {
            "user_id": user.id,
            "phone": phone,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "username": user.username,
            "expires_at": expires_at
        }

        # Отправляем данные на backend для регистрации/входа
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{BACKEND_API}/telegram-auth",
                    json={
                        "phone_number": phone,
                        "telegram_id": user.id,
                        "first_name": user.first_name,
                        "last_name": user.last_name,
                        "username": user.username
                    },
                    timeout=10.0
                )

                if response.status_code == 200:
                    data = response.json()
                    user_name = data.get('user', {}).get('name', user.first_name)
        except Exception as e:
            logger.error(f"Error during authentication: {e}")
            user_name = user.first_name

        # Создаем ссылку с токеном
        auth_url = f"{WEBAPP_URL}/auth?token={auth_token}"

        # Создаем инлайн кнопку
        keyboard = [
            [InlineKeyboardButton(
                "🌐 Войти на сайт",
                url=auth_url
            )]
        ]
        reply_markup = InlineKeyboardMarkup(keyboard)

        # Красивое сообщение с анимацией
        success_message = f"""
✨ *Авторизация готова!*

👤 {user_name}
📱 {phone}

Нажмите на кнопку ниже, чтобы войти на сайт 👇

🔗 Ссылка действительна *5 минут*
"""

        await update.message.reply_text(
            success_message,
            reply_markup=reply_markup,
            parse_mode='Markdown',
            disable_web_page_preview=True
        )

async def handle_web_app_data(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    """Обработчик данных из Web App"""
    data = update.effective_message.web_app_data.data
    logger.info(f"Received Web App data: {data}")

    await update.message.reply_text(
        f"✅ Данные получены!\n\n"
        f"Вы успешно авторизованы в системе."
    )

async def my_orders_command(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    """Показать заказы пользователя"""
    user = update.effective_user

    keyboard = [
        [InlineKeyboardButton(
            "📋 Мои заказы",
            web_app=WebAppInfo(url=f"{WEBAPP_URL}/orders?tg_id={user.id}")
        )],
        [InlineKeyboardButton(
            "➕ Новый заказ",
            web_app=WebAppInfo(url=f"{WEBAPP_URL}/products?tg_id={user.id}")
        )]
    ]
    reply_markup = InlineKeyboardMarkup(keyboard)

    orders_text = """
📦 *Твои заказы*

┌─────────────────────┐
│ Здесь будут твои:   │
│                     │
│ • Текущие заказы    │
│ • История работ     │
│ • Статус выполнения │
└─────────────────────┘

Открой список 👇
"""

    await update.message.reply_text(
        orders_text,
        reply_markup=reply_markup,
        parse_mode='Markdown'
    )

async def error_handler(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    """Обработчик ошибок"""
    logger.error(f"Exception while handling an update: {context.error}")

async def cleanup_expired_tokens():
    """Очистка истёкших токенов"""
    while True:
        current_time = time.time()
        expired = [token for token, data in auth_tokens.items() if data["expires_at"] < current_time]
        for token in expired:
            del auth_tokens[token]
            logger.info(f"Removed expired token: {token}")
        await asyncio.sleep(60)  # Проверка каждую минуту

def main() -> None:
    """Запуск бота"""
    # Создаем приложение
    application = Application.builder().token(BOT_TOKEN).build()

    # Регистрируем обработчики команд
    application.add_handler(CommandHandler("start", start))
    application.add_handler(CommandHandler("help", help_command))
    application.add_handler(CommandHandler("services", services_command))
    application.add_handler(CommandHandler("myorders", my_orders_command))

    # Обработчик инлайн кнопок
    from telegram.ext import CallbackQueryHandler
    application.add_handler(CallbackQueryHandler(button_callback))

    # Обработчик контакта (номера телефона)
    application.add_handler(MessageHandler(filters.CONTACT, handle_contact))

    # Обработчик данных из Web App
    application.add_handler(MessageHandler(filters.StatusUpdate.WEB_APP_DATA, handle_web_app_data))

    # Обработчик ошибок
    application.add_error_handler(error_handler)

    # Запускаем очистку истёкших токенов в фоне
    loop = asyncio.get_event_loop()
    loop.create_task(cleanup_expired_tokens())

    # Запускаем бота
    logger.info("🤖 Bot started successfully!")
    application.run_polling(allowed_updates=Update.ALL_TYPES)

if __name__ == '__main__':
    main()
