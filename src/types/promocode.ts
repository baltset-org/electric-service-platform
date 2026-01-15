// Типы для системы промокодов

export type PromoCodeType = 'percentage' | 'fixed';

export interface PromoCode {
  id: string;
  code: string; // Уникальный код промокода (uppercase)
  type: PromoCodeType; // Тип скидки
  value: number; // Значение скидки (процент или сумма в рублях)
  min_order_amount?: number; // Минимальная сумма заказа
  start_date?: string; // ISO date string
  end_date?: string; // ISO date string
  max_uses?: number; // Максимальное количество использований
  max_uses_per_user?: number; // Лимит использований одним пользователем
  is_active: boolean; // Активен ли промокод
  description?: string; // Описание для админа
  usage_count: number; // Текущее количество использований
  created_at: string;
  updated_at: string;
  created_by?: string; // ID админа, создавшего промокод
  // Новые поля для таймера и push-уведомлений
  timer_enabled?: boolean; // Включен ли таймер для активации промокода
  timer_duration_hours?: number; // Длительность таймера в часах (например, 24 для суток)
  timer_start_time?: string; // Время начала акции (например, "09:00")
  repeat_interval_days?: number; // Через сколько дней повторять акцию (null = не повторять)
  last_activation_date?: string; // Дата последней активации промокода (ISO date string)
  push_notification_enabled?: boolean; // Включены ли push-уведомления для этого промокода
  push_notification_hours_before?: number; // За сколько часов до конца акции отправлять уведомление
  push_notification_message?: string; // Текст push-уведомления
}

export interface PromoCodeUsage {
  id: string;
  promo_code_id: string;
  user_phone?: string; // Телефон пользователя (для идентификации)
  order_id?: string; // ID заказа
  discount_amount: number; // Сумма скидки, которую получил пользователь
  used_at: string;
}

export interface PromoCodeValidationResult {
  valid: boolean;
  discount: number; // Сумма скидки в рублях
  error?: string;
  promoCode?: PromoCode;
}

// Форма создания/редактирования промокода
export interface PromoCodeFormData {
  code: string;
  type: PromoCodeType;
  value: number;
  min_order_amount?: number;
  start_date?: string;
  end_date?: string;
  max_uses?: number;
  max_uses_per_user?: number;
  is_active: boolean;
  description?: string;
  // Новые поля для таймера и push-уведомлений
  timer_enabled?: boolean;
  timer_duration_hours?: number;
  timer_start_time?: string;
  repeat_interval_days?: number;
  last_activation_date?: string;
  push_notification_enabled?: boolean;
  push_notification_hours_before?: number;
  push_notification_message?: string;
}

// Ошибки валидации промокода
export const PROMO_CODE_ERRORS = {
  NOT_FOUND: 'Промокод не найден',
  INACTIVE: 'Промокод неактивен',
  EXPIRED: 'Срок действия промокода истёк',
  NOT_STARTED: 'Промокод ещё не активен',
  MIN_AMOUNT: 'Минимальная сумма заказа для этого промокода',
  MAX_USES_REACHED: 'Промокод больше не действует',
  USER_LIMIT_REACHED: 'Вы уже использовали этот промокод максимальное количество раз',
  ALREADY_APPLIED: 'Промокод уже применён',
} as const;
