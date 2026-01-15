-- ============================================================================
-- ИСПРАВЛЕНИЕ ТАБЛИЦЫ USERS В SUPABASE
-- Добавляет колонку phone, если её нет
-- ============================================================================

-- Проверяем и добавляем колонку phone, если таблица существует
DO $$
BEGIN
  -- Проверяем, существует ли таблица public.users
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'users') THEN
    -- Проверяем, существует ли колонка phone
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'users' 
      AND column_name = 'phone'
    ) THEN
      -- Добавляем колонку phone
      ALTER TABLE public.users ADD COLUMN phone VARCHAR(50);
      
      -- Если есть колонка email, можно попробовать использовать её как phone (опционально)
      -- Но лучше оставить phone как NULL и заполнить вручную
      
      -- Создаём индекс для phone, если его нет
      CREATE INDEX IF NOT EXISTS idx_users_phone ON public.users(phone);
      
      -- Делаем phone уникальным, если есть данные
      -- Сначала проверяем, нет ли дубликатов
      DO $$
      DECLARE
        duplicate_count INTEGER;
      BEGIN
        SELECT COUNT(*) INTO duplicate_count
        FROM (
          SELECT phone, COUNT(*) 
          FROM public.users 
          WHERE phone IS NOT NULL 
          GROUP BY phone 
          HAVING COUNT(*) > 1
        ) duplicates;
        
        IF duplicate_count = 0 THEN
          -- Нет дубликатов, можно сделать уникальным
          ALTER TABLE public.users ADD CONSTRAINT users_phone_unique UNIQUE (phone);
        END IF;
      END $$;
      
      RAISE NOTICE 'Колонка phone успешно добавлена в таблицу users';
    ELSE
      RAISE NOTICE 'Колонка phone уже существует в таблице users';
    END IF;
  ELSE
    -- Таблица не существует, создаём её с колонкой phone
    CREATE TABLE public.users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      phone VARCHAR(50) UNIQUE,
      name VARCHAR(255),
      role VARCHAR(20) DEFAULT 'client' CHECK (role IN ('client', 'executor', 'admin', 'electrician')),
      telegram_id BIGINT,
      email VARCHAR(255),
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
    );
    
    -- Включение RLS для users
    ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
    
    -- Политика: Все могут читать пользователей
    DROP POLICY IF EXISTS "Public can read users" ON public.users;
    CREATE POLICY "Public can read users"
    ON public.users
    FOR SELECT
    USING (true);
    
    -- Политика: Пользователи могут обновлять свой профиль
    DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
    CREATE POLICY "Users can update own profile"
    ON public.users
    FOR UPDATE
    USING (
      id::text = current_setting('request.jwt.claims', true)::json->>'sub'
    );
    
    -- Политика: Админы могут обновлять любые профили
    DROP POLICY IF EXISTS "Admins can update any profile" ON public.users;
    CREATE POLICY "Admins can update any profile"
    ON public.users
    FOR UPDATE
    USING (
      EXISTS (
        SELECT 1 FROM public.users
        WHERE id::text = current_setting('request.jwt.claims', true)::json->>'sub'
        AND role = 'admin'
      )
    );
    
    -- Политика: Разрешаем INSERT для всех (для регистрации)
    DROP POLICY IF EXISTS "Anyone can insert users" ON public.users;
    CREATE POLICY "Anyone can insert users"
    ON public.users
    FOR INSERT
    WITH CHECK (true);
    
    RAISE NOTICE 'Таблица users успешно создана с колонкой phone';
  END IF;
END $$;

-- Обновляем роль для суперадмина (если нужно)
-- Используем id вместо phone, если phone ещё не заполнен
DO $$
BEGIN
  -- Пытаемся найти пользователя по phone
  IF EXISTS (SELECT 1 FROM public.users WHERE phone = '79110721519') THEN
    UPDATE public.users SET role = 'admin' WHERE phone = '79110721519';
    RAISE NOTICE 'Роль обновлена для пользователя с phone = 79110721519';
  ELSE
    RAISE NOTICE 'Пользователь с phone = 79110721519 не найден. Создайте его вручную или через API.';
  END IF;
END $$;

