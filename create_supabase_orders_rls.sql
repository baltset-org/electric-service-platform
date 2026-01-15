-- Настройка RLS для таблицы orders в Supabase
-- Обеспечивает мгновенное обновление статусов на всех устройствах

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

-- Включение RLS
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Удаление старых политик (если есть)
DROP POLICY IF EXISTS "Users can read own orders" ON public.orders;
DROP POLICY IF EXISTS "Admins can read all orders" ON public.orders;
DROP POLICY IF EXISTS "Users can create orders" ON public.orders;
DROP POLICY IF EXISTS "Users can update own orders" ON public.orders;
DROP POLICY IF EXISTS "Admins can update all orders" ON public.orders;
DROP POLICY IF EXISTS "Assigned executors can update orders" ON public.orders;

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

-- Функция для автоматического обновления updated_at
CREATE OR REPLACE FUNCTION update_orders_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Триггер для updated_at
DROP TRIGGER IF EXISTS orders_updated_at ON public.orders;
CREATE TRIGGER orders_updated_at
BEFORE UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION update_orders_updated_at();

-- Индексы для оптимизации
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_by ON public.orders(created_by);
CREATE INDEX IF NOT EXISTS idx_orders_assigned_to ON public.orders(assigned_to);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_scheduled_date ON public.orders(scheduled_date);

-- Комментарии
COMMENT ON TABLE public.orders IS 'Заказы клиентов с RLS политиками для мгновенного обновления на всех устройствах';
COMMENT ON COLUMN public.orders.status IS 'Статус заказа: pending, confirmed, in_progress, completed, cancelled';

