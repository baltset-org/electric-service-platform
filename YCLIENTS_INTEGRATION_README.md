# 🔗 Интеграция с yClients API

## 📋 Обзор

Интеграция с yClients API позволяет синхронизировать заявки между сайтом и системой yClients. yClients становится "мозгами" системы заказов - единым источником истины для записей, расписания мастеров и управления статусами.

## 🎯 Возможности

- ✅ Автоматическая синхронизация заявок: сайт → yClients
- ✅ Обработка webhook событий: yClients → сайт
- ✅ Синхронизация статусов заявок
- ✅ Назначение мастеров с синхронизацией
- ✅ Получение доступности мастеров из yClients
- ✅ История синхронизации с возможностью отслеживания

## 📁 Структура файлов

```
backend/yclients/
├── index.py              # Главный handler (webhook + API)
├── yclients_api.py       # Клиент для работы с yClients API
├── yclients_mapping.py   # Маппинг данных между сайтом и yClients
├── yclients_sync.py      # Сервис синхронизации
└── requirements.txt      # Зависимости Python

src/lib/
└── yclientsApi.ts        # Frontend клиент для yClients API

src/contexts/cart/
└── orderOperations.ts    # Добавлен formatOrderForYclients()

db_migrations/
└── V0005__yclients_integration.sql  # Миграция БД для таблиц синхронизации
```

## 🚀 Быстрый старт

### 1. Настройка в yClients

#### Шаг 1: Регистрация в Маркетплейсе
1. Перейдите на https://developers.yclients.com/
2. Создайте аккаунт разработчика
3. Создайте приложение (тип: **"Непубличное"** - обязательно!)
4. В настройках приложения укажите Webhook URL: `https://yourdomain.ru/api/yclients/webhook`

#### Шаг 2: Получение токенов
1. В настройках приложения найдите:
   - Partner Token
   - User Token (опционально)
   - Company ID (ID филиала)

#### Шаг 3: Подключение к филиалу
1. Скопируйте ссылку на приложение из маркетплейса
2. Перейдите по ссылке и нажмите "Подключить" для нужного филиала

### 2. Настройка переменных окружения

Добавьте в `.env` или в переменные окружения сервера:

```env
# YClients API
YCLIENTS_PARTNER_TOKEN=your_partner_token_here
YCLIENTS_USER_TOKEN=your_user_token_here  # опционально
YCLIENTS_COMPANY_ID=your_company_id
YCLIENTS_API_URL=https://api.yclients.com/api/v1

# База данных
DATABASE_URL=postgresql://user:password@host:port/database
```

### 3. Применение миграции БД

Выполните SQL миграцию в Supabase:

```sql
-- Выполните файл db_migrations/V0005__yclients_integration.sql
```

Или через SQL редактор Supabase:
1. Откройте SQL Editor
2. Скопируйте содержимое `V0005__yclients_integration.sql`
3. Выполните запрос

### 4. Установка зависимостей backend

```bash
cd backend/yclients
pip install -r requirements.txt
```

### 5. Настройка маппинга (опционально)

Для правильной синхронизации услуг и мастеров создайте маппинг:

#### Маппинг услуг

```sql
INSERT INTO t_p78209571_electric_service_aut.service_yclients_mapping
(service_id, service_name, yclients_service_id, yclients_service_title, yclients_company_id)
VALUES
('service_1', 'Установка розетки', 123, 'Установка розетки', your_company_id);
```

#### Маппинг мастеров

```sql
INSERT INTO t_p78209571_electric_service_aut.staff_yclients_mapping
(staff_id, staff_name, yclients_staff_id, yclients_staff_name, yclients_company_id)
VALUES
('executor_1', 'Иван Иванов', 456, 'Иван Иванов', your_company_id);
```

#### Маппинг статусов

```sql
INSERT INTO t_p78209571_electric_service_aut.status_yclients_mapping
(site_status, yclients_status_id, yclients_status_title, yclients_company_id)
VALUES
('pending', 0, 'Новая', your_company_id),
('confirmed', 1, 'Подтверждена', your_company_id),
('in-progress', 2, 'В работе', your_company_id),
('completed', 3, 'Завершена', your_company_id),
('cancelled', 4, 'Отменена', your_company_id);
```

## 📡 API Endpoints

### Backend

#### `POST /api/yclients`
Синхронизация заказа в yClients

**Request Body:**
```json
{
  "order_uid": "ORD-123456",
  "customer_name": "Иван Иванов",
  "customer_phone": "+79123456789",
  "customer_email": "ivan@example.com",
  "address": "г. Москва, ул. Примерная, д. 1",
  "scheduled_date": "2024-01-15",
  "scheduled_time": "10:00",
  "items": [
    {
      "name": "Установка розетки",
      "quantity": 2,
      "price": 1500
    }
  ],
  "total_price": 3000,
  "status": "pending",
  "assigned_to": "executor_1",
  "assigned_to_name": "Иван Иванов",
  "client_notes": "Заметки клиента"
}
```

**Response:**
```json
{
  "success": true,
  "yclients_record_id": 789,
  "yclients_client_id": 456,
  "sync_status": "synced"
}
```

#### `POST /api/yclients?webhook=true`
Обработка webhook от yClients

**Request Body:**
```json
{
  "event": "record_updated",
  "record": {
    "id": 789,
    "attendance": 2,
    "staff_id": 456
  }
}
```

#### `GET /api/yclients?availability=true&staff_id=123&date=2024-01-15`
Получение доступности мастера

**Response:**
```json
{
  "data": {
    "date": "2024-01-15",
    "available_sessions": [
      {"time": "09:00", "duration": 60},
      {"time": "10:00", "duration": 60}
    ]
  }
}
```

#### `GET /api/yclients?services=true`
Получение списка услуг из yClients

#### `GET /api/yclients?staff=true`
Получение списка мастеров из yClients

### Frontend

#### `syncOrderToYclients(orderData)`
Синхронизировать заказ с yClients

```typescript
import { syncOrderToYclients } from '@/lib/yclientsApi';

const result = await syncOrderToYclients({
  id: 'ORD-123456',
  customerName: 'Иван Иванов',
  phone: '+79123456789',
  // ... другие поля заказа
});
```

#### `getYclientsAvailability(staffId, date)`
Получить доступность мастера

```typescript
import { getYclientsAvailability } from '@/lib/yclientsApi';

const availability = await getYclientsAvailability(123, '2024-01-15');
```

## 🔄 Автоматическая синхронизация

### Создание заказа

При создании заказа на сайте автоматически:
1. Заказ сохраняется в БД сайта
2. Заказ синхронизируется с yClients (создается запись)
3. Клиент создается/находится в yClients
4. Запись связывается с заказом в БД

### Обновление статуса

При изменении статуса заказа на сайте:
1. Статус обновляется в БД сайта
2. Статус синхронизируется с yClients (обновляется запись)

### Назначение мастера

При назначении мастера на заказ:
1. Мастер назначается в БД сайта
2. Мастер синхронизируется с yClients (обновляется запись)

### Webhook обработка

При изменении записи в yClients:
1. yClients отправляет webhook на `/api/yclients?webhook=true`
2. Система обновляет заказ на сайте
3. Статус и данные синхронизируются

## 📊 Мониторинг

### История синхронизации

Все операции синхронизации сохраняются в таблице `yclients_sync_history`:

```sql
SELECT * FROM t_p78209571_electric_service_aut.yclients_sync_history
WHERE order_uid = 'ORD-123456'
ORDER BY created_at DESC;
```

### Статус синхронизации заказа

```sql
SELECT 
  o.order_uid,
  o.status as site_status,
  yr.yclients_record_id,
  yr.sync_status,
  yr.last_synced_at,
  yr.last_error
FROM t_p78209571_electric_service_aut.orders o
LEFT JOIN t_p78209571_electric_service_aut.yclients_records yr
  ON o.order_uid = yr.order_uid
WHERE o.order_uid = 'ORD-123456';
```

## 🔍 Отладка

### Проверка настроек

```python
from backend.yclients.yclients_api import YClientsConfig

try:
    config = YClientsConfig()
    print(f"Company ID: {config.company_id}")
    print(f"API URL: {config.api_url}")
    print("✅ Настройки корректны")
except Exception as e:
    print(f"❌ Ошибка: {e}")
```

### Тест API подключения

```python
from backend.yclients.yclients_api import YClientsAPI

api = YClientsAPI()
services = api.get_services()
print(f"Найдено услуг: {len(services)}")
```

### Просмотр логов

Все ошибки синхронизации сохраняются в:
- `yclients_sync_history.error_message` - текстовое описание ошибки
- `yclients_records.last_error` - последняя ошибка для заказа

## ⚠️ Важные замечания

1. **Непубличное приложение** - обязательно создайте приложение типа "Непубличное" в маркетплейсе, иначе не сможете устанавливать webhook'и

2. **Webhook URL** - должен быть доступен из интернета по HTTPS

3. **Company ID** - нужен для всех операций, сохраните его в переменных окружения

4. **Обработка ошибок** - система работает даже если yClients временно недоступен, заявка создается на сайте и синхронизируется позже

5. **Idempotency** - при повторных запросах система не создает дубликаты записей

## 📚 Документация

- [YClients API Docs](https://developers.yclients.com/ru/)
- [Маркетплейс yClients](https://yclients.com/developers/)
- [Чеклист интеграции](./YCLIENTS_INTEGRATION_CHECKLIST.md)

## 🆘 Поддержка

Если возникли проблемы:
1. Проверьте логи синхронизации в БД
2. Убедитесь, что все переменные окружения настроены
3. Проверьте, что webhook URL доступен из интернета
4. Проверьте токены и права доступа в yClients

**Контакты:**
- yClients Support: support@yclients.com
- API Support: api@yclients.com





