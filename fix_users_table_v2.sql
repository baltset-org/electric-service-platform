-- ============================================================================
-- ИСПРАВЛЕНИЕ ТАБЛИЦЫ USERS В SUPABASE (ВЕРСИЯ 2 - С УЧЕТОМ СУЩЕСТВУЮЩЕЙ СТРУКТУРЫ)
-- ============================================================================

-- Сначала проверяем структуру существующей таблицы
DO $$
DECLARE
  table_exists BOOLEAN;
  phone_col_exists BOOLEAN;
  email_not_null BOOLEAN;
  id_type TEXT;
BEGIN
  -- Проверяем существование таблицы
  SELECT EXISTS (
    SELECT FROM pg_tables 
    WHERE schemaname = 'public' 
    AND tablename = 'users'
  ) INTO table_exists;

  IF table_exists THEN
    -- Проверяем тип id
    SELECT data_type INTO id_type
    FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'users'
    AND column_name = 'id';

    -- Проверяем существование колонки phone
    SELECT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'users'
      AND column_name = 'phone'
    ) INTO phone_col_exists;

    -- Проверяем, является ли email NOT NULL
    SELECT is_nullable = 'NO' INTO email_not_null
    FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'users'
    AND column_name = 'email';

    RAISE NOTICE 'Таблица users существует. id тип: %, phone существует: %, email NOT NULL: %', id_type, phone_col_exists, email_not_null;

    -- Добавляем колонку phone если её нет
    IF NOT phone_col_exists THEN
      ALTER TABLE public.users ADD COLUMN phone VARCHAR(50);
      RAISE NOTICE 'Колонка phone добавлена';
    END IF;

    -- Если email NOT NULL, делаем его nullable (если нужно)
    IF email_not_null THEN
      ALTER TABLE public.users ALTER COLUMN email DROP NOT NULL;
      RAISE NOTICE 'Ограничение NOT NULL удалено с колонки email';
    END IF;

    -- Создаём индекс на phone если его нет
    IF NOT EXISTS (
      SELECT 1 FROM pg_indexes 
      WHERE schemaname = 'public' 
      AND tablename = 'users' 
      AND indexname = 'idx_users_phone'
    ) THEN
      CREATE INDEX idx_users_phone ON public.users(phone);
      RAISE NOTICE 'Индекс на phone создан';
    END IF;

    -- Добавляем уникальное ограничение на phone если его нет и нет дубликатов
    IF phone_col_exists THEN
      -- Проверяем, есть ли уже уникальное ограничение
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.users'::regclass
        AND conname LIKE '%phone%'
        AND contype = 'u'
      ) THEN
        -- Проверяем дубликаты перед добавлением уникального ограничения
        IF NOT EXISTS (
          SELECT phone, COUNT(*) 
          FROM public.users 
          WHERE phone IS NOT NULL 
          GROUP BY phone 
          HAVING COUNT(*) > 1
        ) THEN
          ALTER TABLE public.users ADD CONSTRAINT users_phone_unique UNIQUE (phone);
          RAISE NOTICE 'Уникальное ограничение на phone добавлено';
        ELSE
          RAISE NOTICE 'Не удалось добавить уникальное ограничение: найдены дубликаты phone';
        END IF;
      END IF;
    END IF;

    -- Добавляем колонку role если её нет
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'users'
      AND column_name = 'role'
    ) THEN
      ALTER TABLE public.users ADD COLUMN role VARCHAR(20) DEFAULT 'client';
      RAISE NOTICE 'Колонка role добавлена';
    END IF;

    -- Включаем RLS если он не включен
    IF NOT EXISTS (
      SELECT 1 FROM pg_tables
      WHERE schemaname = 'public'
      AND tablename = 'users'
      AND rowsecurity = true
    ) THEN
      ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
      RAISE NOTICE 'RLS включен';
    END IF;

    -- Создаём политики RLS
    DROP POLICY IF EXISTS "Public can read users" ON public.users;
    CREATE POLICY "Public can read users"
    ON public.users
    FOR SELECT
    USING (true);

    DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
    CREATE POLICY "Users can update own profile"
    ON public.users
    FOR UPDATE
    USING (
      id::text = current_setting('request.jwt.claims', true)::json->>'sub'
      OR
      phone = current_setting('request.jwt.claims', true)::json->>'phone'
    );

    DROP POLICY IF EXISTS "Anyone can insert users" ON public.users;
    CREATE POLICY "Anyone can insert users"
    ON public.users
    FOR INSERT
    WITH CHECK (true);

    RAISE NOTICE 'Политики RLS созданы';

  ELSE
    -- Таблица не существует, создаём её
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

    ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

    CREATE POLICY "Public can read users"
    ON public.users
    FOR SELECT
    USING (true);

    CREATE POLICY "Users can update own profile"
    ON public.users
    FOR UPDATE
    USING (
      id::text = current_setting('request.jwt.claims', true)::json->>'sub'
    );

    CREATE POLICY "Anyone can insert users"
    ON public.users
    FOR INSERT
    WITH CHECK (true);

    CREATE INDEX idx_users_phone ON public.users(phone);

    RAISE NOTICE 'Таблица users создана';
  END IF;
END $$;

-- Теперь добавляем или обновляем администратора
-- Используем COALESCE для email, чтобы избежать ошибки NOT NULL
-- Учитываем оба варианта номера: 79110721519 и 89110721519
DO $$
DECLARE
  user_found BOOLEAN;
  user_phone VARCHAR(50);
BEGIN
  -- Ищем пользователя по любому из вариантов номера
  SELECT EXISTS (
    SELECT 1 FROM public.users 
    WHERE phone IN ('79110721519', '89110721519')
       OR phone LIKE '%9110721519'
  ) INTO user_found;
  
  IF user_found THEN
    -- Обновляем существующего пользователя (все варианты номеров)
    UPDATE public.users 
    SET 
      name = COALESCE(name, 'Главный Администратор'),
      role = 'admin',
      email = COALESCE(email, 'admin@electro39.ru')
    WHERE phone IN ('79110721519', '89110721519')
       OR phone LIKE '%9110721519';
    RAISE NOTICE 'Пользователь с phone 79110721519/89110721519 обновлён';
  ELSE
    -- Создаём нового пользователя
    -- Проверяем, требуется ли email
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'users'
      AND column_name = 'email'
      AND is_nullable = 'NO'
    ) THEN
      -- email обязателен
      INSERT INTO public.users (phone, name, role, email)
      VALUES ('79110721519', 'Главный Администратор', 'admin', 'admin@electro39.ru')
      ON CONFLICT (phone) DO UPDATE SET role = 'admin';
    ELSE
      -- email не обязателен
      INSERT INTO public.users (phone, name, role)
      VALUES ('79110721519', 'Главный Администратор', 'admin')
      ON CONFLICT (phone) DO UPDATE SET role = 'admin';
    END IF;
    RAISE NOTICE 'Пользователь с phone 79110721519 создан';
  END IF;
END $$;

-- Проверка - смотрим админа (все варианты номеров)
SELECT id, phone, name, role, email 
FROM public.users 
WHERE phone IN ('79110721519', '89110721519')
   OR phone LIKE '%9110721519';

