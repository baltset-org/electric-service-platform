-- SQL скрипт для обновления промокода FIRST500 с настройками таймера и push-уведомлений
-- Выполните этот скрипт в Supabase Dashboard -> SQL Editor

-- Добавляем колонки для таймера и push-уведомлений, если их еще нет
ALTER TABLE promocodes 
ADD COLUMN IF NOT EXISTS timer_enabled BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS timer_duration_hours INTEGER,
ADD COLUMN IF NOT EXISTS timer_start_time VARCHAR(5),
ADD COLUMN IF NOT EXISTS repeat_interval_days INTEGER,
ADD COLUMN IF NOT EXISTS last_activation_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS push_notification_enabled BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS push_notification_hours_before INTEGER,
ADD COLUMN IF NOT EXISTS push_notification_message TEXT;

-- Обновляем промокод FIRST500 с настройками таймера и push-уведомлений
UPDATE promocodes
SET 
    timer_enabled = true,
    timer_duration_hours = 24,
    timer_start_time = '09:00',
    repeat_interval_days = NULL, -- Не повторять автоматически
    push_notification_enabled = true,
    push_notification_hours_before = 5,
    push_notification_message = '🔥 Спецпредложение! Скидка 500 ₽ на первый заказ — успейте до окончания таймера! Нажмите, чтобы получить промокод.',
    updated_at = NOW()
WHERE code = 'FIRST500';

-- Если промокод FIRST500 не существует, создаем его
INSERT INTO promocodes (
    code, 
    type, 
    value, 
    description, 
    is_active, 
    max_uses_per_user,
    timer_enabled,
    timer_duration_hours,
    timer_start_time,
    push_notification_enabled,
    push_notification_hours_before,
    push_notification_message
)
VALUES (
    'FIRST500', 
    'fixed', 
    500, 
    'Скидка 500 рублей на первый заказ', 
    true, 
    1,
    true,
    24,
    '09:00',
    true,
    5,
    '🔥 Спецпредложение! Скидка 500 ₽ на первый заказ — успейте до окончания таймера! Нажмите, чтобы получить промокод.'
)
ON CONFLICT (code) DO UPDATE SET
    timer_enabled = EXCLUDED.timer_enabled,
    timer_duration_hours = EXCLUDED.timer_duration_hours,
    timer_start_time = EXCLUDED.timer_start_time,
    push_notification_enabled = EXCLUDED.push_notification_enabled,
    push_notification_hours_before = EXCLUDED.push_notification_hours_before,
    push_notification_message = EXCLUDED.push_notification_message,
    updated_at = NOW();



