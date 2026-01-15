# 🚀 Payload CMS - Админка готова!

## ✅ Настройка завершена

Админка Payload CMS успешно настроена с **Supabase PostgreSQL** и запущена локально.

### 📊 База данных
- **Тип**: Supabase PostgreSQL
- **Подключение**: `postgresql://postgres.uidcfmtlgdrtvylrttih:4Tnndd4d7@aws-1-eu-west-1.pooler.supabase.com:5432/postgres`
- **Статус**: ✅ Подключена и работает автономно

---

## 🎯 Быстрый запуск

### Способ 1: Автоматический скрипт (рекомендуется)

```bash
cd electric-service-automation-main
./setup-and-run-payload.sh
```

### Способ 2: Прямой запуск

```bash
cd electric-service-automation-main/payload-cms
npm run dev
```

### Способ 3: С переменными окружения

```bash
cd electric-service-automation-main/payload-cms

export DATABASE_URL="postgresql://postgres.uidcfmtlgdrtvylrttih:4Tnndd4d7@aws-1-eu-west-1.pooler.supabase.com:5432/postgres"
export PAYLOAD_SECRET="balt-set-payload-secret-2024-secure-key-change-in-production"
export PORT=3002
export PAYLOAD_PUBLIC_SERVER_URL="http://localhost:3002"
export NODE_ENV=development

npm run dev
```

---

## 🌐 Доступ к админке

**URL**: http://localhost:3002/admin

**Порт**: 3002

⏳ **Примечание**: При первом запуске серверу может потребоваться 30-60 секунд для компиляции и подключения к базе данных.

---

## 🔐 Первый вход

### При первом запуске:

1. Откройте http://localhost:3002/admin
2. Payload CMS предложит создать первого администратора
3. Заполните форму:
   - **Email**: `admin@baltset.ru`
   - **Password**: `admin123`
   - **Name**: `Администратор`
   - **Role**: `admin`

### Или создайте через скрипт:

```bash
cd payload-cms
node create-admin.mjs
```

---

## 📋 Доступные коллекции

1. **Users** - Пользователи и администраторы
2. **Orders** - Заказы клиентов
3. **Masters** - Мастера-электрики
4. **Pages** - Страницы сайта
5. **Services** - Услуги электрика
6. **BlogPosts** - Статьи блога
7. **Media** - Медиафайлы

---

## 🔌 API Endpoints

### REST API

```bash
# Получить все услуги
GET http://localhost:3002/api/services

# Получить все заказы
GET http://localhost:3002/api/orders

# Получить всех мастеров
GET http://localhost:3002/api/masters

# Получить страницы
GET http://localhost:3002/api/pages

# Получить статьи блога
GET http://localhost:3002/api/blog-posts

# Получить медиафайлы
GET http://localhost:3002/api/media
```

### GraphQL API

```bash
POST http://localhost:3002/api/graphql
```

---

## 💻 Примеры использования API

### TypeScript/JavaScript

```typescript
// Получение услуг
const getServices = async () => {
  const response = await fetch('http://localhost:3002/api/services')
  const { docs } = await response.json()
  return docs
}

// Создание заказа
const createOrder = async (orderData: any) => {
  const response = await fetch('http://localhost:3002/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(orderData)
  })
  return response.json()
}
```

---

## 🛠️ Полезные команды

```bash
# Запуск dev сервера
npm run dev

# Сборка для продакшна
npm run build

# Запуск продакшн версии
npm run serve

# Тест подключения к БД
npm run test:db

# Генерация TypeScript типов
npm run generate:types

# Создание администратора
node create-admin.mjs
```

---

## 🔐 Безопасность

### ⚠️ Для продакшна обязательно:

1. **Создайте нового администратора** через админку
2. **Измените PAYLOAD_SECRET** (сгенерируйте новый ключ)
3. **Удалите тестовый аккаунт** (admin@baltset.ru)
4. **Настройте CORS** для вашего домена

---

## 🚨 Troubleshooting

### Порт 3002 занят
```bash
# Измените порт
export PORT=3003
npm run dev
```

### Ошибка подключения к БД
```bash
# Проверьте подключение
npm run test:db
```

### Зависимости не установлены
```bash
rm -rf node_modules package-lock.json
npm install
```

---

## 📚 Документация

- `PAYLOAD_SETUP_COMPLETE.md` - Полная инструкция по настройке
- `PAYLOAD_QUICK_START.md` - Быстрый старт
- `PAYLOAD_CMS_COMPLETE.md` - Полная документация
- `payload-cms/SETUP.md` - Техническая документация

---

## ✅ Статус

- ✅ База данных Supabase PostgreSQL подключена
- ✅ PayloadCMS 3.0 настроен
- ✅ Все коллекции созданы
- ✅ API готов к использованию
- ✅ Сервер запущен локально

---

## 🎉 Готово!

Админка **полностью настроена** и **готова к использованию**!

**Откройте**: http://localhost:3002/admin

---

*Настроено автоматически для проекта electric-service-automation*




