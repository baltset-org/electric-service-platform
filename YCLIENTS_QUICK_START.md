# ⚡ Быстрый старт: Интеграция yClients

## 🎯 Минимальная настройка (5 минут)

### 1. Регистрация в yClients (2 мин)

1. Перейдите: https://developers.yclients.com/
2. Создайте аккаунт → **Создайте приложение** (тип: **"Непубличное"** ⚠️)
3. В настройках приложения:
   - Webhook URL: `https://yourdomain.ru/api/yclients/webhook`
   - Скопируйте **Partner Token** и **Company ID**

### 2. Переменные окружения (1 мин)

Добавьте в `.env`:

```env
YCLIENTS_PARTNER_TOKEN=your_token
YCLIENTS_COMPANY_ID=your_company_id
YCLIENTS_API_URL=https://api.yclients.com/api/v1
DATABASE_URL=your_db_url
```

### 3. Миграция БД (1 мин)

Выполните в Supabase SQL Editor:

```sql
-- Файл: db_migrations/V0005__yclients_integration.sql
```

### 4. Подключение к филиалу (1 мин)

1. Скопируйте ссылку на приложение из маркетплейса
2. Перейдите по ссылке → Нажмите **"Подключить"**

### 5. Готово! ✅

При создании заказа на сайте он автоматически синхронизируется с yClients!

---

## 🧪 Тест работы

### Создайте тестовую заявку:

1. Откройте сайт
2. Добавьте товар в корзину
3. Оформите заказ
4. Проверьте в yClients - должна появиться запись

### Проверьте в БД:

```sql
SELECT 
  order_uid,
  yclients_record_id,
  sync_status,
  last_synced_at
FROM t_p78209571_electric_service_aut.yclients_records
ORDER BY created_at DESC
LIMIT 5;
```

---

## 🔧 Настройка маппинга (опционально)

Если нужен точный маппинг услуг/мастеров, выполните:

```sql
-- Маппинг услуг (замените ID на реальные)
INSERT INTO t_p78209571_electric_service_aut.service_yclients_mapping
(service_id, service_name, yclients_service_id, yclients_service_title, yclients_company_id)
SELECT 'service_' || id, title, id, title, YOUR_COMPANY_ID
FROM (SELECT id, title FROM yclients_services) t;

-- Маппинг мастеров (замените ID на реальные)
INSERT INTO t_p78209571_electric_service_aut.staff_yclients_mapping
(staff_id, staff_name, yclients_staff_id, yclients_staff_name, yclients_company_id)
SELECT 'executor_' || id, name, id, name, YOUR_COMPANY_ID
FROM (SELECT id, name FROM yclients_staff) t;
```

---

## 📝 Следующие шаги

1. ✅ Проверьте работу синхронизации
2. ✅ Настройте маппинг услуг/мастеров (если нужно)
3. ✅ Настройте webhook в yClients (для двусторонней синхронизации)
4. ✅ Настройте мониторинг (логи, алерты)

---

## 🆘 Проблемы?

### Заказ не синхронизируется?

1. Проверьте логи: `SELECT * FROM yclients_sync_history ORDER BY created_at DESC LIMIT 10;`
2. Проверьте переменные окружения
3. Проверьте токены в yClients

### Webhook не работает?

1. Убедитесь, что URL доступен из интернета (HTTPS)
2. Проверьте настройки приложения в маркетплейсе
3. Проверьте логи backend

### Ошибка авторизации?

1. Проверьте Partner Token
2. Убедитесь, что токен не истек
3. Проверьте права доступа в yClients

---

**Полная документация:** [YCLIENTS_INTEGRATION_README.md](./YCLIENTS_INTEGRATION_README.md)





