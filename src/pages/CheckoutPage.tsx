import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { IMaskInput } from 'react-imask';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import Icon from '@/components/ui/icon';
import { useCart } from '@/contexts/CartContext';
import { usePromoCode } from '@/contexts/PromoCodeContext';
import { calculateItemPrice, getDiscount, getCableDiscount, calculateFrames, Product, calculateOrderTotal, MASTER_VISIT_ID } from '@/types/electrical';
import PageHeader from '@/components/PageHeader';
import PageNavigation from '@/components/PageNavigation';
import BottomNavigation from '@/components/BottomNavigation';
import ContactModal from '@/components/ContactModal';
import CheckoutProgressBar from '@/components/CheckoutProgressBar';
import { toast } from '@/hooks/use-toast';
import { trackBeginCheckout, trackPurchase, trackPhoneEntered } from '@/utils/analytics';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { cart, createOrder, addToCart } = useCart();
  const { appliedPromoCode, discount, recordUsage, removePromoCode, applyPromoCode, isValidating, error: promoError } = usePromoCode();
  const [showContactModal, setShowContactModal] = useState(false);
  const [showPromoInput, setShowPromoInput] = useState(false);
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [currentStep, setCurrentStep] = useState(1);
  const [showDateTimeModal, setShowDateTimeModal] = useState(false);
  const phoneInputRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState(() => {
    // Восстанавливаем данные из localStorage при инициализации
    const savedData = localStorage.getItem('checkoutFormData');
    if (savedData) {
      try {
        return JSON.parse(savedData);
      } catch (e) {
        console.error('Ошибка при восстановлении данных формы:', e);
      }
    }
    return {
      name: '',
      phone: '',
      address: '',
      date: '',
      time: '',
      comments: ''
    };
  });
  
  const [checkoutStep, setCheckoutStep] = useState(() => {
    const savedStep = localStorage.getItem('checkoutStep');
    return savedStep ? parseInt(savedStep, 10) : 1;
  });
  const [showItemsList, setShowItemsList] = useState(false);
  const [showCostCard, setShowCostCard] = useState(false);

  // Сохранение данных формы в localStorage при каждом изменении
  useEffect(() => {
    localStorage.setItem('checkoutFormData', JSON.stringify(formData));
  }, [formData]);

  // Сохранение текущего шага в localStorage
  useEffect(() => {
    localStorage.setItem('checkoutStep', checkoutStep.toString());
  }, [checkoutStep]);

  // Трекинг начала оформления заказа
  useEffect(() => {
    if (cart.length > 0) {
      const totalPrice = cart.reduce((sum, item) => {
        if (item.product.id === 'auto-cable-wiring') return sum;
        return sum + calculateItemPrice(item);
      }, 0);
      
      const items = cart
        .filter(item => item.product.id !== 'auto-cable-wiring')
        .map(item => ({
          name: item.product.name,
          id: item.product.id,
          price: calculateItemPrice(item) / item.quantity,
          quantity: item.quantity
        }));
      
      trackBeginCheckout(totalPrice, items);
    }
  }, []);

  // Определение текущего шага для прогресс-бара
  useEffect(() => {
    if (formData.phone && formData.phone.replace(/[^0-9]/g, '').length >= 11) {
      if (formData.date && formData.time) {
        setCurrentStep(3);
      } else {
        setCurrentStep(2);
      }
    } else {
      setCurrentStep(1);
    }
  }, [formData.phone, formData.date, formData.time]);
  
  // Переход на следующий слайд
  const handleNextStep = () => {
    if (checkoutStep === 1) {
      // Проверяем обязательные поля для слайда 1
      const newErrors = { phone: '', address: '' };
      let hasErrors = false;
      
      if (!formData.name.trim()) {
        toast({
          title: "Ошибка",
          description: "Пожалуйста, укажите ваше имя",
          variant: "destructive"
        });
        // Подсвечиваем поле имени
        const nameInput = document.querySelector('input[type="text"][placeholder="Ваше имя"]') as HTMLInputElement;
        if (nameInput) {
          nameInput.focus();
          nameInput.classList.add('border-red-500', 'animate-shake');
          setTimeout(() => nameInput.classList.remove('animate-shake'), 500);
        }
        return;
      }
      if (!formData.phone || formData.phone.replace(/[^0-9]/g, '').length < 11) {
        newErrors.phone = 'Укажите корректный номер телефона';
        hasErrors = true;
        // Подсвечиваем поле телефона
        if (phoneInputRef.current) {
          const phoneInput = phoneInputRef.current.querySelector('input') as HTMLInputElement;
          if (phoneInput) {
            phoneInput.focus();
            phoneInput.classList.add('border-red-500', 'animate-shake');
            setTimeout(() => phoneInput.classList.remove('animate-shake'), 500);
          }
        }
      }
      
      setErrors(newErrors);
      if (hasErrors) {
        return;
      }
      setCheckoutStep(2);
    }
  };
  
  // Возврат на предыдущий слайд
  const handlePrevStep = () => {
    if (checkoutStep === 2) {
      setCheckoutStep(1);
    }
  };

  // Swipe to go back functionality
  useEffect(() => {
    let touchStartX = 0;
    let touchEndX = 0;

    const handleTouchStart = (e: TouchEvent) => {
      touchStartX = e.changedTouches[0].screenX;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      touchEndX = e.changedTouches[0].screenX;
      handleSwipe();
    };

    const handleSwipe = () => {
      // Swipe left to right (going back)
      if (touchEndX > touchStartX + 50) {
        navigate('/cart');
      }
    };

    document.addEventListener('touchstart', handleTouchStart);
    document.addEventListener('touchend', handleTouchEnd);

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [navigate]);

  const [errors, setErrors] = useState({
    phone: '',
    address: ''
  });

  // Get min and max dates for calendar
  const getMinDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  const getMaxDate = () => {
    const today = new Date();
    const maxDate = new Date(today);
    maxDate.setDate(maxDate.getDate() + 30); // 30 days ahead for now
    return maxDate.toISOString().split('T')[0];
  };

  // Функция для быстрого выбора времени "Сегодня (побыстрее)" - через 2 часа
  const handleFastestTime = () => {
    const now = new Date();
    const twoHoursLater = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    
    // Округляем до ближайшего часа
    const hours = twoHoursLater.getHours();
    const minutes = twoHoursLater.getMinutes();
    const roundedHours = minutes >= 30 ? hours + 1 : hours;
    
    // Проверяем что не позже 20:00
    const finalHours = Math.min(roundedHours, 20);
    const finalMinutes = finalHours === roundedHours && minutes >= 30 ? 0 : (minutes >= 30 ? 0 : 30);
    
    const timeString = `${finalHours.toString().padStart(2, '0')}:${finalMinutes.toString().padStart(2, '0')}`;
    
    setFormData({
      ...formData,
      date: getMinDate(),
      time: timeString
    });
    
    // Автоматически добавляем услугу "Экстренный вызов электрика" +1500 рублей
    const urgentFeeExists = cart.some(item => item.product.id === 'urgent-fee');
    if (!urgentFeeExists && addToCart) {
      const urgentProduct: Product = {
        id: 'urgent-fee',
        type: 'service',
        name: 'Экстренный вызов электрика',
        image: '',
        description: 'Дополнительная плата за срочное выполнение работ',
        category: 'switch',
        serviceCategory: 'popular',
        installType: 'rough',
        slots: 0,
        priceInstallOnly: 1500,
        priceWithWiring: 1500,
        discountApplied: false
      };
      addToCart(urgentProduct, 1, undefined, []);
    }
    
    setShowDateTimeModal(false);
  };

  // Генерация временных слотов для выбора (период 2 часа)
  const generateTimeSlots = (selectedDate: string) => {
    const slots: Array<{ time: string; label: string; disabled: boolean }> = [];
    const today = new Date().toISOString().split('T')[0];
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const isToday = selectedDate === today;

    // Генерируем слоты с периодом 2 часа
    for (let hour = 9; hour <= 18; hour += 2) {
      // Для сегодняшнего дня проверяем, не прошло ли уже это время
      if (isToday) {
        // Если слот начинается раньше или равен текущему часу, пропускаем
        // (например, сейчас 15:30, слот 15:00 уже прошёл)
        if (hour <= currentHour) {
          continue;
        }
      }

      const timeStr = `${hour.toString().padStart(2, '0')}:00`;
      const endHour = hour + 2;
      const endTimeStr = `${endHour.toString().padStart(2, '0')}:00`;

      slots.push({
        time: timeStr,
        label: `${timeStr} - ${endTimeStr}`,
        disabled: false
      });
    }

    return slots;
  };

  // Функция для расчета метража кабеля из корзины
  const calculateEstimatedCableMeters = () => {
    // Проверяем, есть ли кабель в корзине
    const cableWiringItem = cart.find(item => item.product.id === 'auto-cable-wiring');
    if (cableWiringItem) {
      return cableWiringItem.quantity;
    }
    
    // Если кабеля нет в корзине, рассчитываем на основе товаров
    let totalPoints = 0;
    cart.forEach(item => {
      if (item.product.id === 'auto-cable-wiring' || item.product.id === 'equipment-fee' || item.product.id === MASTER_VISIT_ID) return;
      // Подсчитываем точки для услуг с проводкой
      if (item.selectedOption === 'full-wiring') {
        if (item.product.category === 'switch') {
          totalPoints += item.quantity;
        } else if (item.product.category === 'outlet') {
          totalPoints += item.quantity * (item.product.slots || 1);
        }
      }
    });
    return Math.ceil(totalPoints * 7);
  };

  // Проверяем, есть ли услуги с проводкой
  const hasWiringOptions = cart.some(item => 
    item.selectedOption === 'full-wiring' && 
    item.product.id !== 'auto-cable-wiring' && 
    item.product.id !== 'equipment-fee'
  );

  // Получаем настраиваемую цену кабеля из localStorage
  const cablePricePerMeter = (() => {
    const saved = localStorage.getItem('admin_cable_price_per_meter');
    return saved ? parseFloat(saved) : 100;
  })();

  // Используем единую функцию расчета итоговой суммы
  const orderTotals = calculateOrderTotal(
    cart, 
    null, 
    discount,
    hasWiringOptions ? calculateEstimatedCableMeters : undefined,
    cablePricePerMeter
  );
  const { workTotal, cableMeters, cableCost, cableDiscountValue, equipmentFeeAmount, subtotal, finalTotal } = orderTotals;
  
  // Используем totalPrice для обратной совместимости с существующим кодом
  const totalPrice = workTotal;
  
  const totalDiscount = cart.reduce((sum, item) => {
    if (item.product.id === 'auto-cable-wiring') return sum;
    if (item.product.discountApplied) return sum;
    const discount = getDiscount(item.quantity);
    const basePrice = item.selectedOption === 'install-only' ? item.product.priceInstallOnly : item.product.priceWithWiring;
    const fullPrice = basePrice * item.quantity;
    return sum + (fullPrice * discount / 100);
  }, 0);
  
  const cableDiscount = cableMeters > 0 ? getCableDiscount(cableMeters) : 0;
  const baseCableCost = cableMeters * 100;
  const cableSavings = cableDiscountValue;
  
  const wiringItems = cart.filter(item => 
    item.selectedOption === 'full-wiring' && item.product.id !== 'auto-cable-wiring'
  );
  
  const totalFrames = calculateFrames(wiringItems);
  
  const materialsCost = Math.round(cableMeters * 130);

  const handleApplyPromoCode = async () => {
    if (!promoCodeInput.trim()) return;

    const result = await applyPromoCode(promoCodeInput.trim(), subtotal);

    if (result.success) {
      toast({
        title: 'Промокод применён',
        description: 'Скидка учтена в итоговой сумме',
      });
      setPromoCodeInput('');
      setShowPromoInput(false);
    } else {
      toast({
        title: 'Ошибка',
        description: result.error || 'Не удалось применить промокод',
        variant: 'destructive',
      });
    }
  };

  const validateForm = () => {
    const newErrors = { phone: '', address: '' };
    let hasErrors = false;
    
    if (!formData.phone || formData.phone.replace(/[^0-9]/g, '').length < 11) {
      newErrors.phone = 'Укажите номер телефона';
      hasErrors = true;
    }
    
    if (!formData.address || !formData.address.trim()) {
      newErrors.address = 'Укажите адрес';
      hasErrors = true;
      // Подсвечиваем поле адреса
      setTimeout(() => {
        const addressInput = document.querySelector('input[type="text"][placeholder*="Пример"]') as HTMLInputElement;
        if (addressInput) {
          addressInput.focus();
          addressInput.classList.add('border-red-500', 'animate-shake');
          setTimeout(() => addressInput.classList.remove('animate-shake'), 500);
        }
      }, 100);
    }
    
    setErrors(newErrors);
    
    if (hasErrors) {
      setTimeout(() => {
        phoneInputRef.current?.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'center' 
        });
      }, 100);
      return false;
    }
    
    // Трекинг ввода телефона
    if (formData.phone) {
      trackPhoneEntered('checkout_page');
    }
    
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    // Если дата/время не выбраны, автоматически устанавливаем ближайшее доступное время
    if (!formData.date || !formData.time) {
      handleFastestTime();
    }

    // Санитизация и валидация данных перед отправкой
    const sanitizedName = (formData.name || '').trim().slice(0, 100); // Ограничение длины
    const sanitizedPhone = formData.phone.replace(/[^0-9]/g, '').slice(0, 15); // Только цифры
    const sanitizedAddress = (formData.address || '').trim().slice(0, 200); // Ограничение длины
    const sanitizedComments = (formData.comments || '').trim().slice(0, 1000); // Ограничение длины

    // Дополнительная валидация
    if (!sanitizedName || sanitizedName.length < 2) {
      toast({
        title: 'Ошибка',
        description: 'Имя должно содержать минимум 2 символа',
        variant: 'destructive'
      });
      return;
    }

    if (sanitizedPhone.length < 11) {
      toast({
        title: 'Ошибка',
        description: 'Некорректный номер телефона',
        variant: 'destructive'
      });
      return;
    }

    // Проверка что выбранные дата и время не в прошлом
    if (formData.date && formData.time) {
      const selectedDateTime = new Date(`${formData.date}T${formData.time}:00`);
      const now = new Date();

      if (selectedDateTime < now) {
        toast({
          title: 'Ошибка',
          description: 'Невозможно записаться на прошедшее время. Выберите будущую дату и время.',
          variant: 'destructive'
        });
        return;
      }
    }

    try {
      const order = createOrder({
        customerName: sanitizedName,
        customerPhone: sanitizedPhone,
        phone: sanitizedPhone,
        address: sanitizedAddress,
        date: formData.date,
        time: formData.time,
        comments: sanitizedComments,
        status: 'pending',
        promoCode: appliedPromoCode?.code || undefined,
        promoDiscount: discount || 0,
      });

      // Прямая отправка на backend для email + YClients
      const API_BASE = import.meta.env.VITE_API_URL || '/api';
      try {
        // Формируем массив услуг с деталями
        const servicesArray = order.items.map(item => {
          const basePrice = item.basePrice || 0;
          const optionsPrice = item.selectedOptions?.reduce((sum, opt) => sum + opt.price, 0) || 0;
          const wiringPrice = item.installType === 'wiring' ? (item.wiringPrice || 0) : 0;
          const totalItemPrice = (basePrice + optionsPrice + wiringPrice) * item.quantity;

          let serviceLine = `${item.name} x ${item.quantity} шт. - ${totalItemPrice} ₽`;

          // Добавляем опции если есть
          if (item.selectedOptions && item.selectedOptions.length > 0) {
            serviceLine += ` (${item.selectedOptions.map(opt => opt.name).join(', ')})`;
          }

          return serviceLine;
        });

        const response = await fetch(`${API_BASE}/send-email`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: sanitizedName,
            phone: sanitizedPhone,
            email: formData.email || '',
            services: servicesArray,
            totalPrice: order.totalAmount,
            datetime: `${formData.date} ${formData.time}`,
            address: sanitizedAddress,
            comment: sanitizedComments
          })
        });

        if (response.ok) {
          const result = await response.json();
          console.log('✓ Email отправлен успешно на electro.me@yandex.ru:', result);
        } else {
          const errorText = await response.text();
          console.error('✗ Ошибка отправки email:', response.status, errorText);
          console.error('Проверьте настройки API endpoint /api/send-email на сервере');
        }
      } catch (error) {
        console.error('✗ Ошибка подключения к API для отправки email:', error);
        console.error('Убедитесь, что backend запущен и endpoint /api/send-email доступен');
        // Не блокируем оформление заказа из-за ошибки email
      }

      // Record promo code usage if applied
      if (appliedPromoCode && discount > 0) {
        try {
          await recordUsage(order.id, sanitizedPhone);
        } catch (error) {
          console.error('Error recording promo code usage:', error);
          // Continue anyway - order is already created
        }
      }

      // Трекинг завершения заказа
      const items = cart
        .filter(item => item.product.id !== 'auto-cable-wiring')
        .map(item => ({
          name: item.product.name,
          id: item.product.id,
          price: calculateItemPrice(item) / item.quantity,
          quantity: item.quantity
        }));
      
      trackPurchase(
        order.id,
        finalTotal,
        items,
        appliedPromoCode?.code
      );

      // Очищаем сохраненные данные формы после успешной отправки
      localStorage.removeItem('checkoutFormData');
      localStorage.removeItem('checkoutStep');

      navigate('/confirmation', { state: { newOrderId: order.id, promoDiscount: discount } });
    } catch (error) {
      console.error('Error creating order:', error);
      toast({
        title: 'Ошибка',
        description: 'Не удалось создать заявку. Попробуйте еще раз.',
        variant: 'destructive'
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pb-24">
      <PageHeader />
      
      {/* Виджет Yandex */}
      <div className="absolute right-4 z-50" style={{top: '3px'}}>
        <div
          className="w-[150px] h-[50px] cursor-pointer bg-white/95 backdrop-blur-sm rounded-lg shadow-lg p-1"
          onClick={() => window.open('https://baltset.ru/rating', '_blank')}
          title="Открыть страницу отзывов"
        >
          <iframe 
            src="https://yandex.ru/sprav/widget/rating-badge/159261695633?type=rating" 
            width="150" 
            height="50" 
            frameBorder="0"
            title="Рейтинг Yandex"
            className="border-0 pointer-events-none"
            style={{ pointerEvents: 'none' }}
          />
        </div>
      </div>

      <PageNavigation onContactClick={() => setShowContactModal(true)} />
      
      {/* Progress Bar - на всю ширину под PageNavigation */}
      <CheckoutProgressBar currentStep={currentStep} formData={formData} />

      <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-6 mt-6">
        <div className="py-4 space-y-4">
          {/* Динамический контейнер с формой */}
          <div className="space-y-4">
            {/* Слайд 1: Имя и телефон */}
            {checkoutStep === 1 && (
              <Card className="p-6 md:p-[25px] space-y-4">
                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      Имя <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary placeholder:text-gray-400"
                      placeholder="Ваше имя"
                    />
                  </div>
                  
                  <div ref={phoneInputRef}>
                    <label className="block text-sm font-semibold mb-2">
                      Телефон <span className="text-red-500">*</span>
                    </label>
                    <IMaskInput
                      mask="8 (000) 000-00-00"
                      value={formData.phone}
                      onAccept={(value: string) => setFormData({ ...formData, phone: value })}
                      placeholder="8 (___) ___-__-__"
                      inputMode="numeric"
                      className={`w-full p-3 border-2 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent transition-all ${
                        errors.phone ? 'border-red-500 animate-shake' : 'border-gray-300'
                      }`}
                    />
                    {errors.phone && (
                      <p className="text-red-500 text-xs mt-1">{errors.phone}</p>
                    )}
                  </div>
                  
                  {/* Карточка с комментариями под полем телефона на слайде 1 */}
                  <div className="mt-4">
                    <h3 className="font-bold text-lg mb-2">
                      РАССКАЖИТЕ О ЗАДАЧЕ
                    </h3>
                    <p className="text-xs text-gray-500 mb-3">
                      ЛЮБЫЕ ИНТЕРЕСУЮЩИЕ ВАС ВОПРОСЫ И КОММЕНТАРИИ ПО ВАШЕМУ ЗАКАЗУ (если есть), ТАКЖЕ здесь Вы можете СВОИМИ СЛОВАМИ описать работы, которые вам нужны.
                    </p>
                    <textarea
                      value={formData.comments}
                      onChange={(e) => setFormData({ ...formData, comments: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary min-h-[100px]"
                      placeholder="Опишите вашу задачу..."
                    />
                  </div>
                  
                  <Button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNextStep();
                    }}
                    className="w-full h-12 text-base font-semibold bg-[#EF4444] hover:bg-[#DC2626] text-white mt-4"
                  >
                    Далее
                  </Button>
                </Card>
            )}
            
            {/* Слайд 2: Адрес, дата и время */}
            {checkoutStep === 2 && (
              <>
                <Card className="p-6 md:p-[25px] space-y-4">
                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      Адрес <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className={`w-full px-4 py-3 border-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary placeholder:text-gray-400 ${
                        errors.address ? 'border-red-500 animate-shake' : 'border-gray-300'
                      }`}
                      placeholder="Калининград, ул. Пример, 1"
                    />
                    {errors.address && (
                      <p className="text-red-500 text-xs mt-1">{errors.address}</p>
                    )}
                  </div>

                  {/* Выбор даты и времени */}
                  <div className="space-y-4">
                    <label className="block text-sm font-semibold mb-2">
                      Дата и время
                    </label>
                    
                    {/* Кнопки быстрого выбора */}
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={handleFastestTime}
                        className="p-4 border-2 border-gray-300 rounded-xl bg-white hover:bg-gray-50 transition-colors text-left relative"
                      >
                        <div className="absolute right-2" style={{top: '-9px'}}>
                          <span className="px-2 py-0.5 bg-white border border-gray-400 text-gray-700 text-xs font-semibold rounded-full">
                            Срочно
                          </span>
                        </div>
                        <div className="font-semibold text-gray-900 mb-1 mt-2">Сейчас!</div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Icon name="Clock" size={16} />
                          <span>Через 2 часа</span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1 whitespace-nowrap">
                          +1500 за срочность
                        </div>
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => setShowDateTimeModal(true)}
                        className="p-4 border-2 border-gray-300 rounded-xl bg-white hover:bg-gray-50 transition-colors text-left"
                      >
                        <div className="font-semibold text-gray-900 mb-1">Ко времени</div>
                        <div className="text-sm text-gray-600">
                          {formData.date && formData.time 
                            ? `${formData.date} в ${formData.time}`
                            : 'Выбрать время >'}
                        </div>
                      </button>
                    </div>
                    
                    {/* Отображение выбранной даты и времени */}
                    {formData.date && formData.time && (
                      <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="text-sm text-gray-700">
                          <span className="font-semibold">Выбрано:</span> {formData.date} в {formData.time}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Модальное окно выбора даты и времени */}
                  {showDateTimeModal && (
                    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-4" onClick={() => setShowDateTimeModal(false)}>
                      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto mb-16 sm:mb-0" onClick={(e) => e.stopPropagation()}>
                        <div className="p-6 pb-8 space-y-4">
                          <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-bold text-gray-900">Выберите дату и время</h3>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setShowDateTimeModal(false)}
                              className="h-8 w-8 p-0"
                            >
                              <Icon name="X" size={18} />
                            </Button>
                          </div>

                          {/* Выбор даты */}
                          <div>
                            <label className="block text-sm font-semibold mb-2">Дата</label>
                            <div className="grid grid-cols-2 gap-2 mb-4">
                              <button
                                type="button"
                                onClick={() => {
                                  const today = getMinDate();
                                  setFormData({ ...formData, date: today });
                                }}
                                className={`p-3 rounded-lg border-2 text-sm font-medium transition-colors ${
                                  formData.date === getMinDate()
                                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                                    : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                                }`}
                              >
                                Сегодня
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const tomorrow = new Date();
                                  tomorrow.setDate(tomorrow.getDate() + 1);
                                  setFormData({ ...formData, date: tomorrow.toISOString().split('T')[0] });
                                }}
                                className={`p-3 rounded-lg border-2 text-sm font-medium transition-colors ${
                                  formData.date === (() => {
                                    const t = new Date();
                                    t.setDate(t.getDate() + 1);
                                    return t.toISOString().split('T')[0];
                                  })()
                                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                                    : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                                }`}
                              >
                                Завтра
                              </button>
                            </div>
                            <input
                              type="date"
                              value={formData.date}
                              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                              onClick={(e) => {
                                // Открываем календарь при клике на поле
                                (e.target as HTMLInputElement).showPicker?.();
                              }}
                              min={getMinDate()}
                              max={getMaxDate()}
                              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
                            />
                          </div>

                          {/* Выбор времени */}
                          {formData.date && (
                            <div>
                              <label className="block text-sm font-semibold mb-2">Время</label>
                              <div className="grid grid-cols-3 gap-2 max-h-[300px] overflow-y-auto">
                                {generateTimeSlots(formData.date).map((slot) => (
                                  <button
                                    key={slot.time}
                                    type="button"
                                    onClick={() => {
                                      setFormData({ ...formData, time: slot.time });
                                      setShowDateTimeModal(false);
                                    }}
                                    className={`p-3 rounded-lg border-2 text-sm font-medium transition-colors ${
                                      formData.time === slot.time
                                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                                        : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                                    }`}
                                  >
                                    {slot.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Кнопка подтверждения */}
                          {formData.date && formData.time && (
                            <Button
                              onClick={() => setShowDateTimeModal(false)}
                              className="w-full h-12 text-base font-semibold bg-green-500 hover:bg-green-600 text-white"
                            >
                              {formData.date === getMinDate() ? 'Сегодня' : formData.date} в {formData.time}
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={(e) => {
                        e.preventDefault();
                        handlePrevStep();
                      }}
                      className="flex-1"
                    >
                      Назад
                    </Button>
                    <Button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        handleSubmit();
                      }}
                      className="flex-1 h-12 text-base font-semibold bg-[#EF4444] hover:bg-[#DC2626] text-white"
                    >
                      Отправить заявку
                    </Button>
                  </div>
                </Card>
                
                {/* Карточка с деталями расчёта под контейнером на слайде 2 */}
                <Card className="p-6 bg-white border-2 border-blue-200">
            <button
              onClick={() => setShowCostCard(!showCostCard)}
              className="w-full flex items-center justify-between mb-4"
            >
              <span className="text-sm text-gray-600">Детали расчёта</span>
              <Icon name={showCostCard ? 'ChevronUp' : 'ChevronDown'} size={20} className="ml-2 flex-shrink-0" />
            </button>

            {showCostCard && (
            <div className="space-y-2">
              {/* Работы без учёта кабеля - показываем только если есть кабель */}
              {cableMeters > 0 && (
                <div className="flex justify-between text-sm mb-3">
                  <span className="text-gray-600">Работы без учёта кабеля:</span>
                  <span className="font-semibold">{workTotal.toLocaleString('ru-RU')} ₽</span>
                </div>
              )}

              {/* Информация о кабеле */}
              {cableMeters > 0 && (
                <div className="mb-3 p-3 rounded-lg bg-gradient-to-br from-gray-50 to-gray-100 border-2 border-blue-200">
                  <div className="font-semibold text-xs text-gray-800 mb-2">
                    Автоматически добавлен монтаж кабеля
                  </div>
                  <div className="text-xs text-gray-600 space-y-1">
                    <div className="flex justify-between items-center">
                      <span>Ориентировочный расход:</span>
                      <span className="font-semibold">~{cableMeters} метров</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Стоимость монтажа:</span>
                      <span className="font-semibold">{cableCost.toLocaleString('ru-RU')} ₽</span>
                    </div>
                  </div>
                </div>
              )}

              {totalFrames > 0 && (
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Необходимо рамок:</span>
                  <span className="font-semibold">{totalFrames} шт</span>
                </div>
              )}

              {/* Детальная разбивка суммы */}
              <div className="border-t border-blue-200 pt-3 mt-3 space-y-2">
                <button
                  onClick={() => setShowItemsList(!showItemsList)}
                  className={`w-full flex items-center justify-between text-xs font-semibold mb-2 transition-all rounded-lg px-3 py-2 ${
                    showItemsList
                      ? 'bg-transparent text-gray-700 hover:bg-gray-50'
                      : 'bg-[#EF4444] text-white hover:bg-[#DC2626]'
                  }`}
                >
                  <span>Состав заявки:</span>
                  <Icon name={showItemsList ? 'ChevronUp' : 'ChevronDown'} size={16} />
                </button>
                
                {showItemsList && (
                  <div className="mb-3 p-3 rounded-lg bg-white border border-gray-200 space-y-2">
                    {cart
                      .filter(item => item.product.id !== 'auto-cable-wiring' && item.product.id !== 'equipment-fee')
                      .map((item, index) => {
                        const itemPrice = calculateItemPrice(item);
                        return (
                          <div key={`${item.product.id}-${index}`} className="flex justify-between text-sm border-b border-gray-100 pb-2 last:border-0">
                            <div className="flex-1">
                              <div className="font-medium text-gray-900">{item.product.name}</div>
                              {item.product.description && (
                                <div className="text-xs text-gray-500 mt-1">{item.product.description}</div>
                              )}
                              <div className="text-xs text-gray-600 mt-1">
                                {item.quantity} шт × {item.selectedOption === 'install-only' ? item.product.priceInstallOnly : item.product.priceWithWiring} ₽
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-semibold">{itemPrice.toLocaleString('ru-RU')} ₽</div>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
                
                {/* Надбавка за вредную работу */}
                {equipmentFeeAmount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">+ Надбавка за вредную работу:</span>
                    <span className="font-semibold text-blue-600">
                      +{equipmentFeeAmount.toLocaleString('ru-RU')} ₽
                    </span>
                  </div>
                )}
                
                {/* Кабель */}
                {cableCost > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">+ Монтаж кабеля (~{cableMeters} м):</span>
                    <span className="font-semibold text-blue-600">
                      +{cableCost.toLocaleString('ru-RU')} ₽
                    </span>
                  </div>
                )}
                
                {/* Скидка по кабелю */}
                {cableDiscountValue > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>
                      − Скидка за объём кабеля ({getCableDiscount(cableMeters)}%):
                      {getCableDiscount(cableMeters) === 20 && ' при заказе более 200 м'}
                      {getCableDiscount(cableMeters) === 10 && ' при заказе более 100 м'}
                      {getCableDiscount(cableMeters) === 5 && ' при заказе более 50 м'}
                    </span>
                    <span className="font-semibold">
                      −{cableDiscountValue.toLocaleString('ru-RU')} ₽
                    </span>
                  </div>
                )}
                
                {/* Работа и монтаж кабеля - показываем только если есть кабель */}
                {cableMeters > 0 && (
                  <div className="flex justify-between text-sm font-semibold pt-2 border-t border-gray-200">
                    <span>Работа и монтаж кабеля:</span>
                    <span>{subtotal.toLocaleString('ru-RU')} ₽</span>
                  </div>
                )}
              </div>

              {/* Promo Code Section */}
              <div className="border-t border-blue-200 pt-3 mt-3">
                {appliedPromoCode ? (
                  <div className="bg-green-50 border-2 border-green-200 rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Icon name="Tag" size={16} className="text-green-600" />
                        <span className="font-bold text-green-800 text-sm">{appliedPromoCode.code}</span>
                        <span className="text-xs text-green-600">
                          ({appliedPromoCode.type === 'percentage'
                            ? `-${appliedPromoCode.value}%`
                            : `-${appliedPromoCode.value.toLocaleString('ru-RU')} ₽`})
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          removePromoCode();
                          toast({ title: 'Промокод удалён' });
                        }}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50 h-6 px-2"
                      >
                        <Icon name="X" size={12} />
                      </Button>
                    </div>
                    {discount > 0 && (
                      <div className="flex justify-between mt-2 text-sm">
                        <span className="text-green-600">Скидка по промокоду:</span>
                        <span className="text-green-600 font-bold">-{discount.toLocaleString('ru-RU')} ₽</span>
                      </div>
                    )}
                  </div>
                ) : showPromoInput ? (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <Input
                        value={promoCodeInput}
                        onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                        onKeyDown={(e) => e.key === 'Enter' && handleApplyPromoCode()}
                        placeholder="Введите промокод"
                        className="uppercase font-mono text-sm"
                        disabled={isValidating}
                      />
                      <Button
                        onClick={handleApplyPromoCode}
                        disabled={!promoCodeInput.trim() || isValidating}
                        size="sm"
                        className="bg-green-600 hover:bg-green-700 text-white"
                      >
                        {isValidating ? (
                          <Icon name="RefreshCw" size={14} className="animate-spin" />
                        ) : (
                          <Icon name="Check" size={14} />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setShowPromoInput(false);
                          setPromoCodeInput('');
                        }}
                      >
                        <Icon name="X" size={14} />
                      </Button>
                    </div>
                    {promoError && (
                      <p className="text-xs text-red-600 flex items-center gap-1">
                        <Icon name="AlertCircle" size={12} />
                        {promoError}
                      </p>
                    )}
                  </div>
                ) : (
                  <button
                    onClick={() => setShowPromoInput(true)}
                    className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 transition-colors"
                  >
                    <Icon name="Tag" size={14} />
                    У меня есть промокод
                  </button>
                )}
                
                {/* ИТОГО */}
                <div className="flex items-center justify-between pt-3 mt-3 border-t border-gray-300">
                  <span className="font-bold text-lg">ИТОГО</span>
                  <span className="font-bold text-lg text-[#EF4444]">
                    {finalTotal.toLocaleString('ru-RU')} ₽
                  </span>
                </div>
              </div>

            </div>
            )}
          </Card>
              </>
            )}
          </div>
        </div>
      </div>

      <ContactModal open={showContactModal} onClose={() => setShowContactModal(false)} />

      <BottomNavigation />

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-10px); }
          75% { transform: translateX(10px); }
        }
        .animate-shake {
          animation: shake 0.3s ease-in-out;
        }
      `}</style>
    </div>
  );
}