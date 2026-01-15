import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type { PromoCode } from '@/types/promocode';
import {
  validatePromoCode,
  recordPromoCodeUsage,
  calculateDiscount,
  formatDiscount,
} from '@/lib/promocodeApi';

interface PromoCodeContextType {
  appliedPromoCode: PromoCode | null;
  discount: number; // Сумма скидки в рублях (для текущей суммы)
  isValidating: boolean;
  error: string | null;
  applyPromoCode: (code: string, orderAmount: number, userPhone?: string) => Promise<{ success: boolean; error?: string }>;
  removePromoCode: () => void;
  recalculateDiscount: (orderAmount: number) => number;
  getFormattedDiscount: () => string;
  recordUsage: (orderId: string, userPhone?: string) => Promise<void>;
}

const PromoCodeContext = createContext<PromoCodeContextType | undefined>(undefined);

const STORAGE_KEY = 'appliedPromoCode';

export function PromoCodeProvider({ children }: { children: React.ReactNode }) {
  const [appliedPromoCode, setAppliedPromoCode] = useState<PromoCode | null>(null);
  const [discount, setDiscount] = useState<number>(0);
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Восстановление промокода из localStorage при загрузке
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const { promoCode, discount: savedDiscount } = JSON.parse(saved);
        if (promoCode && promoCode.id) {
          setAppliedPromoCode(promoCode);
          setDiscount(savedDiscount || 0);
        }
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  // Сохранение в localStorage при изменении
  useEffect(() => {
    if (appliedPromoCode) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        promoCode: appliedPromoCode,
        discount,
      }));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [appliedPromoCode, discount]);

  // Применить промокод
  const applyPromoCode = useCallback(async (
    code: string,
    orderAmount: number,
    userPhone?: string
  ): Promise<{ success: boolean; error?: string }> => {
    setIsValidating(true);
    setError(null);

    try {
      const result = await validatePromoCode(code, orderAmount, userPhone);

      if (!result.valid) {
        setError(result.error || 'Промокод недействителен');
        return { success: false, error: result.error };
      }

      if (result.promoCode) {
        setAppliedPromoCode(result.promoCode);
        setDiscount(result.discount);
        return { success: true };
      }

      return { success: false, error: 'Не удалось применить промокод' };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Ошибка при проверке промокода';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsValidating(false);
    }
  }, []);

  // Удалить промокод
  const removePromoCode = useCallback(() => {
    setAppliedPromoCode(null);
    setDiscount(0);
    setError(null);
  }, []);

  // Пересчитать скидку для новой суммы заказа
  const recalculateDiscount = useCallback((orderAmount: number): number => {
    if (!appliedPromoCode) return 0;

    // Проверить минимальную сумму
    if (appliedPromoCode.min_order_amount && orderAmount < appliedPromoCode.min_order_amount) {
      return 0;
    }

    const newDiscount = calculateDiscount(appliedPromoCode, orderAmount);
    setDiscount(newDiscount);
    return newDiscount;
  }, [appliedPromoCode]);

  // Получить форматированную скидку
  const getFormattedDiscount = useCallback((): string => {
    if (!appliedPromoCode) return '';
    return formatDiscount(appliedPromoCode);
  }, [appliedPromoCode]);

  // Записать использование промокода после оформления заказа
  const recordUsage = useCallback(async (orderId: string, userPhone?: string) => {
    if (!appliedPromoCode) return;

    try {
      await recordPromoCodeUsage(
        appliedPromoCode.id,
        discount,
        orderId,
        userPhone
      );
      // После записи использования очищаем промокод
      removePromoCode();
    } catch (err) {
      console.error('Failed to record promocode usage:', err);
      // Не бросаем ошибку, чтобы не блокировать оформление заказа
    }
  }, [appliedPromoCode, discount, removePromoCode]);

  const value: PromoCodeContextType = {
    appliedPromoCode,
    discount,
    isValidating,
    error,
    applyPromoCode,
    removePromoCode,
    recalculateDiscount,
    getFormattedDiscount,
    recordUsage,
  };

  return (
    <PromoCodeContext.Provider value={value}>
      {children}
    </PromoCodeContext.Provider>
  );
}

export function usePromoCode(): PromoCodeContextType {
  const context = useContext(PromoCodeContext);
  if (context === undefined) {
    throw new Error('usePromoCode must be used within a PromoCodeProvider');
  }
  return context;
}
