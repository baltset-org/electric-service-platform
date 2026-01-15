-- ============================================================================
-- СОЗДАНИЕ АДМИНИСТРАТОРА 89111111111 С ПАРОЛЕМ 2126
-- Выполните этот скрипт в Supabase SQL Editor
-- ============================================================================

-- Сначала проверяем, какие пользователи есть с таким номером
SELECT id, phone, name, role, email 
FROM public.users 
WHERE phone IN ('79111111111', '89111111111')
   OR phone LIKE '%111111111';

-- Обновляем роль для всех вариантов номера
UPDATE public.users 
SET role = 'admin'
WHERE phone IN ('79111111111', '89111111111')
   OR phone LIKE '%111111111';

-- Если пользователя нет, создаём его
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.users 
    WHERE phone IN ('79111111111', '89111111111')
       OR phone LIKE '%111111111'
  ) THEN
    -- Проверяем, является ли email обязательным
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'users'
      AND column_name = 'email'
      AND is_nullable = 'NO'
    ) THEN
      -- email обязателен
      INSERT INTO public.users (phone, name, role, email)
      VALUES ('79111111111', 'Администратор', 'admin', 'admin2@electro39.ru')
      ON CONFLICT (phone) DO UPDATE SET role = 'admin';
    ELSE
      -- email не обязателен
      INSERT INTO public.users (phone, name, role)
      VALUES ('79111111111', 'Администратор', 'admin')
      ON CONFLICT (phone) DO UPDATE SET role = 'admin';
    END IF;
  END IF;
END $$;

-- Проверяем результат
SELECT id, phone, name, role, email
FROM public.users 
WHERE phone IN ('79111111111', '89111111111')
   OR phone LIKE '%111111111';

