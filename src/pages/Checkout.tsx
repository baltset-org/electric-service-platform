import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Icon from '@/components/ui/icon';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { calculateItemPrice, getDiscount, calculateFrames } from '@/types/electrical';
import NewProgressBar from '@/components/NewProgressBar';
import ContactModal from '@/components/ContactModal';
import PageHeader from '@/components/PageHeader';
import PageNavigation from '@/components/PageNavigation';
import CheckoutContactForm from '@/components/checkout/CheckoutContactForm';
import CheckoutDateTimeForm from '@/components/checkout/CheckoutDateTimeForm';
import CheckoutCommentsForm from '@/components/checkout/CheckoutCommentsForm';
import CheckoutInfoCards from '@/components/checkout/CheckoutInfoCards';

export default function Checkout() {
  const navigate = useNavigate();
  const { cart, createOrder } = useCart();
  const { isAuthenticated, autoRegisterFromOrder } = useAuth();
  const [showContactModal, setShowContactModal] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(1); // 1 или 2

  const [formData, setFormData] = useState({
    customerName: '',
    phone: '',
    email: '',
    address: '',
    date: '',
    time: '',
    comments: '',
    projectFiles: [] as File[]
  });

  const [errors, setErrors] = useState({
    customerName: '',
    phone: '',
    address: '',
    date: '',
    time: ''
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Swipe to go back functionality (swipe left = back)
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
      // Swipe left (touchEndX < touchStartX) = go back
      if (touchEndX < touchStartX - 50) {
        if (currentSlide === 2) {
          setCurrentSlide(1);
        } else {
          navigate('/cart');
        }
      }
    };

    document.addEventListener('touchstart', handleTouchStart);
    document.addEventListener('touchend', handleTouchEnd);

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [navigate, currentSlide]);

  const validateSlide1 = () => {
    const newErrors = {
      customerName: '',
      phone: '',
      address: '',
      date: '',
      time: ''
    };

    if (!formData.customerName) {
      newErrors.customerName = 'Укажите ваше имя';
    }

    if (!formData.phone) {
      newErrors.phone = 'Укажите номер телефона';
    } else if (!/^\+?[0-9]{10,15}$/.test(formData.phone.replace(/\s/g, ''))) {
      newErrors.phone = 'Некорректный формат телефона';
    }

    setErrors(newErrors);
    return !newErrors.customerName && !newErrors.phone;
  };

  const validateSlide2 = () => {
    const newErrors = {
      customerName: '',
      phone: '',
      address: '',
      date: '',
      time: ''
    };

    if (!formData.address) {
      newErrors.address = 'Укажите адрес';
    }

    if (!formData.date) {
      newErrors.date = 'Выберите дату';
    }

    if (!formData.time) {
      newErrors.time = 'Выберите время';
    }

    setErrors(newErrors);
    return !newErrors.address && !newErrors.date && !newErrors.time;
  };

  const validateForm = () => {
    return validateSlide1() && validateSlide2();
  };

  const handleNextSlide = () => {
    if (validateSlide1()) {
      setCurrentSlide(2);
    }
  };

  const fireConfetti = () => {
    const duration = 3000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 99999 };

    const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

    const interval = window.setInterval(() => {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
      });
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
      });
    }, 250);
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }
    
    setIsSubmitting(true);

    // Автоматическая регистрация пользователя по номеру телефона (если не авторизован)
    if (!isAuthenticated) {
      try {
        await autoRegisterFromOrder(formData.phone, formData.customerName);
        console.log('✅ Пользователь автоматически зарегистрирован');
      } catch (error) {
        console.error('Ошибка автоматической регистрации:', error);
        // Продолжаем даже если регистрация не удалась
      }
    }

    const order = createOrder({
      ...formData,
      customerPhone: formData.phone,
      status: 'pending'
    });

    try {
      const emailHtml = `
        <h2>Новая заявка #${order.id.slice(0, 8)}</h2>
        <p><strong>Клиент:</strong> ${formData.customerName}</p>
        <p><strong>Телефон:</strong> ${formData.phone}</p>
        ${formData.email ? `<p><strong>Email:</strong> ${formData.email}</p>` : ''}
        <p><strong>Адрес:</strong> ${formData.address}</p>
        <p><strong>Дата:</strong> ${formData.date}</p>
        <p><strong>Время:</strong> ${formData.time}</p>
        ${formData.comments ? `<p><strong>Комментарии:</strong> ${formData.comments}</p>` : ''}
        <p><strong>Сумма:</strong> ${finalTotal.toLocaleString('ru-RU')} ₽</p>
        <hr>
        <h3>Состав заказа:</h3>
        <ul>
          ${cart.map(item => `<li>${item.product.name} x ${item.quantity} - ${calculateItemPrice(item).toLocaleString('ru-RU')} ₽</li>`).join('')}
        </ul>
      `;
      
      const API_BASE = import.meta.env.VITE_API_URL || '/api';
      await fetch(`${API_BASE}/send-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: 'electro.me@yandex.ru',
          subject: `NEW Заявка: ${formData.address}`,
          html: emailHtml
        })
      });
    } catch (error) {
      console.error('Ошибка отправки email:', error);
    }

    fireConfetti();
    
    setTimeout(() => {
      navigate('/orders', { state: { newOrderId: order.id } });
    }, 1500);
  };

  const totalPrice = cart.reduce((sum, item) => sum + calculateItemPrice(item), 0);
  const totalDiscount = cart.reduce((sum, item) => {
    const discount = getDiscount(item.quantity);
    const basePrice = item.selectedOption === 'install-only' ? item.product.priceInstallOnly : item.product.priceWithWiring;
    const fullPrice = basePrice * item.quantity;
    return sum + (fullPrice * discount / 100);
  }, 0);

  const wiringItems = cart.filter(item => item.selectedOption === 'full-wiring');
  const totalFrames = calculateFrames(wiringItems);
  const cableMeters = totalFrames * 8;
  
  const cableCost = cableMeters * 100;
  const finalTotal = totalPrice + cableCost;

  const steps = [
    { id: 1, label: 'Выберите услугу', icon: 'List' },
    { id: 2, label: 'План работ', icon: 'ClipboardList', onClick: () => navigate('/cart') },
    { id: 3, label: 'Оформление', icon: 'CheckCircle2' }
  ];

  if (cart.length === 0 && !isSubmitting) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        <PageHeader />
        
        <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-3">
          <PageNavigation onContactClick={() => setShowContactModal(true)} />

          <div className="p-6">
            <Card className="p-12 text-center bg-white">
              <Icon name="ShoppingCart" size={64} className="text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Корзина пуста</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Добавьте услуги для оформления заявки
              </p>
              <Button
                onClick={() => navigate('/products')}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
              >
                Выбрать услуги
              </Button>
            </Card>
          </div>
        </div>

        <ContactModal open={showContactModal} onClose={() => setShowContactModal(false)} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pb-32">
      <PageHeader />

      <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-3">
        <PageNavigation onContactClick={() => setShowContactModal(true)} />
        
        <div className="bg-white shadow-lg p-6 space-y-4">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => currentSlide === 1 ? navigate('/cart') : setCurrentSlide(1)}
            >
              <Icon name="ArrowLeft" size={24} />
            </Button>
            <h1 className="text-2xl font-bold text-gray-800 flex-1">Запись к мастеру</h1>
            <div className="text-sm text-gray-500">
              {currentSlide} / 2
            </div>
          </div>

          <NewProgressBar 
            steps={steps}
            currentStep={3}
            hasItems={true}
            cartConfirmed={true}
          />
        </div>

        {/* Слайд 1: Имя, телефон, стоимость */}
        {currentSlide === 1 && (
          <div className="p-6 space-y-6 animate-fadeIn">
            <Card className="p-6 bg-white shadow-md">
              <h2 className="text-xl font-bold mb-4">Контактные данные</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Имя *</label>
                  <input
                    type="text"
                    value={formData.customerName}
                    onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                    placeholder="Ваше имя"
                    className={`w-full p-3 border-2 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent transition-all ${
                      errors.customerName ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.customerName && (
                    <p className="text-red-500 text-sm mt-1">{errors.customerName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Телефон *</label>
                  <CheckoutContactForm
                    formData={formData}
                    errors={errors}
                    onFormDataChange={(data) => setFormData({ ...formData, ...data })}
                    showOnlyPhone={true}
                  />
                </div>
              </div>
            </Card>

            {/* Контейнер стоимости */}
            <CheckoutInfoCards
              finalTotal={finalTotal}
              totalDiscount={totalDiscount}
              cableMeters={cableMeters}
              cableCost={cableCost}
            />

            <Button
              size="lg"
              onClick={handleNextSlide}
              className="w-full h-14 text-base font-semibold shadow-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
            >
              Далее
              <Icon name="ArrowRight" size={20} className="ml-2" />
            </Button>
          </div>
        )}

        {/* Слайд 2: Адрес, дата, описание задачи */}
        {currentSlide === 2 && (
          <div className="p-6 space-y-6 animate-fadeIn">
            <CheckoutDateTimeForm
              formData={formData}
              errors={errors}
              onFormDataChange={(data) => setFormData({ ...formData, ...data })}
            />

            <CheckoutCommentsForm
              formData={formData}
              onFormDataChange={(data) => setFormData({ ...formData, ...data })}
            />

            <Button
              size="lg"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="w-full h-14 text-base font-semibold shadow-lg bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Icon name="Loader2" size={20} className="mr-2 animate-spin" />
                  Отправка...
                </>
              ) : (
                <>
                  <Icon name="CheckCircle" size={20} className="mr-2" />
                  ОФОРМИТЬ
                </>
              )}
            </Button>
          </div>
        )}
      </div>

      {isSubmitting && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <Card className="p-8 text-center bg-white max-w-sm mx-4">
            <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
              <Icon name="Loader2" size={32} className="text-white animate-spin" />
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Отправка заявки...</h3>
            <p className="text-sm text-gray-600">Пожалуйста, подождите</p>
          </Card>
        </div>
      )}

      <ContactModal open={showContactModal} onClose={() => setShowContactModal(false)} />

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateX(20px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
