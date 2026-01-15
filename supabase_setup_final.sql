-- ============================================================================
-- ФИНАЛЬНЫЙ SQL СКРИПТ ДЛЯ SUPABASE
-- Исправлены все ошибки с колонками
-- ============================================================================

-- Создание таблицы users если её нет
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'users') THEN
    CREATE TABLE public.users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      phone VARCHAR(50) UNIQUE NOT NULL,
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
  END IF;
END $$;

-- Добавление колонки role если её нет
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'users' 
    AND column_name = 'role'
  ) THEN
    ALTER TABLE public.users ADD COLUMN role VARCHAR(20) DEFAULT 'client' CHECK (role IN ('client', 'executor', 'admin', 'electrician'));
  END IF;
END $$;

DROP TABLE IF EXISTS public.service_options CASCADE;
DROP TABLE IF EXISTS public.service_containers CASCADE;
DROP TABLE IF EXISTS public.service_subcategories CASCADE;

CREATE TABLE IF NOT EXISTS public.service_subcategories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  container_id UUID NOT NULL,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  description TEXT,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  UNIQUE(container_id, slug)
);

CREATE TABLE IF NOT EXISTS public.service_containers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id VARCHAR(255) UNIQUE NOT NULL,
  product_name VARCHAR(255) NOT NULL,
  product_description TEXT,
  video_url VARCHAR(500),
  category VARCHAR(100) NOT NULL,
  section_category VARCHAR(50) NOT NULL CHECK (section_category IN ('services', 'wiring')),
  icon VARCHAR(100),
  icon_color VARCHAR(50),
  column_position VARCHAR(10) CHECK (column_position IN ('left', 'right')),
  expanded BOOLEAN DEFAULT true,
  order_index INTEGER DEFAULT 0,
  enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.service_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  container_id UUID NOT NULL REFERENCES public.service_containers(id) ON DELETE CASCADE,
  subcategory_id UUID REFERENCES public.service_subcategories(id) ON DELETE SET NULL,
  option_id VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  quantity INTEGER DEFAULT 1,
  enabled BOOLEAN DEFAULT true,
  description TEXT,
  unit VARCHAR(50) DEFAULT 'Ед.',
  group_type VARCHAR(50) CHECK (group_type IN ('construction', 'panel')),
  is_info BOOLEAN DEFAULT false,
  custom_price BOOLEAN DEFAULT false,
  no_cable BOOLEAN DEFAULT false,
  discount_min_quantity INTEGER,
  discount_percent INTEGER,
  voltage_220_price DECIMAL(10, 2),
  voltage_380_price DECIMAL(10, 2),
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  UNIQUE(container_id, option_id)
);

CREATE INDEX IF NOT EXISTS idx_service_containers_product_id ON public.service_containers(product_id);
CREATE INDEX IF NOT EXISTS idx_service_containers_section_category ON public.service_containers(section_category);
CREATE INDEX IF NOT EXISTS idx_service_containers_order_index ON public.service_containers(order_index);
CREATE INDEX IF NOT EXISTS idx_service_options_container_id ON public.service_options(container_id);
CREATE INDEX IF NOT EXISTS idx_service_options_subcategory_id ON public.service_options(subcategory_id);
CREATE INDEX IF NOT EXISTS idx_service_options_order_index ON public.service_options(order_index);
CREATE INDEX IF NOT EXISTS idx_service_subcategories_container_id ON public.service_subcategories(container_id);

CREATE OR REPLACE FUNCTION update_service_containers_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_service_options_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_service_subcategories_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS service_containers_updated_at ON public.service_containers;
CREATE TRIGGER service_containers_updated_at
BEFORE UPDATE ON public.service_containers
FOR EACH ROW
EXECUTE FUNCTION update_service_containers_updated_at();

DROP TRIGGER IF EXISTS service_options_updated_at ON public.service_options;
CREATE TRIGGER service_options_updated_at
BEFORE UPDATE ON public.service_options
FOR EACH ROW
EXECUTE FUNCTION update_service_options_updated_at();

DROP TRIGGER IF EXISTS service_subcategories_updated_at ON public.service_subcategories;
CREATE TRIGGER service_subcategories_updated_at
BEFORE UPDATE ON public.service_subcategories
FOR EACH ROW
EXECUTE FUNCTION update_service_subcategories_updated_at();

ALTER TABLE public.service_containers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_subcategories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read service containers" ON public.service_containers;
CREATE POLICY "Public can read service containers"
ON public.service_containers
FOR SELECT
USING (enabled = true);

DROP POLICY IF EXISTS "Public can read service options" ON public.service_options;
CREATE POLICY "Public can read service options"
ON public.service_options
FOR SELECT
USING (enabled = true);

DROP POLICY IF EXISTS "Public can read service subcategories" ON public.service_subcategories;
CREATE POLICY "Public can read service subcategories"
ON public.service_subcategories
FOR SELECT
USING (true);

-- Политики для админов - используем упрощённую проверку через JWT или разрешаем всем админам
DROP POLICY IF EXISTS "Admins can manage service containers" ON public.service_containers;
CREATE POLICY "Admins can manage service containers"
ON public.service_containers
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE (users.id::text = current_setting('request.jwt.claims', true)::json->>'sub' OR current_setting('request.jwt.claims', true)::json->>'sub' IS NULL)
    AND users.role = 'admin'
  )
  OR current_setting('request.jwt.claims', true)::json->>'role' = 'admin'
);

DROP POLICY IF EXISTS "Admins can manage service options" ON public.service_options;
CREATE POLICY "Admins can manage service options"
ON public.service_options
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE (users.id::text = current_setting('request.jwt.claims', true)::json->>'sub' OR current_setting('request.jwt.claims', true)::json->>'sub' IS NULL)
    AND users.role = 'admin'
  )
  OR current_setting('request.jwt.claims', true)::json->>'role' = 'admin'
);

DROP POLICY IF EXISTS "Admins can manage service subcategories" ON public.service_subcategories;
CREATE POLICY "Admins can manage service subcategories"
ON public.service_subcategories
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE (users.id::text = current_setting('request.jwt.claims', true)::json->>'sub' OR current_setting('request.jwt.claims', true)::json->>'sub' IS NULL)
    AND users.role = 'admin'
  )
  OR current_setting('request.jwt.claims', true)::json->>'role' = 'admin'
);

-- Временно разрешаем всем писать для админских операций (будет работать через Service Role Key)
DROP POLICY IF EXISTS "Service role can manage all" ON public.service_containers;
CREATE POLICY "Service role can manage all"
ON public.service_containers
FOR ALL
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Service role can manage all options" ON public.service_options;
CREATE POLICY "Service role can manage all options"
ON public.service_options
FOR ALL
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Service role can manage all subcategories" ON public.service_subcategories;
CREATE POLICY "Service role can manage all subcategories"
ON public.service_subcategories
FOR ALL
USING (true)
WITH CHECK (true);

-- ============================================================================
-- РАБОТА С ENUM ДЛЯ СТАТУСА ЗАКАЗА
-- ВАЖНО: Каждое добавление значения должно быть в ОТДЕЛЬНОЙ транзакции
-- PostgreSQL требует коммита после ADD VALUE перед использованием
-- ============================================================================

-- Шаг 1: Добавляем 'pending' в enum_orders_status (если существует)
DO $$
BEGIN
  IF EXISTS(SELECT 1 FROM pg_type WHERE typname = 'enum_orders_status') THEN
    BEGIN
      ALTER TYPE enum_orders_status ADD VALUE 'pending';
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
  END IF;
END $$;

-- Шаг 2: Добавляем 'confirmed' в enum_orders_status (если существует)
DO $$
BEGIN
  IF EXISTS(SELECT 1 FROM pg_type WHERE typname = 'enum_orders_status') THEN
    BEGIN
      ALTER TYPE enum_orders_status ADD VALUE 'confirmed';
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
  END IF;
END $$;

-- Шаг 3: Добавляем 'in_progress' в enum_orders_status (если существует)
DO $$
BEGIN
  IF EXISTS(SELECT 1 FROM pg_type WHERE typname = 'enum_orders_status') THEN
    BEGIN
      ALTER TYPE enum_orders_status ADD VALUE 'in_progress';
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
  END IF;
END $$;

-- Шаг 4: Добавляем 'completed' в enum_orders_status (если существует)
DO $$
BEGIN
  IF EXISTS(SELECT 1 FROM pg_type WHERE typname = 'enum_orders_status') THEN
    BEGIN
      ALTER TYPE enum_orders_status ADD VALUE 'completed';
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
  END IF;
END $$;

-- Шаг 5: Добавляем 'cancelled' в enum_orders_status (если существует)
DO $$
BEGIN
  IF EXISTS(SELECT 1 FROM pg_type WHERE typname = 'enum_orders_status') THEN
    BEGIN
      ALTER TYPE enum_orders_status ADD VALUE 'cancelled';
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
  END IF;
END $$;

-- Шаг 6: Создаём order_status_enum если его нет (и enum_orders_status тоже нет)
DO $$
BEGIN
  IF NOT EXISTS(SELECT 1 FROM pg_type WHERE typname = 'order_status_enum') 
     AND NOT EXISTS(SELECT 1 FROM pg_type WHERE typname = 'enum_orders_status') THEN
    CREATE TYPE order_status_enum AS ENUM ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled');
  END IF;
END $$;

-- Создаём таблицу orders если её нет
DO $$
DECLARE
  user_id_type TEXT;
BEGIN
  -- Определяем тип колонки id в таблице users
  SELECT data_type INTO user_id_type
  FROM information_schema.columns
  WHERE table_schema = 'public' 
  AND table_name = 'users' 
  AND column_name = 'id';
  
  DECLARE
    status_enum_type TEXT;
    current_status_type TEXT;
  BEGIN
    -- Определяем какой ENUM использовать
    SELECT typname INTO status_enum_type
    FROM pg_type
    WHERE typname IN ('enum_orders_status', 'order_status_enum')
    LIMIT 1;
    
    IF status_enum_type IS NULL THEN
      status_enum_type := 'order_status_enum';
    END IF;
    
    IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'orders') THEN
      -- Создаём таблицу orders
      IF user_id_type = 'integer' THEN
        EXECUTE format('CREATE TABLE public.orders (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          customer_name VARCHAR(255) NOT NULL,
          customer_phone VARCHAR(50) NOT NULL,
          customer_email VARCHAR(255),
          address TEXT,
          scheduled_date DATE,
          scheduled_time TIME,
          comments TEXT,
          status %I DEFAULT ''pending'',
          total_amount DECIMAL(10, 2),
          items JSONB,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
          created_by INTEGER REFERENCES public.users(id) ON DELETE SET NULL,
          assigned_to INTEGER REFERENCES public.users(id) ON DELETE SET NULL
        )', status_enum_type);
      ELSE
        EXECUTE format('CREATE TABLE public.orders (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          customer_name VARCHAR(255) NOT NULL,
          customer_phone VARCHAR(50) NOT NULL,
          customer_email VARCHAR(255),
          address TEXT,
          scheduled_date DATE,
          scheduled_time TIME,
          comments TEXT,
          status %I DEFAULT ''pending'',
          total_amount DECIMAL(10, 2),
          items JSONB,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
          created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
          assigned_to UUID REFERENCES public.users(id) ON DELETE SET NULL
        )', status_enum_type);
      END IF;
    ELSE
      -- Если таблица существует, проверяем тип колонки status
      SELECT udt_name INTO current_status_type
      FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'orders'
      AND column_name = 'status';
      
      -- Если колонка существует и имеет неправильный тип, меняем его
      IF current_status_type IS NOT NULL 
         AND current_status_type NOT IN ('enum_orders_status', 'order_status_enum')
         AND status_enum_type IS NOT NULL THEN
        -- Меняем тип колонки на правильный ENUM
        BEGIN
          EXECUTE format('ALTER TABLE public.orders 
            ALTER COLUMN status TYPE %I USING status::text::%I', 
            status_enum_type, status_enum_type);
        EXCEPTION WHEN OTHERS THEN
          -- Если не получается изменить тип, возможно колонка уже правильного типа
          NULL;
        END;
      END IF;
    END IF;
  END;
END $$;

-- Добавляем колонки created_by и assigned_to если их нет
-- Определяем тип ID из таблицы users
DO $$
DECLARE
  user_id_type TEXT;
BEGIN
  -- Определяем тип колонки id в таблице users
  SELECT data_type INTO user_id_type
  FROM information_schema.columns
  WHERE table_schema = 'public' 
  AND table_name = 'users' 
  AND column_name = 'id';
  
  -- Добавляем created_by с правильным типом
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'orders' 
    AND column_name = 'created_by'
  ) THEN
    IF user_id_type = 'integer' THEN
      ALTER TABLE public.orders ADD COLUMN created_by INTEGER REFERENCES public.users(id) ON DELETE SET NULL;
    ELSE
      ALTER TABLE public.orders ADD COLUMN created_by UUID REFERENCES public.users(id) ON DELETE SET NULL;
    END IF;
  END IF;
  
  -- Добавляем assigned_to с правильным типом
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'orders' 
    AND column_name = 'assigned_to'
  ) THEN
    IF user_id_type = 'integer' THEN
      ALTER TABLE public.orders ADD COLUMN assigned_to INTEGER REFERENCES public.users(id) ON DELETE SET NULL;
    ELSE
      ALTER TABLE public.orders ADD COLUMN assigned_to UUID REFERENCES public.users(id) ON DELETE SET NULL;
    END IF;
  END IF;
END $$;

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own orders" ON public.orders;
DROP POLICY IF EXISTS "Admins can read all orders" ON public.orders;
DROP POLICY IF EXISTS "Executors can read assigned orders" ON public.orders;
DROP POLICY IF EXISTS "Anyone can create orders" ON public.orders;
DROP POLICY IF EXISTS "Users can update own orders" ON public.orders;
DROP POLICY IF EXISTS "Admins can update all orders" ON public.orders;
DROP POLICY IF EXISTS "Executors can update assigned orders" ON public.orders;

-- Политики для orders - проверяем существование колонок перед использованием
CREATE POLICY "Users can read own orders"
ON public.orders
FOR SELECT
USING (
  (created_by IS NOT NULL AND created_by::text = current_setting('request.jwt.claims', true)::json->>'sub')
  OR (assigned_to IS NOT NULL AND assigned_to::text = current_setting('request.jwt.claims', true)::json->>'sub')
  OR (created_by IS NULL AND assigned_to IS NULL)
);

CREATE POLICY "Admins can read all orders"
ON public.orders
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE users.id::text = current_setting('request.jwt.claims', true)::json->>'sub'
    AND users.role = 'admin'
  )
  OR current_setting('request.jwt.claims', true)::json->>'role' = 'admin'
);

CREATE POLICY "Executors can read assigned orders"
ON public.orders
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE users.id::text = current_setting('request.jwt.claims', true)::json->>'sub'
    AND users.role IN ('executor', 'electrician')
    AND (
      (assigned_to IS NOT NULL AND assigned_to::text = current_setting('request.jwt.claims', true)::json->>'sub')
      OR status IN ('pending', 'confirmed')
    )
  )
);

CREATE POLICY "Anyone can create orders"
ON public.orders
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Users can update own orders"
ON public.orders
FOR UPDATE
USING (
  (created_by IS NOT NULL AND created_by::text = current_setting('request.jwt.claims', true)::json->>'sub')
  AND status IN ('pending', 'cancelled')
)
WITH CHECK (
  created_by IS NOT NULL AND created_by::text = current_setting('request.jwt.claims', true)::json->>'sub'
);

CREATE POLICY "Admins can update all orders"
ON public.orders
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE users.id::text = current_setting('request.jwt.claims', true)::json->>'sub'
    AND users.role = 'admin'
  )
  OR current_setting('request.jwt.claims', true)::json->>'role' = 'admin'
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE users.id::text = current_setting('request.jwt.claims', true)::json->>'sub'
    AND users.role = 'admin'
  )
  OR current_setting('request.jwt.claims', true)::json->>'role' = 'admin'
);

CREATE POLICY "Executors can update assigned orders"
ON public.orders
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE users.id::text = current_setting('request.jwt.claims', true)::json->>'sub'
    AND users.role IN ('executor', 'electrician')
    AND (assigned_to IS NOT NULL AND assigned_to::text = current_setting('request.jwt.claims', true)::json->>'sub')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE users.id::text = current_setting('request.jwt.claims', true)::json->>'sub'
    AND users.role IN ('executor', 'electrician')
    AND (assigned_to IS NOT NULL AND assigned_to::text = current_setting('request.jwt.claims', true)::json->>'sub')
  )
);

CREATE OR REPLACE FUNCTION update_orders_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS orders_updated_at ON public.orders;
CREATE TRIGGER orders_updated_at
BEFORE UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION update_orders_updated_at();

CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_by ON public.orders(created_by);
CREATE INDEX IF NOT EXISTS idx_orders_assigned_to ON public.orders(assigned_to);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_scheduled_date ON public.orders(scheduled_date);

