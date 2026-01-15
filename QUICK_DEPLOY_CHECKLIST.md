# ✅ Чеклист быстрой настройки electro39.ru

## 🚀 Перед деплоем

### 1. Настройка переменных окружения в poehali.dev

#### Функция yclients (найдите ID функции в poehali.dev)
```
YCLIENTS_PARTNER_TOKEN=7a5486c54b7f7d58966b1079974825f7
YCLIENTS_COMPANY_ID=974113
YCLIENTS_API_URL=https://api.yclients.com/api/v1
```

#### Функция send-email
```
YANDEX_SMTP_USER=ваш_email@yandex.ru
YANDEX_SMTP_PASSWORD=ваш_пароль_приложения
```

### 2. Настройка nginx

1. Скопируйте содержимое файла `NGINX_API_CONFIG.conf` в конфигурацию nginx для electro39.ru
2. Замените `[YCLIENTS_FUNCTION_ID]` на реальный ID функции yclients из poehali.dev
3. Проверьте конфигурацию: `sudo nginx -t`
4. Перезагрузите nginx: `sudo systemctl reload nginx`

### 3. Применение миграции БД (если используете Supabase)

Выполните SQL из файла: `db_migrations/V0005__yclients_integration.sql`

---

## 📦 Деплой

```bash
cd /Users/user/Documents/Projects/Github/balt-set.ru
bash auto_deploy_now.sh
```

---

## ✅ После деплоя - проверка

1. Откройте https://electro39.ru
2. Создайте тестовую заявку:
   - Добавьте услуги в корзину
   - Оформите заказ
3. Проверьте в yClients - должна появиться запись

---

## 🔧 Если что-то не работает

### Заявки не синхронизируются с yClients?

1. Проверьте переменные окружения в функции yclients
2. Проверьте логи функции в poehali.dev
3. Проверьте консоль браузера (F12 → Console)

### API запросы не проходят?

1. Проверьте конфигурацию nginx
2. Проверьте, что функции доступны по прямым URL
3. Проверьте CORS настройки

### Email не отправляется?

1. Проверьте переменные YANDEX_SMTP_USER и YANDEX_SMTP_PASSWORD
2. Убедитесь, что пароль приложения создан в Яндекс ID

---

## 📚 Подробные инструкции

См. файл: `DEPLOY_SETUP_YCLIENTS.md`



