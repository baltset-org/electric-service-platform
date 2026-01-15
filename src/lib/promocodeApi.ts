import { supabase, getAdminClient } from './supabase';
import type {
  PromoCode,
  PromoCodeUsage,
  PromoCodeValidationResult,
  PromoCodeFormData,
  PROMO_CODE_ERRORS
} from '@/types/promocode';

// Нормализация кода промокода (uppercase, trim)
function normalizeCode(code: string): string {
  return code.trim().toUpperCase();
}

// Расчёт скидки
export function calculateDiscount(promoCode: PromoCode, orderAmount: number): number {
  if (promoCode.type === 'percentage') {
    const discount = (orderAmount * promoCode.value) / 100;
    return Math.round(discount * 100) / 100; // Округление до копеек
  } else {
    // Фиксированная скидка не может быть больше суммы заказа
    return Math.min(promoCode.value, orderAmount);
  }
}

// Форматирование скидки для отображения
export function formatDiscount(promoCode: PromoCode): string {
  if (promoCode.type === 'percentage') {
    return `-${promoCode.value}%`;
  } else {
    return `-${promoCode.value.toLocaleString('ru-RU')} ₽`;
  }
}

// ============ CRUD операции для админки ============

// Получить все промокоды (для админа)
export async function getPromoCodes(): Promise<PromoCode[]> {
  const { data, error } = await supabase
    .from('promocodes')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching promocodes:', error);
    throw new Error('Не удалось загрузить промокоды');
  }

  return data || [];
}

// Получить промокод по ID
export async function getPromoCodeById(id: string): Promise<PromoCode | null> {
  const { data, error } = await supabase
    .from('promocodes')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // Not found
    console.error('Error fetching promocode:', error);
    throw new Error('Не удалось загрузить промокод');
  }

  return data;
}

// Получить промокод по коду
export async function getPromoCodeByCode(code: string): Promise<PromoCode | null> {
  const normalizedCode = normalizeCode(code);

  const { data, error } = await supabase
    .from('promocodes')
    .select('*')
    .ilike('code', normalizedCode)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // Not found
    console.error('Error fetching promocode by code:', error);
    return null;
  }

  return data;
}

// Создать промокод
export async function createPromoCode(formData: PromoCodeFormData): Promise<PromoCode> {
  const adminClient = getAdminClient();

  const promoCodeData = {
    code: normalizeCode(formData.code),
    type: formData.type,
    value: formData.value,
    min_order_amount: formData.min_order_amount || null,
    start_date: formData.start_date || null,
    end_date: formData.end_date || null,
    max_uses: formData.max_uses || null,
    max_uses_per_user: formData.max_uses_per_user || null,
    is_active: formData.is_active,
    description: formData.description || null,
    usage_count: 0,
    timer_enabled: formData.timer_enabled || false,
    timer_duration_hours: formData.timer_duration_hours || null,
    timer_start_time: formData.timer_start_time || null,
    repeat_interval_days: formData.repeat_interval_days || null,
    last_activation_date: formData.last_activation_date || null,
    push_notification_enabled: formData.push_notification_enabled || false,
    push_notification_hours_before: formData.push_notification_hours_before || null,
    push_notification_message: formData.push_notification_message || null,
  };

  const { data, error } = await adminClient
    .from('promocodes')
    .insert(promoCodeData)
    .select()
    .single();

  if (error) {
    console.error('Error creating promocode:', error);
    if (error.code === '23505') {
      throw new Error('Промокод с таким кодом уже существует');
    }
    throw new Error('Не удалось создать промокод');
  }

  return data;
}

// Обновить промокод
export async function updatePromoCode(id: string, formData: Partial<PromoCodeFormData>): Promise<PromoCode> {
  const adminClient = getAdminClient();

  const updateData: Record<string, unknown> = {};

  if (formData.code !== undefined) {
    updateData.code = normalizeCode(formData.code);
  }
  if (formData.type !== undefined) updateData.type = formData.type;
  if (formData.value !== undefined) updateData.value = formData.value;
  if (formData.min_order_amount !== undefined) {
    updateData.min_order_amount = formData.min_order_amount || null;
  }
  if (formData.start_date !== undefined) {
    updateData.start_date = formData.start_date || null;
  }
  if (formData.end_date !== undefined) {
    updateData.end_date = formData.end_date || null;
  }
  if (formData.max_uses !== undefined) {
    updateData.max_uses = formData.max_uses || null;
  }
  if (formData.max_uses_per_user !== undefined) {
    updateData.max_uses_per_user = formData.max_uses_per_user || null;
  }
  if (formData.is_active !== undefined) updateData.is_active = formData.is_active;
  if (formData.description !== undefined) {
    updateData.description = formData.description || null;
  }
  if (formData.timer_enabled !== undefined) updateData.timer_enabled = formData.timer_enabled;
  if (formData.timer_duration_hours !== undefined) {
    updateData.timer_duration_hours = formData.timer_duration_hours || null;
  }
  if (formData.timer_start_time !== undefined) {
    updateData.timer_start_time = formData.timer_start_time || null;
  }
  if (formData.repeat_interval_days !== undefined) {
    updateData.repeat_interval_days = formData.repeat_interval_days || null;
  }
  if (formData.last_activation_date !== undefined) {
    updateData.last_activation_date = formData.last_activation_date || null;
  }
  // Сохраняем настройки push-уведомлений всегда, даже если они отключены
  if (formData.push_notification_enabled !== undefined) {
    updateData.push_notification_enabled = formData.push_notification_enabled;
  }
  // Сохраняем hours_before даже если push_notification_enabled = false (для будущего использования)
  if (formData.push_notification_hours_before !== undefined) {
    updateData.push_notification_hours_before = formData.push_notification_hours_before || null;
  }
  // Сохраняем message даже если push_notification_enabled = false (для будущего использования)
  if (formData.push_notification_message !== undefined) {
    updateData.push_notification_message = formData.push_notification_message || null;
  }

  const { data, error } = await adminClient
    .from('promocodes')
    .update(updateData)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Error updating promocode:', error);
    console.error('Update data:', updateData);
    console.error('Promocode ID:', id);
    
    // Более детальные сообщения об ошибках
    if (error.code === '23505') {
      throw new Error('Промокод с таким кодом уже существует');
    }
    if (error.code === '42703') {
      // Колонка не существует
      throw new Error('Колонка не существует в таблице. Выполните SQL скрипт update_first500_promo.sql в Supabase SQL Editor для добавления необходимых колонок.');
    }
    if (error.message) {
      throw new Error(`Не удалось обновить промокод: ${error.message}`);
    }
    throw new Error(`Не удалось обновить промокод. Код ошибки: ${error.code || 'unknown'}`);
  }

  return data;
}

// Удалить промокод
export async function deletePromoCode(id: string): Promise<void> {
  const adminClient = getAdminClient();

  const { error } = await adminClient
    .from('promocodes')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting promocode:', error);
    throw new Error('Не удалось удалить промокод');
  }
}

// Переключить статус промокода
export async function togglePromoCodeStatus(id: string, isActive: boolean): Promise<PromoCode> {
  return updatePromoCode(id, { is_active: isActive });
}

// ============ Валидация и применение ============

// Получить количество использований промокода пользователем
async function getUserUsageCount(promoCodeId: string, userPhone: string): Promise<number> {
  const { count, error } = await supabase
    .from('promocode_usage')
    .select('*', { count: 'exact', head: true })
    .eq('promo_code_id', promoCodeId)
    .eq('user_phone', userPhone);

  if (error) {
    console.error('Error counting user usage:', error);
    return 0;
  }

  return count || 0;
}

// Валидация промокода
export async function validatePromoCode(
  code: string,
  orderAmount: number,
  userPhone?: string
): Promise<PromoCodeValidationResult> {
  try {
    // 1. Получить промокод
    const promoCode = await getPromoCodeByCode(code);

    if (!promoCode) {
      return { valid: false, discount: 0, error: 'Промокод не найден' };
    }

    // 2. Проверить активность
    if (!promoCode.is_active) {
      return { valid: false, discount: 0, error: 'Промокод неактивен' };
    }

    // 3. Проверить даты
    const now = new Date();

    if (promoCode.start_date && new Date(promoCode.start_date) > now) {
      return { valid: false, discount: 0, error: 'Промокод ещё не активен' };
    }

    if (promoCode.end_date && new Date(promoCode.end_date) < now) {
      return { valid: false, discount: 0, error: 'Срок действия промокода истёк' };
    }

    // 4. Проверить минимальную сумму заказа
    if (promoCode.min_order_amount && orderAmount < promoCode.min_order_amount) {
      return {
        valid: false,
        discount: 0,
        error: `Минимальная сумма заказа для этого промокода: ${promoCode.min_order_amount.toLocaleString('ru-RU')} ₽`
      };
    }

    // 5. Проверить общий лимит использований
    if (promoCode.max_uses && promoCode.usage_count >= promoCode.max_uses) {
      return { valid: false, discount: 0, error: 'Промокод больше не действует' };
    }

    // 6. Проверить лимит для пользователя
    if (promoCode.max_uses_per_user && userPhone) {
      const userUsageCount = await getUserUsageCount(promoCode.id, userPhone);
      if (userUsageCount >= promoCode.max_uses_per_user) {
        return {
          valid: false,
          discount: 0,
          error: 'Вы уже использовали этот промокод максимальное количество раз'
        };
      }
    }

    // 7. Рассчитать скидку
    const discount = calculateDiscount(promoCode, orderAmount);

    return {
      valid: true,
      discount,
      promoCode,
    };
  } catch (error) {
    console.error('Error validating promocode:', error);
    return { valid: false, discount: 0, error: 'Ошибка при проверке промокода' };
  }
}

// Записать использование промокода
export async function recordPromoCodeUsage(
  promoCodeId: string,
  discountAmount: number,
  orderId?: string,
  userPhone?: string
): Promise<void> {
  const adminClient = getAdminClient();

  // 1. Записать использование
  const { error: usageError } = await adminClient
    .from('promocode_usage')
    .insert({
      promo_code_id: promoCodeId,
      order_id: orderId || null,
      user_phone: userPhone || null,
      discount_amount: discountAmount,
    });

  if (usageError) {
    console.error('Error recording promocode usage:', usageError);
    throw new Error('Не удалось записать использование промокода');
  }

  // 2. Увеличить счётчик использований
  const { error: updateError } = await adminClient
    .rpc('increment_promocode_usage', { promocode_id: promoCodeId });

  // Если RPC функции нет, используем обычный update
  if (updateError) {
    const { data: promoCode } = await adminClient
      .from('promocodes')
      .select('usage_count')
      .eq('id', promoCodeId)
      .single();

    if (promoCode) {
      await adminClient
        .from('promocodes')
        .update({ usage_count: (promoCode.usage_count || 0) + 1 })
        .eq('id', promoCodeId);
    }
  }
}

// ============ Статистика ============

// Получить статистику использования промокода
export async function getPromoCodeUsageStats(promoCodeId: string): Promise<PromoCodeUsage[]> {
  const { data, error } = await supabase
    .from('promocode_usage')
    .select('*')
    .eq('promo_code_id', promoCodeId)
    .order('used_at', { ascending: false });

  if (error) {
    console.error('Error fetching promocode usage stats:', error);
    throw new Error('Не удалось загрузить статистику');
  }

  return data || [];
}

// Получить общую статистику по всем промокодам
export async function getPromoCodesStats(): Promise<{
  totalCodes: number;
  activeCodes: number;
  totalUsages: number;
  totalDiscount: number;
}> {
  const [codesResult, usagesResult] = await Promise.all([
    supabase.from('promocodes').select('id, is_active', { count: 'exact' }),
    supabase.from('promocode_usage').select('discount_amount'),
  ]);

  const totalCodes = codesResult.count || 0;
  const activeCodes = codesResult.data?.filter(c => c.is_active).length || 0;
  const totalUsages = usagesResult.data?.length || 0;
  const totalDiscount = usagesResult.data?.reduce((sum, u) => sum + (u.discount_amount || 0), 0) || 0;

  return { totalCodes, activeCodes, totalUsages, totalDiscount };
}
