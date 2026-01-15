# ✅ Payload CMS - Настройка завершена!

## 🎉 Админка Payload CMS успешно настроена и запущена!

### 📊 База данных Supabase PostgreSQL
- ✅ **Подключена**: `postgresql://postgres.uidcfmtlgdrtvylrttih:4Tnndd4d7@aws-1-eu-west-1.pooler.supabase.com:5432/postgres`
- ✅ **Статус**: Работает автономно
- ✅ **Таблицы**: Будут созданы автоматически при первом запуске

### 🚀 Сервер запущен локально

**URL админки**: http://localhost:3002/admin

**Порт**: 3002

---

## 🔐 Первый вход

### Вариант 1: Через веб-интерфейс (рекомендуется)

1. Откройте http://localhost:3002/admin
2. При первом запуске Payload CMS предложит создать администратора
3. Заполните форму:
   - Email: `admin@baltset.ru`
   - Password: `admin123`
   - Name: `Администратор`
   - Role: `admin`

### Вариант 2: Через скрипт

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
# Все коллекции доступны через REST API
GET    http://localhost:3002/api/{collection}
POST   http://localhost:3002/api/{collection}
GET    http://localhost:3002/api/{collection}/:id
PATCH  http://localhost:3002/api/{collection}/:id
DELETE http://localhost:3002/api/{collection}/:id
```

### Примеры:

```bash
# Получить все услуги
curl http://localhost:3002/api/services

# Получить все заказы
curl http://localhost:3002/api/orders

# Получить всех мастеров
curl http://localhost:3002/api/masters
```

### GraphQL API

```bash
POST http://localhost:3002/api/graphql
```

---

## 🛠️ Команды для работы

### Запуск сервера

```bash
# Вариант 1: Автоматический скрипт
cd electric-service-automation-main
./setup-and-run-payload.sh

# Вариант 2: Прямой запуск
cd payload-cms
npm run dev

# Вариант 3: С переменными окружения
cd payload-cms
DATABASE_URL="postgresql://postgres.uidcfmtlgdrtvylrttih:4Tnndd4d7@aws-1-eu-west-1.pooler.supabase.com:5432/postgres" \
PAYLOAD_SECRET="balt-set-payload-secret-2024-secure-key-change-in-production" \
PORT=3002 \
PAYLOAD_PUBLIC_SERVER_URL="http://localhost:3002" \
NODE_ENV=development \
npm run dev
```

### Остановка сервера

Нажмите `Ctrl+C` в терминале, где запущен сервер

### Проверка статуса

```bash
# Проверка здоровья сервера
curl http://localhost:3002/api/health

# Проверка подключения к БД
cd payload-cms
npm run test:db
```

---

## 📁 Структура проекта

```
electric-service-automation-main/
├── payload-cms/                    # Payload CMS приложение
│   ├── .env                        # Переменные окружения (создается автоматически)
│   ├── payload.config.ts          # Конфигурация Payload CMS
│   ├── package.json               # Зависимости
│   ├── create-admin.mjs           # Скрипт создания администратора
│   ├── test-db.mjs                # Тест подключения к БД
│   ├── app/                       # Next.js App Router
│   │   └── (payload)/
│   │       ├── admin/             # Админ панель
│   │       └── api/               # API endpoints
│   └── src/
│       └── collections/            # Коллекции (модели данных)
│           ├── Users.ts
│           ├── Orders.ts
│           ├── Masters.ts
│           ├── Pages.ts
│           ├── Services.ts
│           ├── BlogPosts.ts
│           └── Media.ts
├── setup-and-run-payload.sh       # Скрипт настройки и запуска
└── PAYLOAD_QUICK_START.md         # Быстрая инструкция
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
   Обновите в `.env` файле или переменных окружения

3. **Удалите тестовый аккаунт**
   - Войдите как новый админ
   - Users → найдите admin@baltset.ru
   - Удалите

4. **Настройте CORS для продакшна**
   ```env
   CORS_ORIGINS=https://baltset.ru,https://www.baltset.ru
   ```

---

## 🚨 Troubleshooting

### Порт 3002 занят

```bash
# Вариант 1: Измените порт
export PORT=3003

# Вариант 2: Убейте процесс на порту 3002
lsof -ti:3002 | xargs kill -9
```

### Ошибка подключения к БД

```bash
# Проверьте подключение
cd payload-cms
npm run test:db

# Проверьте DATABASE_URL в .env или переменных окружения
```

### Зависимости не установлены

```bash
cd payload-cms
rm -rf node_modules package-lock.json
npm install
```

### Ошибки сборки Next.js

```bash
cd payload-cms
rm -rf .next
npm run build
```

---

## 📚 Дополнительная документация

- `PAYLOAD_QUICK_START.md` - Быстрая инструкция по запуску
- `PAYLOAD_CMS_COMPLETE.md` - Полная документация
- `PAYLOAD_READY.md` - Руководство пользователя
- `payload-cms/SETUP.md` - Техническая документация

---

## ✅ Чеклист готовности

- [x] База данных Supabase PostgreSQL подключена
- [x] PayloadCMS 3.0 настроен
- [x] Все коллекции созданы
- [x] API endpoints готовы
- [x] Сервер запущен локально на порту 3002
- [x] Админка доступна на http://localhost:3002/admin
- [ ] Первый вход выполнен
- [ ] Создан администратор
- [ ] Контент добавлен

---

## 🎯 Следующие шаги

1. ✅ Откройте админку: http://localhost:3002/admin
2. ✅ Войдите или создайте администратора
3. ✅ Начните добавлять контент:
   - Добавьте услуги (Services)
   - Создайте страницы (Pages)
   - Напишите статьи блога (BlogPosts)
   - Добавьте мастеров (Masters)
4. ✅ Интегрируйте API с фронтендом

---

## 🎉 Готово к работе!

Админка Payload CMS **полностью настроена**, **подключена к Supabase PostgreSQL** и **запущена локально**!

**Откройте прямо сейчас**: http://localhost:3002/admin

---

*Настроено автоматически для проекта electric-service-automation*  
*База данных: Supabase PostgreSQL ✅*  
*CMS: PayloadCMS 3.0 ✅*  
*Статус: ✅ Готово к использованию*




