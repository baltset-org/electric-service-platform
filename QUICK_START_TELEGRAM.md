# 🚀 Быстрый старт Telegram аутентификации

## ✅ Что уже готово:

1. ✅ **Telegram бот создан** - [telegram_webapp_bot.py](telegram_webapp_bot.py)
2. ✅ **Фронтенд настроен** - автоматическая аутентификация через Telegram
3. ✅ **Backend готов** - [backend/telegram-auth/index.py](backend/telegram-auth/index.py)
4. ✅ **Компонент "Далее"** - [TelegramPhoneAuthButton.tsx](src/components/auth/TelegramPhoneAuthButton.tsx:143)

## 🎯 Как это работает:

### Сценарий 1: Вход через Web App (рекомендуется)
1. Пользователь открывает бота в Telegram
2. Нажимает кнопку "🔐 Войти через Web App"
3. Открывается сайт electro39.ru с автоматическим входом
4. Пользователь видит свой профиль

### Сценарий 2: Вход через номер телефона
1. Пользователь открывает бота в Telegram
2. Нажимает кнопку "📱 Отправить номер телефона"
3. Telegram отправляет номер боту
4. Бот регистрирует/находит пользователя в Supabase
5. Пользователь получает ссылку на сайт с автоматическим входом

### Сценарий 3: Вход с обычного сайта
1. Пользователь открывает сайт electro39.ru
2. Нажимает кнопку "Войти"
3. Видит кнопку "Далее" (Telegram аутентификация)
4. Нажимает "Далее" → открывается Telegram бот
5. Возвращается на сайт через Web App

## 🔧 Настройка за 5 минут:

### Шаг 1: Настройте бота в @BotFather

```
1. Откройте @BotFather в Telegram
2. Отправьте: /mybots
3. Выберите вашего бота (или создайте нового)
4. Нажмите: Bot Settings → Menu Button
5. Введите URL: https://electro39.ru
6. Готово!
```

### Шаг 2: Обновите username бота в коде

Откройте [TelegramPhoneAuthButton.tsx](src/components/auth/TelegramPhoneAuthButton.tsx:50) и замените:

```typescript
const BOT_USERNAME = 'electro39_bot'; // ← Замените на ваш username
```

### Шаг 3: Запустите бота

**Локально (для теста):**
```bash
cd electric-service-automation-main
pip3 install python-telegram-bot httpx
python3 telegram_webapp_bot.py
```

**На сервере (production):**
```bash
# Загрузите бота на сервер
scp telegram_webapp_bot.py root@176.98.178.109:/root/

# Подключитесь к серверу
ssh root@176.98.178.109

# Установите зависимости
pip3 install python-telegram-bot httpx

# Запустите бота в фоне
nohup python3 telegram_webapp_bot.py > /root/telegram_bot.log 2>&1 &

# Или создайте systemd сервис (см. TELEGRAM_BOT_SETUP.md)
```

### Шаг 4: Пересоберите фронтенд

```bash
cd electric-service-automation-main
npm run build
./quick-deploy.sh
```

## 🎉 Готово! Теперь протестируйте:

1. Откройте вашего бота в Telegram
2. Отправьте `/start`
3. Нажмите "🔐 Войти через Web App"
4. Вы должны быть автоматически залогинены на сайте!

## 🔍 Где находится кнопка "Далее"?

**На сайте:**
- Страница: любая (если не залогинен)
- Кнопка "Войти" → Модальное окно
- Внизу модального окна: кнопка **"Далее"** (синяя, с иконкой Telegram)

**Что она делает:**
- Если открыто в Telegram Web App → автоматический вход
- Если открыто в обычном браузере → открывает бота в Telegram

## 📱 API Token вашего бота:

```
8440709303:AAHnPcx_m5fDj7yrAxhZ-lFvlSTQJu7GHEc
```

Этот токен уже прописан в:
- [telegram_webapp_bot.py](telegram_webapp_bot.py:26) (строка 26)
- [backend/telegram-auth/index.py](backend/telegram-auth/index.py:27) (строка 27)

## 🐛 Если что-то не работает:

### Бот не отвечает
```bash
# Проверьте, что бот запущен
ps aux | grep telegram_webapp_bot

# Если нет - запустите заново
python3 telegram_webapp_bot.py
```

### Кнопка "Далее" не работает
1. Проверьте console в браузере (F12)
2. Убедитесь что Telegram SDK загрузился:
   ```javascript
   console.log(window.Telegram?.WebApp)
   ```
3. Если undefined - проверьте что script добавлен в [index.html](index.html:50)

### Не передается номер телефона
- Это нормально! Номер передается только при нажатии "📱 Отправить номер телефона"
- При входе через Web App номер можно запросить позже в профиле

## 📚 Полная документация:

- [TELEGRAM_BOT_SETUP.md](TELEGRAM_BOT_SETUP.md) - Подробная инструкция
- [claude.md](claude.md) - Общая документация проекта

## 💡 Преимущества:

✅ **Без паролей** - аутентификация через Telegram
✅ **Быстро** - один клик для входа
✅ **Безопасно** - использует официальный Telegram API
✅ **Удобно** - уведомления в Telegram о заказах
✅ **Автоматизация** - бот может присылать напоминания

---

**Создано:** 07.01.2026
**Версия:** 1.0.0
**Token:** `8440709303:AAHnPcx_m5fDj7yrAxhZ-lFvlSTQJu7GHEc`
