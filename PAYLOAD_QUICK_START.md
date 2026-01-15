# 🚀 Payload CMS - Быстрый запуск

## ✅ Админка настроена и запущена!

### 📊 База данных
- **Тип**: Supabase PostgreSQL
- **Подключение**: `postgresql://postgres.uidcfmtlgdrtvylrttih:4Tnndd4d7@aws-1-eu-west-1.pooler.supabase.com:5432/postgres`
- **Статус**: ✅ Подключена

### 🌐 Доступ к админке

**URL**: http://localhost:3002/admin

**Учетные данные для первого входа:**
- Email: `admin@baltset.ru`
- Password: `admin123`

---

## 🎯 Запуск админки

### Вариант 1: Автоматический скрипт (рекомендуется)

```bash
cd electric-service-automation-main
./setup-and-run-payload.sh
```

### Вариант 2: Ручной запуск

```bash
cd electric-service-automation-main/payload-cms

# Установите переменные окружения (если .env не создан)
export DATABASE_URL="postgresql://postgres.uidcfmtlgdrtvylrttih:4Tnndd4d7@aws-1-eu-west-1.pooler.supabase.com:5432/postgres"
export PAYLOAD_SECRET="balt-set-payload-secret-2024-secure-key-change-in-production"
export PORT=3002
export PAYLOAD_PUBLIC_SERVER_URL="http://localhost:3002"
export NODE_ENV=development

# Запустите сервер
npm run dev
```

### Вариант 3: Использование существующего скрипта

```bash
cd electric-service-automation-main
./START_PAYLOAD_ADMIN.sh
```

---

## 📋 Что доступно в админке

### Коллекции (Collections):

1. **Users** (Пользователи)
   - Управление пользователями и администраторами
   - Роли: admin, editor, author

2. **Orders** (Заказы)
   - Управление заказами клиентов
   - Статусы заказов
   - Назначение мастеров

3. **Masters** (Мастера)
   - Профили мастеров-электриков
   - Специализация и контакты

4. **Pages** (Страницы)
   - Управление страницами сайта
   - Блочный редактор контента
   - SEO оптимизация

5. **Services** (Услуги)
   - Услуги электрика
   - Цены и описания
   - Изображения

6. **BlogPosts** (Блог)
   - Статьи блога
   - Rich Text редактор
   - Категории и теги

7. **Media** (Медиа)
   - Библиотека файлов
   - Загрузка изображений

---

## 🔌 API Endpoints

### REST API

Все коллекции доступны через REST API:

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

# Получить пользователей
GET http://localhost:3002/api/users
```

### GraphQL API

```bash
POST http://localhost:3002/api/graphql
```

---

## 💻 Примеры использования API

### TypeScript/JavaScript примеры:

```typescript
// Получение услуг
async function getServices() {
  const response = await fetch('http://localhost:3002/api/services')
  const { docs } = await response.json()
  return docs
}

// Создание заказа
async function createOrder(orderData: any) {
  const response = await fetch('http://localhost:3002/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(orderData)
  })
  return response.json()
}

// Получение услуги по slug
async function getServiceBySlug(slug: string) {
  const response = await fetch(
    `http://localhost:3002/api/services?where[slug][equals]=${slug}`
  )
  const { docs } = await response.json()
  return docs[0]
}
```

---

## 🔐 Безопасность

### ⚠️ Для продакшна обязательно:

1. **Создайте нового администратора**
   - Войдите в админку
   - Users → Create New
   - Заполните данные, роль: admin
   - Сохраните

2. **Измените PAYLOAD_SECRET**
   ```bash
   # Сгенерируйте новый секретный ключ
   openssl rand -base64 32
   ```
   Обновите в `.env` файле

3. **Удалите тестовый аккаунт**
   - Войдите как новый админ
   - Users → найдите admin@baltset.ru
   - Удалите

4. **Настройте CORS для продакшна**
   ```env
   CORS_ORIGINS=https://baltset.ru,https://www.baltset.ru
   ```

---

## 🛠️ Команды

```bash
# Разработка
npm run dev              # Запуск dev сервера

# Продакшн
npm run build            # Сборка проекта
npm run serve            # Запуск продакшн версии

# Утилиты
npm run generate:types   # Генерация TypeScript типов
npm run test:db         # Тест подключения к БД
```

---

## 🚨 Troubleshooting

### Порт 3002 занят
```bash
# Измените порт в .env
PORT=3003

# Или убейте процесс
lsof -ti:3002 | xargs kill -9
```

### Ошибка подключения к БД
```bash
# Проверьте подключение
npm run test:db

# Проверьте DATABASE_URL в .env
```

### Зависимости не установлены
```bash
cd payload-cms
rm -rf node_modules package-lock.json
npm install
```

---

## 📚 Дополнительная документация

- `PAYLOAD_CMS_COMPLETE.md` - Полная документация
- `PAYLOAD_READY.md` - Руководство пользователя
- `payload-cms/SETUP.md` - Техническая документация

---

## ✅ Статус

- ✅ База данных Supabase PostgreSQL подключена
- ✅ PayloadCMS 3.0 настроен
- ✅ Все коллекции созданы
- ✅ API готов к использованию
- ✅ Админка доступна на http://localhost:3002/admin

---

**Готово к работе!** 🎉




