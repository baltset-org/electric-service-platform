# 🚀 Настройка сайта electro39.ru для работы с yClients

## ✅ Что нужно сделать для полной работы сайта

### 1. Настройка переменных окружения для backend функций (poehali.dev)

Backend функции работают на платформе poehali.dev. Нужно настроить переменные окружения для каждой функции.

#### Функция: yclients (https://functions.poehali.dev/[ID])

**Необходимые переменные:**
```
YCLIENTS_PARTNER_TOKEN=7a5486c54b7f7d58966b1079974825f7
YCLIENTS_COMPANY_ID=974113
YCLIENTS_API_URL=https://api.yclients.com/api/v1
```

**Как настроить:**
1. Откройте проект в poehali.dev
2. Найдите функцию `yclients`
3. Перейдите в настройки функции → Environment Variables
4. Добавьте все три переменные выше

#### Функция: send-email (https://functions.poehali.dev/844c657d-c59c-4e46-a6dc-f58689204e01)

**Необходимые переменные:**
```
YANDEX_SMTP_USER=ваш_email@yandex.ru
YANDEX_SMTP_PASSWORD=ваш_пароль_приложения
```

**Как настроить:**
1. Создайте пароль приложения в Яндекс ID: https://id.yandex.ru/security/app-passwords
2. Добавьте переменные в настройки функции send-email

#### Функция: send-sms (если используется)

**Необходимые переменные:**
```
SMS_API_KEY=ваш_ключ
SMS_API_URL=https://api.sms.ru/sms/send
```

---

### 2. Настройка nginx для проксирования API

На сервере нужно настроить nginx, чтобы запросы к `/api/*` проксировались на backend функции.

**Создайте файл:** `/etc/nginx/sites-available/electro39.ru-api.conf`

```nginx
# Проксирование API запросов на backend функции
location /api/ {
    # CORS заголовки
    add_header 'Access-Control-Allow-Origin' '*' always;
    add_header 'Access-Control-Allow-Methods' 'GET, POST, PUT, DELETE, OPTIONS' always;
    add_header 'Access-Control-Allow-Headers' 'Content-Type, Authorization, X-YClients-Signature' always;
    
    if ($request_method = 'OPTIONS') {
        return 204;
    }
    
    # Проксирование на соответствующие функции
    location ~ ^/api/yclients {
        proxy_pass https://functions.poehali.dev/[YCLIENTS_FUNCTION_ID];
        proxy_set_header Host functions.poehali.dev;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    location ~ ^/api/send-email {
        proxy_pass https://functions.poehali.dev/844c657d-c59c-4e46-a6dc-f58689204e01;
        proxy_set_header Host functions.poehali.dev;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    location ~ ^/api/send-sms {
        proxy_pass https://functions.poehali.dev/[SMS_FUNCTION_ID];
        proxy_set_header Host functions.poehali.dev;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    location ~ ^/api/orders {
        proxy_pass https://functions.poehali.dev/011a42c8-fcaa-413f-b611-d66cb669ba4e;
        proxy_set_header Host functions.poehali.dev;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    location ~ ^/api/planfix {
        proxy_pass https://functions.poehali.dev/fa59900f-ff39-40ef-99de-7d268159765e;
        proxy_set_header Host functions.poehali.dev;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Общий fallback для других API запросов
    proxy_pass https://functions.poehali.dev/011a42c8-fcaa-413f-b611-d66cb669ba4e;
    proxy_set_header Host functions.poehali.dev;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

**Применить конфигурацию:**
```bash
sudo ln -s /etc/nginx/sites-available/electro39.ru-api.conf /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

### 3. Создание приложения в yClients

1. Откройте: https://developers.yclients.com/
2. Создайте приложение (тип: **Непубличное**)
3. Скопируйте **Partner Token**
4. Найдите **Company ID** в настройках вашего филиала в yClients
5. Добавьте переменные в функцию yclients (см. шаг 1)

---

### 4. Применение миграции базы данных

Если используете Supabase:

1. Откройте Supabase Dashboard
2. Перейдите в SQL Editor
3. Выполните SQL из файла: `db_migrations/V0005__yclients_integration.sql`

---

### 5. Проверка работы

После настройки проверьте:

1. **Создайте тестовую заявку на сайте:**
   - Добавьте услуги в корзину
   - Оформите заказ
   - Заполните все поля

2. **Проверьте в yClients:**
   - Должна появиться новая запись с данными заказа

3. **Проверьте логи:**
   - В консоли браузера (F12 → Console)
   - В логах функций poehali.dev

---

## 🔧 Быстрая проверка конфигурации

### Проверка переменных окружения в функциях:

```bash
# Проверка функции yclients
curl -X GET "https://functions.poehali.dev/[YCLIENTS_FUNCTION_ID]?test=true" \
  -H "Content-Type: application/json"
```

### Проверка nginx конфигурации:

```bash
sudo nginx -t
```

### Проверка доступности API:

```bash
curl -X GET "https://electro39.ru/api/yclients?test=true" \
  -H "Content-Type: application/json"
```

---

## 📝 Чеклист готовности

- [ ] Переменные окружения добавлены в функцию yclients
- [ ] Переменные окружения добавлены в функцию send-email
- [ ] Nginx настроен для проксирования API
- [ ] Приложение создано в yClients
- [ ] Partner Token и Company ID добавлены
- [ ] Миграция БД применена
- [ ] Тестовая заявка создана
- [ ] Запись появилась в yClients

---

**После выполнения всех шагов сайт будет полностью работать с автоматической синхронизацией заявок в yClients!** ✅



