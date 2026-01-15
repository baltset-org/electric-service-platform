-- ============================================================================
-- ПРОСТОЙ СКРИПТ ДЛЯ НАЗНАЧЕНИЯ АДМИНИСТРАТОРОМ
-- Выполните этот скрипт в Supabase SQL Editor БЕЗ ограничения LIMIT
-- ============================================================================

-- Сначала проверяем, какие пользователи есть с такими номерами
SELECT id, phone, name, role, email 
FROM public.users 
WHERE phone IN ('79110721519', '89110721519')
   OR phone LIKE '%9110721519';

-- Обновляем роль для всех вариантов номера
UPDATE public.users 
SET role = 'admin'
WHERE phone IN ('79110721519', '89110721519')
   OR phone LIKE '%9110721519';

-- Если пользователя нет, создаём его
-- Проверяем, требуется ли email
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.users 
    WHERE phone IN ('79110721519', '89110721519')
       OR phone LIKE '%9110721519'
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
      VALUES ('79110721519', 'Главный Администратор', 'admin', 'admin@electro39.ru');
    ELSE
      -- email не обязателен
      INSERT INTO public.users (phone, name, role)
      VALUES ('79110721519', 'Главный Администратор', 'admin');
    END IF;
  END IF;
END $$;

-- Проверяем результат
SELECT id, phone, name, role, email
FROM public.users 
WHERE phone IN ('79110721519', '89110721519')
   OR phone LIKE '%9110721519';

