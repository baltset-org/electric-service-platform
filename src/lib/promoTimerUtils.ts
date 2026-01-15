// Утилиты для работы с таймерами промокодов

import { supabase } from './supabase';
import type { PromoCode } from '@/types/promocode';

/**
 * Проверяет, активен ли промокод с таймером в данный момент
 */
export function isPromoCodeTimerActive(promoCode: PromoCode): boolean {
  if (!promoCode.timer_enabled || !promoCode.timer_duration_hours || !promoCode.timer_start_time) {
    return false;
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  // Получаем время начала акции
  const [hours, minutes] = promoCode.timer_start_time.split(':').map(Number);
  const startTime = new Date(today);
  startTime.setHours(hours, minutes, 0, 0);
  
  // Вычисляем время окончания акции
  const endTime = new Date(startTime);
  endTime.setHours(endTime.getHours() + promoCode.timer_duration_hours);
  
  // Проверяем, находимся ли мы в интервале акции
  return now >= startTime && now < endTime;
}

/**
 * Вычисляет оставшееся время до конца акции промокода
 */
export function getTimeLeftForPromoCode(promoCode: PromoCode): { hours: number; minutes: number; seconds: number } | null {
  if (!promoCode.timer_enabled || !promoCode.timer_duration_hours || !promoCode.timer_start_time) {
    return null;
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  const [hours, minutes] = promoCode.timer_start_time.split(':').map(Number);
  const startTime = new Date(today);
  startTime.setHours(hours, minutes, 0, 0);
  
  const endTime = new Date(startTime);
  endTime.setHours(endTime.getHours() + promoCode.timer_duration_hours);
  
  const difference = endTime.getTime() - now.getTime();
  
  if (difference <= 0) {
    return { hours: 0, minutes: 0, seconds: 0 };
  }
  
  const totalHours = Math.floor(difference / (1000 * 60 * 60));
  const totalMinutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
  const totalSeconds = Math.floor((difference % (1000 * 60)) / 1000);
  
  return {
    hours: totalHours,
    minutes: totalMinutes,
    seconds: totalSeconds
  };
}

/**
 * Проверяет, нужно ли автоматически активировать промокод (для повторяющихся акций)
 */
export async function checkAndActivatePromoCode(promoCode: PromoCode): Promise<boolean> {
  if (!promoCode.timer_enabled || !promoCode.repeat_interval_days || !promoCode.timer_start_time) {
    return false;
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  // Если промокод уже активен сегодня, не активируем повторно
  if (isPromoCodeTimerActive(promoCode)) {
    return false;
  }
  
  // Проверяем, прошло ли достаточно дней с последней активации
  if (promoCode.last_activation_date) {
    const lastActivation = new Date(promoCode.last_activation_date);
    const daysSinceActivation = Math.floor((today.getTime() - lastActivation.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysSinceActivation < promoCode.repeat_interval_days) {
      return false;
    }
  }
  
  // Проверяем, наступило ли время начала акции сегодня
  const [hours, minutes] = promoCode.timer_start_time.split(':').map(Number);
  const startTime = new Date(today);
  startTime.setHours(hours, minutes, 0, 0);
  
  // Если время начала акции уже прошло сегодня, активируем
  if (now >= startTime) {
    // Обновляем дату последней активации
    const { getAdminClient } = await import('./supabase');
    const adminClient = getAdminClient();
    
    await adminClient
      .from('promocodes')
      .update({ last_activation_date: today.toISOString().split('T')[0] })
      .eq('id', promoCode.id);
    
    return true;
  }
  
  return false;
}

/**
 * Получает активные промокоды с таймером
 */
export async function getActivePromoCodesWithTimer(): Promise<PromoCode[]> {
  const { data, error } = await supabase
    .from('promocodes')
    .select('*')
    .eq('is_active', true)
    .eq('timer_enabled', true);
  
  if (error) {
    console.error('Error fetching promocodes with timer:', error);
    return [];
  }
  
  // Проверяем и активируем промокоды, которые нужно активировать
  const promoCodes = data || [];
  for (const promoCode of promoCodes) {
    await checkAndActivatePromoCode(promoCode);
  }
  
  // Возвращаем только активные в данный момент промокоды
  return promoCodes.filter(pc => isPromoCodeTimerActive(pc));
}

/**
 * Проверяет, нужно ли отправить push-уведомление для промокода
 */
export function shouldSendPushNotification(promoCode: PromoCode): boolean {
  if (!promoCode.push_notification_enabled || !promoCode.push_notification_hours_before) {
    return false;
  }
  
  const timeLeft = getTimeLeftForPromoCode(promoCode);
  if (!timeLeft) {
    return false;
  }
  
  // Проверяем, осталось ли меньше или равно указанному количеству часов
  const totalHoursLeft = timeLeft.hours + (timeLeft.minutes > 0 ? 1 : 0);
  return totalHoursLeft <= promoCode.push_notification_hours_before && totalHoursLeft > 0;
}



