# 🔄 Настройка синхронизации SEO страниц между Payload CMS и Supabase

## 📋 Обзор

Система автоматической синхронизации SEO страниц между Payload CMS (админка) и Supabase (база данных для фронтенда).

### Как это работает:

1. **Админ создает SEO страницу в Payload CMS** → Автоматически синхронизируется в Supabase
2. **Админ редактирует страницу в Payload CMS** → Автоматически обновляется в Supabase
3. **Админ удаляет страницу в Payload CMS** → Автоматически удаляется из Supabase
4. **Фронтенд читает данные** → Приоритет Supabase (синхронизированные данные), fallback на Payload

---

## 🚀 Быстрая настройка

### Шаг 1: Установка зависимостей

```bash
cd payload-cms-working
npm install
```

### Шаг 2: Настройка переменных окружения

Создайте файл `.env` в `payload-cms-working/`:

```env
# Payload CMS
PAYLOAD_SECRET=your-secret-key-here
PAYLOAD_PUBLIC_SERVER_URL=http://localhost:9000
PORT=9000

# База данных Payload (PostgreSQL)
DATABASE_URI=postgresql://postgres.uidcfmtlgdrtvylrttih:4Tnndd4d7@aws-1-eu-west-1.pooler.supabase.com:5432/postgres

# Supabase для синхронизации
SUPABASE_URL=https://uidcfmtlgdrtvylrttih.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVpZGNmbXRsZ2RydHZ5bHJ0dGloIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NjQyNDQxNCwiZXhwIjoyMDgyMDAwNDE0fQ.DURKWgXnwt7zFxWNGZtv6R-jexLdqbB8q449D06iAZU

# CORS
CORS_ORIGINS=http://localhost:5173,http://localhost:3000,http://localhost:9000
```

### Шаг 3: Создание таблиц в Supabase

Выполните SQL скрипт в Supabase SQL Editor:

1. Откройте [Supabase Dashboard](https://supabase.com/dashboard)
2. Выберите проект `uidcfmtlgdrtvylrttih`
3. Перейдите в **SQL Editor**
4. Откройте файл `payload-cms-working/create_supabase_seo_tables.sql`
5. Скопируйте содержимое и выполните в SQL Editor

Или выполните через psql:

```bash
psql "postgresql://postgres.uidcfmtlgdrtvylrttih:4Tnndd4d7@aws-1-eu-west-1.pooler.supabase.com:5432/postgres" -f payload-cms-working/create_supabase_seo_tables.sql
```

### Шаг 4: Запуск Payload CMS

```bash
cd payload-cms-working
npm run dev
```

Payload CMS запустится на `http://localhost:9000`
Админка доступна на `http://localhost:9000/admin`

---

## 📖 Использование

### Создание SEO страницы в админке Payload

1. Откройте админку: `http://localhost:9000/admin`
2. Войдите в систему
3. Перейдите в раздел **SEO Pages**
4. Нажмите **Create New**
5. Заполните поля:
   - **Title** - Заголовок страницы (H1)
   - **Slug** - URL страницы (например: `uslugi-elektrika-moskva`)
   - **Meta Title** - SEO заголовок (до 60 символов)
   - **Meta Description** - SEO описание (до 160 символов)
   - **Keywords** - Ключевые слова через запятую
   - **Content** - Контент страницы (Rich Text редактор)
   - **Status** - Выберите "Published" для публикации
6. Нажмите **Save**

**✅ Страница автоматически синхронизируется в Supabase!**

### Просмотр страницы на фронтенде

После создания и публикации страница будет доступна по адресу:
```
/seo/{slug}
```

Например: `/seo/uslugi-elektrika-moskva`

---

## 🔧 Технические детали

### Структура синхронизации

```
Payload CMS (PostgreSQL)
    ↓ (автоматическая синхронизация через хуки)
Supabase (PostgreSQL)
    ↓ (чтение через API)
Фронтенд (React)
```

### Хуки Payload CMS

В `payload.config.ts` добавлены хуки:
- `afterChange` - синхронизация при создании/обновлении
- `afterDelete` - синхронизация при удалении

### Утилита синхронизации

Файл `src/utils/supabaseSync.ts` содержит:
- `syncSeoPageToSupabase()` - функция синхронизации
- `convertRichTextToHTML()` - конвертация Rich Text в HTML
- `testSupabaseConnection()` - проверка подключения

### Универсальный API фронтенда

Файл `src/lib/seoApi.ts` обеспечивает:
- Чтение из Supabase (приоритет)
- Fallback на Payload CMS
- Унифицированный формат данных

---

## 🐛 Troubleshooting

### Проблема: Страница не синхронизируется в Supabase

**Решение:**
1. Проверьте логи Payload CMS в консоли
2. Убедитесь, что переменные окружения настроены правильно
3. Проверьте подключение к Supabase:
   ```bash
   cd payload-cms-working
   node -e "require('./src/utils/supabaseSync').testSupabaseConnection()"
   ```

### Проблема: Таблицы не созданы в Supabase

**Решение:**
1. Выполните SQL скрипт вручную в Supabase SQL Editor
2. Проверьте права доступа service_role ключа
3. Убедитесь, что RLS политики настроены правильно

### Проблема: Фронтенд не видит страницы

**Решение:**
1. Проверьте, что страница имеет статус "Published"
2. Убедитесь, что slug уникален
3. Проверьте консоль браузера на ошибки API

### Проблема: Rich Text контент не отображается

**Решение:**
1. Убедитесь, что конвертация Rich Text работает корректно
2. Проверьте формат контента в Supabase (должен быть HTML)
3. Проверьте логи синхронизации

---

## 📊 Мониторинг синхронизации

### Логи Payload CMS

При создании/обновлении/удалении страницы в консоли Payload CMS вы увидите:

```
✅ SEO page created in Supabase: uslugi-elektrika-moskva
✅ SEO page updated in Supabase: uslugi-elektrika-moskva
✅ SEO page deleted from Supabase: 123
```

### Проверка данных в Supabase

```sql
-- Проверить все синхронизированные страницы
SELECT id, payload_id, title, slug, status, published_at 
FROM seo_pages 
ORDER BY created_at DESC;

-- Проверить конкретную страницу по payload_id
SELECT * FROM seo_pages WHERE payload_id = 123;
```

---

## 🔐 Безопасность

### Row Level Security (RLS)

В Supabase настроены политики:
- **Публичный доступ** - только чтение опубликованных страниц
- **Service Role** - полный доступ для синхронизации

### Переменные окружения

⚠️ **Важно:** Не коммитьте `.env` файл с реальными ключами!

Используйте `.env.example` для шаблона:
```env
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
PAYLOAD_SECRET=your-payload-secret-here
```

---

## 📚 Дополнительные ресурсы

- [Payload CMS Documentation](https://payloadcms.com/docs)
- [Supabase Documentation](https://supabase.com/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

---

## ✅ Чеклист настройки

- [ ] Установлены зависимости (`npm install`)
- [ ] Настроены переменные окружения (`.env`)
- [ ] Созданы таблицы в Supabase (SQL скрипт выполнен)
- [ ] Payload CMS запущен (`npm run dev`)
- [ ] Проверено подключение к Supabase
- [ ] Создана тестовая SEO страница в админке
- [ ] Проверена синхронизация в Supabase
- [ ] Проверено отображение на фронтенде

---

## 🎉 Готово!

После выполнения всех шагов система синхронизации будет работать автоматически:

1. ✅ Админ создает страницу в Payload → Синхронизируется в Supabase
2. ✅ Админ редактирует страницу → Обновляется в Supabase
3. ✅ Админ удаляет страницу → Удаляется из Supabase
4. ✅ Фронтенд читает данные из обоих источников синхронно

**Всё работает автономно и синхронизировано!** 🚀


