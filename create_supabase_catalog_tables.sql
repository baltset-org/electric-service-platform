-- Создание таблиц для каталога товаров и услуг в Supabase
-- Замена Payload CMS на прямую работу с Supabase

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

-- Индексы для оптимизации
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

-- Триггеры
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

-- Включение Row Level Security (RLS)
ALTER TABLE public.service_containers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_subcategories ENABLE ROW LEVEL SECURITY;

-- Политики для публичного чтения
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

-- Политики для админов (полный доступ)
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

-- Комментарии
COMMENT ON TABLE public.service_containers IS 'Контейнеры услуг (категории) для каталога';
COMMENT ON TABLE public.service_options IS 'Опции услуг (товары/услуги) внутри контейнеров';
COMMENT ON TABLE public.service_subcategories IS 'Подкатегории для группировки опций внутри контейнера';

