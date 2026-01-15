import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Icon from '@/components/ui/icon';
import { IMaskInput } from 'react-imask';
import { trackConversion } from '@/utils/analytics';

interface ExitIntentPopupProps {
  onPhoneSubmit?: (phone: string) => void;
}

export default function ExitIntentPopup({ onPhoneSubmit }: ExitIntentPopupProps) {
  const [showPopup, setShowPopup] = useState(false);
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasShown, setHasShown] = useState(false);

  useEffect(() => {
    // Проверяем, показывали ли уже попап в этой сессии
    const hasShownBefore = sessionStorage.getItem('exitIntentShown');
    if (hasShownBefore) {
      return;
    }

    const handleMouseLeave = (e: MouseEvent) => {
      // Срабатывает когда курсор покидает область окна (движется вверх за пределы окна)
      if (e.clientY <= 0 && !hasShown) {
        setShowPopup(true);
        setHasShown(true);
        sessionStorage.setItem('exitIntentShown', 'true');
        
        // Трекинг события
        trackConversion('exit_intent_popup_shown');
      }
    };

    // Для мобильных устройств отслеживаем уход со страницы через visibility API
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && !hasShown) {
        setShowPopup(true);
        setHasShown(true);
        sessionStorage.setItem('exitIntentShown', 'true');
        trackConversion('exit_intent_popup_shown');
      }
    };

    // Добавляем обработчики
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [hasShown]);

  const handleSubmit = async () => {
    if (!phone || phone.replace(/[^0-9]/g, '').length < 11) {
      return;
    }

    setIsSubmitting(true);

    // Трекинг конверсии
    trackConversion('exit_intent_phone_submitted', 500);

    // Вызываем callback если передан
    if (onPhoneSubmit) {
      onPhoneSubmit(phone);
    }

    // Сохраняем телефон в localStorage для последующего использования
    localStorage.setItem('leadPhone', phone);
    localStorage.setItem('leadSource', 'exit_intent_popup');

    // Отправляем данные на сервер
    try {
      console.log('[ExitIntentPopup] Отправка лида на сервер:', { phone, source: 'exit_intent_popup' });

      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone: phone,
          source: 'exit_intent_popup'
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('[ExitIntentPopup] ✓ Лид успешно отправлен:', result);
      } else {
        console.error('[ExitIntentPopup] ✗ Ошибка отправки лида:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('[ExitIntentPopup] ✗ Ошибка при отправке лида:', error);
    }

    // Показываем благодарность и закрываем
    setTimeout(() => {
      setShowPopup(false);
      setIsSubmitting(false);
    }, 1000);
  };

  return (
    <Dialog open={showPopup} onOpenChange={setShowPopup}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="text-center space-y-2">
            <div className="mx-auto w-16 h-16 bg-gradient-to-br from-red-500 to-orange-500 rounded-full flex items-center justify-center mb-4">
              <Icon name="Gift" size={32} className="text-white" />
            </div>
            <DialogTitle className="text-2xl font-bold text-center">
              Получите скидку 500 РУБЛЕЙ на первый заказ!
            </DialogTitle>
            <p className="text-sm text-gray-600 text-center mt-2">
              Оставьте телефон и мы свяжемся с вами в течение 5 минут
            </p>
          </div>
        </DialogHeader>
        
        <div className="space-y-4 mt-6">
          <div>
            <label className="block text-sm font-medium mb-2">
              Ваш телефон <span className="text-red-500">*</span>
            </label>
            <IMaskInput
              mask="8 (000) 000-00-00"
              value={phone}
              onAccept={(value: string) => setPhone(value)}
              placeholder="8 (___) ___-__-__"
              className="w-full p-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all text-lg"
              style={{ fontSize: '16px' }}
            />
          </div>

          <Button
            onClick={handleSubmit}
            disabled={!phone || phone.replace(/[^0-9]/g, '').length < 11 || isSubmitting}
            className="w-full h-12 bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white font-bold text-lg shadow-lg transition-all transform hover:scale-[1.02]"
          >
            {isSubmitting ? (
              <>
                <Icon name="Loader2" size={20} className="mr-2 animate-spin" />
                Отправляем...
              </>
            ) : (
              <>
                Получить скидку 500 ₽
                <Icon name="ArrowRight" size={20} className="ml-2" />
              </>
            )}
          </Button>

          <p className="text-xs text-gray-500 text-center">
            Нажимая кнопку, вы соглашаетесь с политикой конфиденциальности
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}



