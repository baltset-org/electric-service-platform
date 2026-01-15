import { useState, useEffect } from 'react';
import Icon from '@/components/ui/icon';
import { useToast } from '@/hooks/use-toast';
import { getActivePromoCodesWithTimer, getTimeLeftForPromoCode, isPromoCodeTimerActive } from '@/lib/promoTimerUtils';
import type { PromoCode } from '@/types/promocode';

interface DiscountTimerProps {
  discount?: number;
  discountAmount?: number;
  className?: string;
  promoCode?: string;
  promoCodeId?: string; // ID промокода из базы данных
}

export default function DiscountTimer({
  discount = 10,
  discountAmount,
  className = '',
  promoCode = 'FIRST500',
  promoCodeId
}: DiscountTimerProps) {
  const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number } | null>(null);
  const [showPromoCode, setShowPromoCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activePromoCode, setActivePromoCode] = useState<PromoCode | null>(null);
  const { toast } = useToast();

  // Загружаем активный промокод с таймером
  useEffect(() => {
    const loadPromoCode = async () => {
      if (promoCodeId) {
        // Если указан ID, загружаем конкретный промокод
        const { supabase } = await import('@/lib/supabase');
        const { data } = await supabase
          .from('promocodes')
          .select('*')
          .eq('id', promoCodeId)
          .eq('is_active', true)
          .eq('timer_enabled', true)
          .single();
        
        if (data && isPromoCodeTimerActive(data)) {
          setActivePromoCode(data);
          const timeLeftData = getTimeLeftForPromoCode(data);
          if (timeLeftData) {
            setTimeLeft(timeLeftData);
          } else {
            setTimeLeft(calculateTimeLeftUntilEndOfDay());
          }
        } else {
          // Fallback к старой логике (до конца дня)
          setTimeLeft(calculateTimeLeftUntilEndOfDay());
        }
      } else {
        // Иначе загружаем первый активный промокод с таймером
        const activeCodes = await getActivePromoCodesWithTimer();
          if (activeCodes.length > 0) {
            const code = activeCodes[0];
            setActivePromoCode(code);
            const timeLeftData = getTimeLeftForPromoCode(code);
            if (timeLeftData) {
              setTimeLeft(timeLeftData);
            } else {
              setTimeLeft(calculateTimeLeftUntilEndOfDay());
            }
          } else {
            // Fallback к старой логике (до конца дня)
            setTimeLeft(calculateTimeLeftUntilEndOfDay());
          }
      }
    };
    
    loadPromoCode();
  }, [promoCodeId]);

  useEffect(() => {
    if (!timeLeft) return;
    
    const timer = setInterval(() => {
      if (activePromoCode) {
        const newTimeLeft = getTimeLeftForPromoCode(activePromoCode);
        if (newTimeLeft) {
          setTimeLeft(newTimeLeft);
        } else {
          setTimeLeft(calculateTimeLeftUntilEndOfDay());
        }
      } else {
        setTimeLeft(calculateTimeLeftUntilEndOfDay());
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [activePromoCode]);

  function calculateTimeLeftUntilEndOfDay() {
    const now = new Date();
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const difference = endOfDay.getTime() - now.getTime();

    if (difference <= 0) {
      return { hours: 0, minutes: 0, seconds: 0 };
    }

    const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((difference / (1000 * 60)) % 60);
    const seconds = Math.floor((difference / 1000) % 60);

    return { hours, minutes, seconds };
  }
  
  // Используем данные из промокода, если доступны
  const displayPromoCode = activePromoCode?.code || promoCode;
  const displayDiscountAmount = activePromoCode 
    ? (activePromoCode.type === 'fixed' ? activePromoCode.value : undefined)
    : discountAmount;
  const displayDiscount = activePromoCode
    ? (activePromoCode.type === 'percentage' ? activePromoCode.value : undefined)
    : discount;

  const formatTime = (value: number) => value.toString().padStart(2, '0');

  const handleClick = () => {
    setShowPromoCode(!showPromoCode);
  };

  const handleCopyPromoCode = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(displayPromoCode);
      setCopied(true);
      toast({
        title: "Промокод скопирован!",
        description: `Промокод ${displayPromoCode} скопирован в буфер обмена`,
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({
        title: "Ошибка",
        description: "Не удалось скопировать промокод",
        variant: "destructive",
      });
    }
  };

  if (!timeLeft || (timeLeft.hours === 0 && timeLeft.minutes === 0 && timeLeft.seconds === 0)) {
    return null;
  }

  return (
    <div
      className={`bg-gradient-to-r from-green-500 to-emerald-600 text-white p-4 rounded-lg shadow-lg cursor-pointer transition-all hover:shadow-xl hover:scale-[1.02] ${className}`}
      onClick={handleClick}
    >
      <div className="flex items-center justify-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Icon name="Clock" size={24} className="animate-pulse" />
          <span className="font-bold text-lg">
            {displayDiscountAmount
              ? `Скидка ${displayDiscountAmount} ₽ на первый заказ!`
              : `Скидка ${displayDiscount || 10}% только сегодня!`}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Осталось:</span>
          <div className="flex items-center gap-1 font-mono text-xl font-bold bg-white/20 px-3 py-1 rounded">
            <span>{formatTime(timeLeft.hours)}</span>
            <span>:</span>
            <span>{formatTime(timeLeft.minutes)}</span>
            <span>:</span>
            <span>{formatTime(timeLeft.seconds)}</span>
          </div>
        </div>
      </div>

      {/* Промокод показывается при клике */}
      {showPromoCode && (
        <div className="mt-3 pt-3 border-t border-white/30 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex flex-col items-center gap-2">
            <span className="text-sm font-medium">Ваш промокод:</span>
            <div
              className="flex items-center gap-2 bg-white text-green-600 px-4 py-2 rounded-lg font-bold text-xl cursor-pointer hover:bg-green-50 transition-colors"
              onClick={handleCopyPromoCode}
            >
              <Icon name="Tag" size={20} />
              <span>{displayPromoCode}</span>
              <Icon name={copied ? "Check" : "Copy"} size={18} className={copied ? "text-green-600" : ""} />
            </div>
            <span className="text-xs text-white/80">Нажмите, чтобы скопировать</span>
          </div>
        </div>
      )}

      {!showPromoCode && (
        <div className="mt-2 text-center text-xs text-white/80 animate-pulse">
          Нажмите, чтобы получить промокод
        </div>
      )}
    </div>
  );
}

