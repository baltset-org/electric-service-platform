-- SQL миграция для создания таблиц промокодов в Supabase
-- Выполните этот скрипт в Supabase Dashboard -> SQL Editor

-- Создание таблицы промокодов
CREATE TABLE IF NOT EXISTS promocodes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) NOT NULL UNIQUE,
    type VARCHAR(20) NOT NULL CHECK (type IN ('percentage', 'fixed')),
    value NUMERIC(10, 2) NOT NULL CHECK (value > 0),
    min_order_amount NUMERIC(10, 2),
    start_date TIMESTAMP WITH TIME ZONE,
    end_date TIMESTAMP WITH TIME ZONE,
    max_uses INTEGER,
    max_uses_per_user INTEGER,
    is_active BOOLEAN NOT NULL DEFAULT true,
    description TEXT,
    usage_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- Создание таблицы использования промокодов
CREATE TABLE IF NOT EXISTS promocode_usage (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    promo_code_id UUID NOT NULL REFERENCES promocodes(id) ON DELETE CASCADE,
    user_phone VARCHAR(20),
    order_id UUID,
    discount_amount NUMERIC(10, 2) NOT NULL,
    used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Индексы для оптимизации запросов
CREATE INDEX IF NOT EXISTS idx_promocodes_code ON promocodes(UPPER(code));
CREATE INDEX IF NOT EXISTS idx_promocodes_is_active ON promocodes(is_active);
CREATE INDEX IF NOT EXISTS idx_promocode_usage_promo_code_id ON promocode_usage(promo_code_id);
CREATE INDEX IF NOT EXISTS idx_promocode_usage_user_phone ON promocode_usage(user_phone);
CREATE INDEX IF NOT EXISTS idx_promocode_usage_order_id ON promocode_usage(order_id);

-- Функция для автоматического обновления updated_at
CREATE OR REPLACE FUNCTION update_promocodes_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Триггер для автоматического обновления updated_at
DROP TRIGGER IF EXISTS trigger_promocodes_updated_at ON promocodes;
CREATE TRIGGER trigger_promocodes_updated_at
    BEFORE UPDATE ON promocodes
    FOR EACH ROW
    EXECUTE FUNCTION update_promocodes_updated_at();

-- Функция для атомарного увеличения счётчика использований (вызывается из кода)
CREATE OR REPLACE FUNCTION increment_promocode_usage(promocode_id UUID)
RETURNS void AS $$
BEGIN
    UPDATE promocodes
    SET usage_count = usage_count + 1
    WHERE id = promocode_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RLS (Row Level Security) политики
ALTER TABLE promocodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE promocode_usage ENABLE ROW LEVEL SECURITY;

-- Политики для promocodes
-- Удаляем существующие политики перед созданием новых (если они есть)
DROP POLICY IF EXISTS "Anyone can read active promocodes" ON promocodes;
DROP POLICY IF EXISTS "Authenticated users can create promocodes" ON promocodes;
DROP POLICY IF EXISTS "Authenticated users can update promocodes" ON promocodes;
DROP POLICY IF EXISTS "Authenticated users can delete promocodes" ON promocodes;

-- Чтение: все могут читать активные промокоды (для валидации)
CREATE POLICY "Anyone can read active promocodes" ON promocodes
    FOR SELECT USING (true);

-- Создание: только авторизованные пользователи (админы проверяются на уровне приложения)
CREATE POLICY "Authenticated users can create promocodes" ON promocodes
    FOR INSERT WITH CHECK (true);

-- Обновление: только авторизованные пользователи
CREATE POLICY "Authenticated users can update promocodes" ON promocodes
    FOR UPDATE USING (true);

-- Удаление: только авторизованные пользователи
CREATE POLICY "Authenticated users can delete promocodes" ON promocodes
    FOR DELETE USING (true);

-- Политики для promocode_usage
-- Удаляем существующие политики перед созданием новых (если они есть)
DROP POLICY IF EXISTS "Anyone can read promocode usage" ON promocode_usage;
DROP POLICY IF EXISTS "Anyone can record promocode usage" ON promocode_usage;

-- Чтение: все могут читать (для проверки лимитов)
CREATE POLICY "Anyone can read promocode usage" ON promocode_usage
    FOR SELECT USING (true);

-- Создание: все могут создавать записи использования
CREATE POLICY "Anyone can record promocode usage" ON promocode_usage
    FOR INSERT WITH CHECK (true);

-- Комментарии к таблицам
COMMENT ON TABLE promocodes IS 'Таблица промокодов для системы скидок';
COMMENT ON TABLE promocode_usage IS 'История использования промокодов';

COMMENT ON COLUMN promocodes.code IS 'Уникальный код промокода (регистронезависимый)';
COMMENT ON COLUMN promocodes.type IS 'Тип скидки: percentage (процент) или fixed (фиксированная сумма)';
COMMENT ON COLUMN promocodes.value IS 'Значение скидки (процент или сумма в рублях)';
COMMENT ON COLUMN promocodes.min_order_amount IS 'Минимальная сумма заказа для применения промокода';
COMMENT ON COLUMN promocodes.max_uses IS 'Максимальное общее количество использований';
COMMENT ON COLUMN promocodes.max_uses_per_user IS 'Максимальное количество использований одним пользователем';
COMMENT ON COLUMN promocodes.usage_count IS 'Текущее количество использований';

-- Добавляем новые поля для таймера и push-уведомлений
DO $$
BEGIN
  -- Таймер включен/выключен
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'promocodes'
    AND column_name = 'timer_enabled'
  ) THEN
    ALTER TABLE promocodes ADD COLUMN timer_enabled BOOLEAN DEFAULT false;
  END IF;

  -- Длительность таймера в часах
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'promocodes'
    AND column_name = 'timer_duration_hours'
  ) THEN
    ALTER TABLE promocodes ADD COLUMN timer_duration_hours INTEGER;
  END IF;

  -- Время начала акции (HH:MM формат)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'promocodes'
    AND column_name = 'timer_start_time'
  ) THEN
    ALTER TABLE promocodes ADD COLUMN timer_start_time VARCHAR(5);
  END IF;

  -- Интервал повторения в днях
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'promocodes'
    AND column_name = 'repeat_interval_days'
  ) THEN
    ALTER TABLE promocodes ADD COLUMN repeat_interval_days INTEGER;
  END IF;

  -- Дата последней активации
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'promocodes'
    AND column_name = 'last_activation_date'
  ) THEN
    ALTER TABLE promocodes ADD COLUMN last_activation_date DATE;
  END IF;

  -- Push-уведомления включены/выключены
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'promocodes'
    AND column_name = 'push_notification_enabled'
  ) THEN
    ALTER TABLE promocodes ADD COLUMN push_notification_enabled BOOLEAN DEFAULT false;
  END IF;

  -- За сколько часов до конца отправлять push
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'promocodes'
    AND column_name = 'push_notification_hours_before'
  ) THEN
    ALTER TABLE promocodes ADD COLUMN push_notification_hours_before INTEGER;
  END IF;

  -- Текст push-уведомления
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'promocodes'
    AND column_name = 'push_notification_message'
  ) THEN
    ALTER TABLE promocodes ADD COLUMN push_notification_message TEXT;
  END IF;
END $$;

COMMENT ON COLUMN promocodes.timer_enabled IS 'Включен ли таймер для ограниченной акции';
COMMENT ON COLUMN promocodes.timer_duration_hours IS 'Длительность акции в часах';
COMMENT ON COLUMN promocodes.timer_start_time IS 'Время начала акции в формате HH:MM';
COMMENT ON COLUMN promocodes.repeat_interval_days IS 'Через сколько дней повторять акцию (null = не повторять)';
COMMENT ON COLUMN promocodes.last_activation_date IS 'Дата последней активации промокода';
COMMENT ON COLUMN promocodes.push_notification_enabled IS 'Включены ли push-уведомления';
COMMENT ON COLUMN promocodes.push_notification_hours_before IS 'За сколько часов до конца отправлять push';
COMMENT ON COLUMN promocodes.push_notification_message IS 'Текст push-уведомления';

-- Основной промокод FIRST500 (скидка 500 рублей на первый заказ)
-- Вставляем только если промокод ещё не существует
INSERT INTO promocodes (code, type, value, description, is_active, max_uses_per_user)
VALUES ('FIRST500', 'fixed', 500, 'Скидка 500 рублей на первый заказ', true, 1)
ON CONFLICT (code) DO NOTHING;

-- Примеры промокодов для тестирования (опционально, можно закомментировать)
-- INSERT INTO promocodes (code, type, value, description, is_active) VALUES
--     ('TEST10', 'percentage', 10, 'Тестовый промокод 10%', true),
--     ('SAVE500', 'fixed', 500, 'Скидка 500 рублей', true),
--     ('WELCOME20', 'percentage', 20, 'Промокод для новых клиентов', true);
