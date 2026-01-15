-- SQL миграция для добавления функциональности таймера и push-уведомлений для промокодов
-- Выполните этот скрипт в Supabase Dashboard -> SQL Editor

-- Добавление новых полей в таблицу promocodes
ALTER TABLE promocodes 
ADD COLUMN IF NOT EXISTS timer_enabled BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS timer_duration_hours INTEGER,
ADD COLUMN IF NOT EXISTS timer_start_time TIME,
ADD COLUMN IF NOT EXISTS repeat_interval_days INTEGER,
ADD COLUMN IF NOT EXISTS last_activation_date DATE,
ADD COLUMN IF NOT EXISTS push_notification_enabled BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS push_notification_hours_before INTEGER,
ADD COLUMN IF NOT EXISTS push_notification_message TEXT;

-- Комментарии к новым полям
COMMENT ON COLUMN promocodes.timer_enabled IS 'Включен ли таймер для активации промокода';
COMMENT ON COLUMN promocodes.timer_duration_hours IS 'Длительность таймера в часах (например, 24 для суток)';
COMMENT ON COLUMN promocodes.timer_start_time IS 'Время начала акции (например, 09:00)';
COMMENT ON COLUMN promocodes.repeat_interval_days IS 'Через сколько дней повторять акцию (null = не повторять)';
COMMENT ON COLUMN promocodes.last_activation_date IS 'Дата последней активации промокода';
COMMENT ON COLUMN promocodes.push_notification_enabled IS 'Включены ли push-уведомления для этого промокода';
COMMENT ON COLUMN promocodes.push_notification_hours_before IS 'За сколько часов до конца акции отправлять уведомление';
COMMENT ON COLUMN promocodes.push_notification_message IS 'Текст push-уведомления';

-- Индекс для оптимизации запросов по активным таймерам
CREATE INDEX IF NOT EXISTS idx_promocodes_timer_enabled ON promocodes(timer_enabled, is_active) WHERE timer_enabled = true;



