# Инструкция по исправлению проблем с Supabase

## Проблема 1: Ошибка при выполнении SQL для промокодов

**Ошибка:** `ERROR: 42710: policy "Anyone can read active promocodes" for table "promocodes" already exists.`

**Решение:** 
1. Откройте файл `supabase_promocodes.sql` в редакторе
2. Файл уже исправлен - теперь он использует `DROP POLICY IF EXISTS` перед созданием политик
3. Выполните исправленный SQL скрипт в Supabase SQL Editor

## Проблема 2: Ошибка загрузки SEO страниц в админке

**Ошибка:** "ошибка загрузки supabase" и отсутствие SEO страниц

**Причина:** Таблицы `seo_pages` и `seo_categories` не созданы в Supabase

**Решение:**

### Шаг 1: Создание таблиц SEO

1. Откройте Supabase Dashboard → SQL Editor
2. Скопируйте содержимое файла `create_seo_tables_complete.sql`
3. Вставьте в SQL Editor и выполните (Run)

Этот скрипт создаст:
- Таблицу `seo_categories` (категории для SEO страниц)
- Таблицу `seo_pages` (SEO страницы)
- Все необходимые индексы, триггеры и RLS политики
- Добавит недостающие колонки, если таблицы уже существуют

### Шаг 2: Проверка

После выполнения SQL скрипта:
1. Обновите страницу админки (`/seo-builder`)
2. Ошибка должна исчезнуть
3. Вы сможете создавать SEO страницы и категории

## Дополнительная информация

### Если таблицы уже существуют

Скрипт `create_seo_tables_complete.sql` безопасен для повторного выполнения:
- Использует `CREATE TABLE IF NOT EXISTS` - не пересоздаёт существующие таблицы
- Использует `DROP POLICY IF EXISTS` - безопасно удаляет старые политики
- Добавляет недостающие колонки через `DO $$` блок

### Проверка наличия таблиц

Выполните в Supabase SQL Editor:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('seo_pages', 'seo_categories', 'promocodes');
```

Если таблицы отсутствуют, выполните соответствующие SQL скрипты.

### Проверка RLS политик

```sql
SELECT schemaname, tablename, policyname 
FROM pg_policies 
WHERE tablename IN ('seo_pages', 'seo_categories', 'promocodes');
```

## Файлы SQL скриптов

1. **`supabase_promocodes.sql`** - создание таблиц промокодов (исправлен)
2. **`create_seo_tables_complete.sql`** - создание таблиц SEO (новый, полный)

## После исправления

После выполнения всех SQL скриптов:
- ✅ Промокоды будут работать корректно
- ✅ SEO страницы будут загружаться в админке
- ✅ Вы сможете создавать и редактировать SEO страницы
- ✅ Категории SEO страниц будут доступны



