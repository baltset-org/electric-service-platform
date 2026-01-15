# Инструкция по исправлению таблицы users в Supabase

## Проблема
Таблица `users` в Supabase не имеет колонки `phone`, что вызывает ошибки при выполнении SQL запросов:
- `ERROR: 42703: column "phone" does not exist`

## Решение

### Шаг 1: Выполните SQL скрипт в Supabase

1. Откройте Supabase Dashboard
2. Перейдите в SQL Editor
3. Скопируйте и выполните содержимое файла `fix_users_table_v2.sql` (новая версия, которая учитывает существующую структуру таблицы)

Этот скрипт:
- Проверит существование таблицы `public.users`
- Добавит колонку `phone`, если её нет
- Создаст необходимые индексы и ограничения
- Настроит RLS политики

### Шаг 2: Проверка структуры таблицы

После выполнения скрипта проверьте структуру таблицы:

```sql
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
AND table_name = 'users'
ORDER BY ordinal_position;
```

Должны быть следующие колонки:
- `id` (UUID)
- `phone` (VARCHAR(50))
- `name` (VARCHAR(255))
- `role` (VARCHAR(20))
- `telegram_id` (BIGINT)
- `email` (VARCHAR(255))
- `is_active` (BOOLEAN)
- `created_at` (TIMESTAMP WITH TIME ZONE)
- `updated_at` (TIMESTAMP WITH TIME ZONE)

### Шаг 3: Создание суперадмина (опционально)

Если нужно создать пользователя с ролью admin:

```sql
INSERT INTO public.users (phone, name, role, is_active)
VALUES ('79110721519', 'Супер Админ', 'admin', true)
ON CONFLICT (phone) DO UPDATE SET role = 'admin';
```

Или обновить существующего:

```sql
UPDATE public.users 
SET role = 'admin' 
WHERE phone = '79110721519';
```

### Шаг 4: Проверка RLS

Убедитесь, что RLS включен и политики работают:

```sql
-- Проверка RLS
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename = 'users';

-- Проверка политик
SELECT policyname, cmd, qual 
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename = 'users';
```

## Примечания

- Если таблица была создана через Supabase Auth (`auth.users`), то нужно использовать другую структуру
- Колонка `phone` может быть NULL, если пользователь зарегистрирован через email
- Уникальность `phone` применяется только если нет дубликатов

## Если проблема сохраняется

1. Проверьте, что таблица находится в схеме `public`, а не `auth`
2. Убедитесь, что используется правильный API endpoint: `/rest/v1/users` (не `/auth/v1/users`)
3. Проверьте права доступа сервисного ключа Supabase

