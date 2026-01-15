-- ============================================================================
-- ПОЛНЫЙ SQL СКРИПТ ДЛЯ НАСТРОЙКИ SUPABASE
-- Выполните этот скрипт в Supabase SQL Editor
-- ============================================================================

-- ============================================================================
-- ЧАСТЬ 1: СОЗДАНИЕ ТАБЛИЦ ДЛЯ КАТАЛОГА
-- ============================================================================

-- Удаление существующих таблиц (если нужно пересоздать)
DROP TABLE IF EXISTS public.service_options CASCADE;
DROP TABLE IF EXISTS public.service_containers CASCADE;
DROP TABLE IF EXISTS public.service_subcategories CASCADE;

-- Таблица подкатегорий (для группировки опций внутри контейнера)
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

-- Таблица контейнеров услуг (категории)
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

-- Таблица опций услуг (товары/услуги внутри контейнера)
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

-- Индексы для оптимизации каталога
CREATE INDEX IF NOT EXISTS idx_service_containers_product_id ON public.service_containers(product_id);
CREATE INDEX IF NOT EXISTS idx_service_containers_section_category ON public.service_containers(section_category);
CREATE INDEX IF NOT EXISTS idx_service_containers_order_index ON public.service_containers(order_index);

CREATE INDEX IF NOT EXISTS idx_service_options_container_id ON public.service_options(container_id);
CREATE INDEX IF NOT EXISTS idx_service_options_subcategory_id ON public.service_options(subcategory_id);
CREATE INDEX IF NOT EXISTS idx_service_options_order_index ON public.service_options(order_index);

CREATE INDEX IF NOT EXISTS idx_service_subcategories_container_id ON public.service_subcategories(container_id);

-- Функции для автоматического обновления updated_at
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

-- Триггеры для каталога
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

-- Включение Row Level Security (RLS) для каталога
ALTER TABLE public.service_containers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_subcategories ENABLE ROW LEVEL SECURITY;

-- Политики для публичного чтения каталога
CREATE POLICY "Public can read service containers"
ON public.service_containers
FOR SELECT
USING (enabled = true);

CREATE POLICY "Public can read service options"
ON public.service_options
FOR SELECT
USING (enabled = true);

CREATE POLICY "Public can read service subcategories"
ON public.service_subcategories
FOR SELECT
USING (true);

-- Политики для админов (полный доступ к каталогу)
CREATE POLICY "Admins can manage service containers"
ON public.service_containers
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE users.id::text = current_setting('request.jwt.claims', true)::json->>'sub'
    AND users.role = 'admin'
  )
);

CREATE POLICY "Admins can manage service options"
ON public.service_options
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE users.id::text = current_setting('request.jwt.claims', true)::json->>'sub'
    AND users.role = 'admin'
  )
);

CREATE POLICY "Admins can manage service subcategories"
ON public.service_subcategories
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE users.id::text = current_setting('request.jwt.claims', true)::json->>'sub'
    AND users.role = 'admin'
  )
);

-- Комментарии для каталога
COMMENT ON TABLE public.service_containers IS 'Контейнеры услуг (категории) для каталога';
COMMENT ON TABLE public.service_options IS 'Опции услуг (товары/услуги) внутри контейнеров';
COMMENT ON TABLE public.service_subcategories IS 'Подкатегории для группировки опций внутри контейнера';

-- ============================================================================
-- ЧАСТЬ 2: НАСТРОЙКА RLS ДЛЯ ТАБЛИЦЫ ORDERS
-- ============================================================================

-- Проверяем существование таблицы orders
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'orders') THEN
    -- Создаём таблицу orders если её нет
    CREATE TABLE public.orders (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      customer_name VARCHAR(255) NOT NULL,
      customer_phone VARCHAR(50) NOT NULL,
      customer_email VARCHAR(255),
      address TEXT,
      scheduled_date DATE,
      scheduled_time TIME,
      comments TEXT,
      status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled')),
      total_amount DECIMAL(10, 2),
      items JSONB,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
      created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
      assigned_to UUID REFERENCES public.users(id) ON DELETE SET NULL
    );
  END IF;
END $$;

-- Включение RLS для orders
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Удаление старых политик (если есть)
DROP POLICY IF EXISTS "Users can read own orders" ON public.orders;
DROP POLICY IF EXISTS "Admins can read all orders" ON public.orders;
DROP POLICY IF EXISTS "Executors can read assigned orders" ON public.orders;
DROP POLICY IF EXISTS "Users can create orders" ON public.orders;
DROP POLICY IF EXISTS "Users can update own orders" ON public.orders;
DROP POLICY IF EXISTS "Admins can update all orders" ON public.orders;
DROP POLICY IF EXISTS "Executors can update assigned orders" ON public.orders;

-- Политика: Пользователи могут читать свои заказы
CREATE POLICY "Users can read own orders"
ON public.orders
FOR SELECT
USING (
  created_by::text = current_setting('request.jwt.claims', true)::json->>'sub'
  OR assigned_to::text = current_setting('request.jwt.claims', true)::json->>'sub'
);

-- Политика: Админы могут читать все заказы
CREATE POLICY "Admins can read all orders"
ON public.orders
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE users.id::text = current_setting('request.jwt.claims', true)::json->>'sub'
    AND users.role = 'admin'
  )
);

-- Политика: Исполнители могут читать назначенные им заказы
CREATE POLICY "Executors can read assigned orders"
ON public.orders
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE users.id::text = current_setting('request.jwt.claims', true)::json->>'sub'
    AND users.role = 'executor'
    AND (
      assigned_to::text = current_setting('request.jwt.claims', true)::json->>'sub'
      OR status IN ('pending', 'confirmed')
    )
  )
);

-- Политика: Все могут создавать заказы
CREATE POLICY "Anyone can create orders"
ON public.orders
FOR INSERT
WITH CHECK (true);

-- Политика: Пользователи могут обновлять свои заказы (только статус)
CREATE POLICY "Users can update own orders"
ON public.orders
FOR UPDATE
USING (
  created_by::text = current_setting('request.jwt.claims', true)::json->>'sub'
  AND status IN ('pending', 'cancelled')
)
WITH CHECK (
  created_by::text = current_setting('request.jwt.claims', true)::json->>'sub'
);

-- Политика: Админы могут обновлять все заказы
CREATE POLICY "Admins can update all orders"
ON public.orders
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE users.id::text = current_setting('request.jwt.claims', true)::json->>'sub'
    AND users.role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE users.id::text = current_setting('request.jwt.claims', true)::json->>'sub'
    AND users.role = 'admin'
  )
);

-- Политика: Исполнители могут обновлять назначенные им заказы
CREATE POLICY "Executors can update assigned orders"
ON public.orders
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE users.id::text = current_setting('request.jwt.claims', true)::json->>'sub'
    AND users.role = 'executor'
    AND assigned_to::text = current_setting('request.jwt.claims', true)::json->>'sub'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE users.id::text = current_setting('request.jwt.claims', true)::json->>'sub'
    AND users.role = 'executor'
    AND assigned_to::text = current_setting('request.jwt.claims', true)::json->>'sub'
  )
);

-- Функция для автоматического обновления updated_at в orders
CREATE OR REPLACE FUNCTION update_orders_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Триггер для updated_at в orders
DROP TRIGGER IF EXISTS orders_updated_at ON public.orders;
CREATE TRIGGER orders_updated_at
BEFORE UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION update_orders_updated_at();

-- Индексы для оптимизации orders
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_by ON public.orders(created_by);
CREATE INDEX IF NOT EXISTS idx_orders_assigned_to ON public.orders(assigned_to);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_scheduled_date ON public.orders(scheduled_date);

-- Комментарии для orders
COMMENT ON TABLE public.orders IS 'Заказы клиентов с RLS политиками для мгновенного обновления на всех устройствах';
COMMENT ON COLUMN public.orders.status IS 'Статус заказа: pending, confirmed, in_progress, completed, cancelled';

-- ============================================================================
-- ГОТОВО! Все таблицы и политики созданы.
-- ============================================================================

