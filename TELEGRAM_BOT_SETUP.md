# 🤖 Настройка Telegram бота для аутентификации

## 📋 Шаг 1: Настройка бота в @BotFather

1. Откройте Telegram и найдите [@BotFather](https://t.me/BotFather)

2. Создайте нового бота или используйте существующего:
   ```
   /newbot
   ```

3. Следуйте инструкциям:
   - Введите имя бота: `Electro39 Auth Bot`
   - Введите username бота: `electro39_bot` (или любое доступное)

4. Получите API токен: `8440709303:AAHnPcx_m5fDj7yrAxhZ-lFvlSTQJu7GHEc` ✅ (уже есть)

5. Настройте Web App для бота:
   ```
   /mybots
   → Выберите вашего бота
   → Bot Settings
   → Menu Button
   → Configure menu button
   ```

6. Укажите URL Web App:
   ```
   https://electro39.ru
   ```

7. Установите описание бота:
   ```
   /setdescription
   → Выберите бота
   → Введите описание:

   🔌 Вызов электрика в Калининграде

   ⚡️ Быстрый заказ услуг электрика
   📱 Отслеживание заказов
   💬 Связь с мастерами
   ```

8. Установите команды бота:
   ```
   /setcommands
   → Выберите бота
   → Введите команды:

   start - Начать работу
   help - Помощь
   services - Список услуг
   myorders - Мои заказы
   ```

## 🚀 Шаг 2: Запуск бота

### Локально (для тестирования)

1. Установите зависимости:
   ```bash
   pip install python-telegram-bot httpx
   ```

2. Запустите бота:
   ```bash
   cd electric-service-automation-main
   python3 telegram_webapp_bot.py
   ```

3. Откройте бота в Telegram и нажмите `/start`

### На сервере (production)

1. Загрузите бота на сервер:
   ```bash
   scp telegram_webapp_bot.py root@176.98.178.109:/root/
   ```

2. Установите зависимости на сервере:
   ```bash
   ssh root@176.98.178.109
   pip3 install python-telegram-bot httpx
   ```

3. Создайте systemd сервис:
   ```bash
   sudo nano /etc/systemd/system/telegram-bot.service
   ```

4. Вставьте конфигурацию:
   ```ini
   [Unit]
   Description=Telegram Auth Bot for Electro39
   After=network.target

   [Service]
   Type=simple
   User=root
   WorkingDirectory=/root
   Environment="WEBAPP_URL=https://electro39.ru"
   Environment="BACKEND_API=https://electro39.ru/api"
   Environment="SUPABASE_URL=https://uidcfmtlgdrtvylrttih.supabase.co"
   ExecStart=/usr/bin/python3 /root/telegram_webapp_bot.py
   Restart=always
   RestartSec=10

   [Install]
   WantedBy=multi-user.target
   ```

5. Запустите сервис:
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable telegram-bot
   sudo systemctl start telegram-bot
   sudo systemctl status telegram-bot
   ```

6. Проверьте логи:
   ```bash
   sudo journalctl -u telegram-bot -f
   ```

## 🔧 Шаг 3: Настройка фронтенда

1. Обновите имя бота в компоненте [TelegramPhoneAuthButton.tsx](src/components/auth/TelegramPhoneAuthButton.tsx:50):
   ```typescript
   const BOT_USERNAME = 'electro39_bot'; // Ваш username бота
   ```

2. Добавьте Telegram Web App script в [index.html](index.html):
   ```html
   <script src="https://telegram.org/js/telegram-web-app.js"></script>
   ```

3. Пересоберите фронтенд:
   ```bash
   npm run build
   ./quick-deploy.sh
   ```

## 🔐 Шаг 4: Настройка Backend API

Backend уже настроен в [backend/telegram-auth/index.py](backend/telegram-auth/index.py)

### Запуск Backend API

1. Установите зависимости:
   ```bash
   pip install fastapi uvicorn httpx
   ```

2. Запустите API:
   ```bash
   cd electric-service-automation-main/backend/telegram-auth
   uvicorn index:app --host 0.0.0.0 --port 8001
   ```

3. Настройте nginx для проксирования `/api`:
   ```nginx
   location /api/ {
       proxy_pass http://127.0.0.1:8001/;
       proxy_http_version 1.1;
       proxy_set_header Upgrade $http_upgrade;
       proxy_set_header Connection 'upgrade';
       proxy_set_header Host $host;
       proxy_cache_bypass $http_upgrade;
   }
   ```

## ✅ Тестирование

1. Откройте бота в Telegram: [@electro39_bot](https://t.me/electro39_bot)

2. Нажмите `/start`

3. Нажмите кнопку "🔐 Войти через Web App"

4. Откроется ваш сайт с автоматической аутентификацией

5. Или нажмите "📱 Отправить номер телефона" для быстрой регистрации

## 🐛 Решение проблем

### Бот не отвечает
- Проверьте, что бот запущен: `sudo systemctl status telegram-bot`
- Проверьте логи: `sudo journalctl -u telegram-bot -f`
- Проверьте токен бота в коде

### Web App не открывается
- Убедитесь, что настроили Menu Button в @BotFather
- Проверьте URL Web App: `https://electro39.ru`
- Убедитесь, что сайт доступен по HTTPS

### Аутентификация не работает
- Проверьте, что Backend API запущен
- Проверьте nginx конфигурацию для `/api`
- Проверьте Supabase подключение

### Не передается номер телефона
- Используйте кнопку "📱 Отправить номер телефона"
- Telegram передаст номер только если он указан в профиле
- Или используйте Web App форму для ввода номера вручную

## 📱 Использование

### Для пользователей:

1. **Первый вход:**
   - Открыть бота в Telegram
   - Нажать "Отправить номер телефона"
   - Автоматически зарегистрироваться в системе

2. **Последующие входы:**
   - Нажать "Войти через Web App"
   - Автоматический вход на сайт

3. **Заказ услуг:**
   - Открыть каталог через бота
   - Выбрать услуги
   - Оформить заказ

4. **Отслеживание заказов:**
   - Команда `/myorders`
   - Получение уведомлений в Telegram

## 🎯 Преимущества

✅ **Быстрая регистрация** - один клик для входа
✅ **Без паролей** - аутентификация через Telegram
✅ **Безопасно** - использует официальный Telegram API
✅ **Удобно** - все в одном месте (заказы, уведомления)
✅ **Автоматизация** - уведомления о статусе заказа

## 📞 Поддержка

При возникновении проблем:
- Проверьте документацию: [claude.md](claude.md)
- Проверьте логи бота
- Проверьте логи backend API
- Свяжитесь с разработчиком

---

**Последнее обновление:** 07.01.2026
**Версия:** 1.0.0
