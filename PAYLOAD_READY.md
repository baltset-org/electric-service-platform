# 🎯 PAYLOAD CMS АДМИНКА - ГОТОВА К РАБОТЕ

## ✅ Что сделано автономно:

### 1. **База данных Supabase PostgreSQL** ✅
   - Подключение настроено
   - Автоматические миграции включены
   - Connection pooling настроен

### 2. **Конфигурация PayloadCMS** ✅
   - Next.js 14 с App Router
   - PostgreSQL адаптер
   - SEO плагин
   - Lexical Rich Text Editor
   - CORS настроен

### 3. **Коллекции (модели данных)** ✅
   - 👤 **Users** - Пользователи и администраторы
   - 📦 **Orders** - Заказы клиентов
   - 👨‍🔧 **Masters** - Мастера-электрики
   - 📄 **Pages** - Страницы сайта
   - 🔧 **Services** - Услуги электрика
   - 📝 **BlogPosts** - Статьи блога
   - 🖼️ **Media** - Медиафайлы и изображения

### 4. **Скрипты автоматизации** ✅
   - Скрипт установки
   - Скрипт запуска
   - Тест подключения к БД

---

## 🚀 БЫСТРЫЙ СТАРТ (3 команды)

```bash
# 1. Перейти в корень проекта
cd electric-service-automation-main

# 2. Запустить мастер-скрипт (всё автоматически)
./START_PAYLOAD_ADMIN.sh

# 3. Открыть браузер
# http://localhost:3002/admin
# Email: admin@baltset.ru
# Password: admin123
```

---

## 📂 Файлы проекта

```
electric-service-automation-main/
├── START_PAYLOAD_ADMIN.sh          # 🔥 ГЛАВНЫЙ СКРИПТ ЗАПУСКА
│
└── payload-cms/
    ├── .env                        # Конфигурация (создан автоматически)
    ├── SETUP.md                    # Подробная документация
    ├── install.sh                  # Установка зависимостей
    ├── start-admin.sh              # Запуск сервера
    ├── test-db.mjs                 # Тест БД
    │
    ├── payload.config.ts           # Главная конфигурация
    ├── package.json                # Зависимости
    │
    ├── app/                        # Next.js App Router
    │   └── (payload)/admin/        # Админ панель
    │
    └── src/
        └── collections/            # Модели данных
            ├── Users.ts
            ├── Orders.ts
            ├── Masters.ts
            ├── Pages.ts
            ├── Services.ts
            ├── BlogPosts.ts
            └── Media.ts
```

---

## 🔧 Основные команды

### Из корня проекта:
```bash
./START_PAYLOAD_ADMIN.sh           # Запуск админки (рекомендуется)
```

### Из папки payload-cms:
```bash
npm run dev                        # Запуск dev сервера
npm run build                      # Продакшн сборка
npm run serve                      # Запуск продакшн версии
npm run test:db                    # Тест подключения к БД
npm run generate:types             # Генерация TypeScript типов
```

---

## 🌐 API Endpoints (автоматически)

После запуска доступны REST API endpoints:

```bash
# Пользователи
GET    http://localhost:3002/api/users
POST   http://localhost:3002/api/users
GET    http://localhost:3002/api/users/:id
PATCH  http://localhost:3002/api/users/:id
DELETE http://localhost:3002/api/users/:id

# Заказы
GET    http://localhost:3002/api/orders
POST   http://localhost:3002/api/orders
# ... и т.д. для всех коллекций

# GraphQL
POST   http://localhost:3002/api/graphql
```

---

## 📊 База данных

### Supabase PostgreSQL (настроено автоматически)
```
Host: aws-1-eu-west-1.pooler.supabase.com
Database: postgres
User: postgres.uidcfmtlgdrtvylrttih
```

### Таблицы (создаются автоматически при первом запуске):
- `users`
- `orders`
- `masters`
- `pages`
- `services`
- `blog_posts`
- `media`
- `payload_preferences`
- `payload_migrations`

---

## 🔐 Безопасность

### Тестовый аккаунт (только для разработки):
```
Email: admin@baltset.ru
Password: admin123
```

### ⚠️ ДЛЯ ПРОДАКШНА:

1. **Создайте нового администратора** в админке
2. **Удалите тестовый аккаунт**
3. **Измените PAYLOAD_SECRET** в `.env`:
   ```bash
   # Сгенерируйте новый секретный ключ
   openssl rand -base64 32
   ```
4. **Обновите CORS_ORIGINS** в `.env`:
   ```
   CORS_ORIGINS=https://baltset.ru,https://www.baltset.ru
   ```

---

## 🔄 Интеграция с фронтендом

### Пример: Получение услуг

```typescript
// React/TypeScript пример
async function getServices() {
  const response = await fetch('http://localhost:3002/api/services')
  const { docs } = await response.json()
  return docs
}

// Получить услугу по slug
async function getServiceBySlug(slug: string) {
  const response = await fetch(
    `http://localhost:3002/api/services?where[slug][equals]=${slug}`
  )
  const { docs } = await response.json()
  return docs[0]
}
```

### Пример: Создание заказа

```typescript
async function createOrder(data: {
  customerName: string
  phone: string
  service: string
  description: string
}) {
  const response = await fetch('http://localhost:3002/api/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })
  return response.json()
}
```

---

## 🎨 Управление контентом

### В админке вы можете:

1. **Страницы (Pages)**
   - Создавать и редактировать страницы
   - Настраивать SEO мета-теги
   - Использовать блочный редактор

2. **Услуги (Services)**
   - Добавлять услуги электрика
   - Устанавливать цены
   - Загружать изображения

3. **Заказы (Orders)**
   - Просматривать заявки
   - Менять статусы
   - Назначать мастеров

4. **Блог (BlogPosts)**
   - Писать статьи
   - Оптимизировать под SEO
   - Планировать публикации

5. **Мастера (Masters)**
   - Управлять профилями мастеров
   - Отслеживать загруженность

---

## 🚨 Troubleshooting

### Проблема: Порт 3002 занят
```bash
# В файле .env измените порт
PORT=3003
```

### Проблема: Ошибка подключения к БД
```bash
# Проверьте .env файл
cat .env | grep DATABASE_URL

# Тест подключения
npm run test:db
```

### Проблема: Зависимости не установлены
```bash
cd payload-cms
rm -rf node_modules package-lock.json
npm install
```

### Проблема: Ошибки миграций
```bash
# Очистите папку миграций
cd payload-cms
rm -rf migrations/*
npm run dev  # Миграции пересоздадутся
```

---

## 📈 Что дальше?

### 1. Запустите админку:
```bash
./START_PAYLOAD_ADMIN.sh
```

### 2. Войдите в систему:
```
http://localhost:3002/admin
admin@baltset.ru / admin123
```

### 3. Создайте контент:
- Добавьте услуги
- Создайте страницы
- Напишите статьи

### 4. Интегрируйте с фронтендом:
- Подключите API
- Выведите данные на сайт
- Настройте формы заказов

### 5. Деплой на продакшн:
- Обновите переменные окружения
- Создайте продакшн-администратора
- Настройте HTTPS

---

## 📚 Документация

- [PayloadCMS Docs](https://payloadcms.com/docs)
- [Supabase PostgreSQL Docs](https://supabase.com/docs/guides/database)
- [Next.js Docs](https://nextjs.org/docs)
- Подробная документация: `payload-cms/SETUP.md`

---

## ✅ Чеклист готовности

- [x] База данных Supabase подключена
- [x] PayloadCMS сконфигурирован
- [x] Коллекции созданы
- [x] API endpoints готовы
- [x] Скрипты автоматизации готовы
- [x] Документация написана
- [ ] Запустите и войдите в админку
- [ ] Создайте своего администратора
- [ ] Начните добавлять контент

---

## 🎉 Готово!

Админка PayloadCMS полностью настроена и готова к использованию.

**Для запуска выполните:**
```bash
./START_PAYLOAD_ADMIN.sh
```

**Откройте:**
```
http://localhost:3002/admin
```

**Войдите:**
```
Email: admin@baltset.ru
Password: admin123
```

---

*Создано автоматически для проекта БАЛТ-СЕТ*
*База данных: Supabase PostgreSQL*
*CMS: PayloadCMS 3.0*
