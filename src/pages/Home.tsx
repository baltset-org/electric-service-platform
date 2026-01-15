import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Icon from '@/components/ui/icon';
import { useNavigate } from 'react-router-dom';
import BottomNavigation from '@/components/BottomNavigation';
import { useCart } from '@/contexts/CartContext';
import OrderReceipt from '@/components/OrderReceipt';
import CheckoutModal from '@/components/CheckoutModal';
import { calculateItemPrice, Order } from '@/types/electrical';
import { Notification } from '@/types/notification';
import { useAuth } from '@/contexts/AuthContext';
import { imageService } from '@/services/imageService';



// Mock order type for unauthenticated users
interface MockOrder {
  id: string;
  customerName: string;
  service: string;
  timestamp: number;
  status: 'pending' | 'confirmed' | 'in-progress' | 'completed';
}

const Home = () => {
  const navigate = useNavigate();
  const { cart, updateQuantity, removeFromCart, orders } = useCart();
  const { user, isAuthenticated } = useAuth();
  
  const [showReviews, setShowReviews] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [phoneNumber] = useState('+7 (4012) 52-07-25');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [mockOrders, setMockOrders] = useState<MockOrder[]>([]);
  const [backgroundImageUrl, setBackgroundImageUrl] = useState('');
  
  const hasTasksInCart = cart.length > 0;
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = cart.reduce((sum, item) => sum + calculateItemPrice(item), 0);

  useEffect(() => {
    loadNotifications();
    
    // Загружаем фоновое изображение из imageService (то же что в PageHeader)
    const loadBackgroundImage = async () => {
      try {
        const savedUrl = await imageService.loadImage();
        if (savedUrl) {
          setBackgroundImageUrl(savedUrl);
        }
      } catch (error) {
        console.log('Error loading background image, using default');
      }
    };
    loadBackgroundImage();
    
    // For unauthenticated users: generate mock orders
    if (!isAuthenticated) {
      generateMockOrders();
      // Update mock orders periodically (simulate new orders)
      // Average 12 orders/day, mostly 10:00-13:00, rest ~80 minutes apart
      const interval = setInterval(() => {
        generateMockOrders();
      }, 4800000); // Check every 80 minutes for realistic order simulation
      
      return () => clearInterval(interval);
    }
  }, [isAuthenticated]);

  const loadNotifications = () => {
    const storedNotifications = localStorage.getItem('notifications');
    if (storedNotifications) {
      setNotifications(JSON.parse(storedNotifications));
    }
  };

  // Проверяет, попадает ли время в рабочие часы (10:00-20:00) по времени Калининграда (UTC+2)
  const isWorkingHours = (timestamp: number) => {
    const date = new Date(timestamp);
    // Калининградское время UTC+2
    const kaliningradOffset = 2 * 60; // минуты
    const localOffset = date.getTimezoneOffset(); // минуты от UTC (отрицательное для восточных часовых поясов)
    const offsetDiff = kaliningradOffset + localOffset;
    
    // Корректируем время на калининградский часовой пояс
    const kaliningradTime = new Date(timestamp + offsetDiff * 60000);
    const hours = kaliningradTime.getHours();
    return hours >= 10 && hours < 20;
  };

  // Генерирует случайное время в рабочих часах (10:00-20:00) по Калининградскому времени
  const generateWorkingHoursTimestamp = (baseTime: number, maxOffsetMs: number) => {
    let timestamp = baseTime - Math.random() * maxOffsetMs;
    
    // Калининградское время UTC+2
    const kaliningradOffset = 2 * 60; // минуты
    const date = new Date(timestamp);
    const localOffset = date.getTimezoneOffset();
    const offsetDiff = kaliningradOffset + localOffset;
    
    // Корректируем на калининградский часовой пояс
    const kaliningradTime = new Date(timestamp + offsetDiff * 60000);
    let hours = kaliningradTime.getHours();
    
    // Если попали в нерабочее время, сдвигаем на ближайший рабочий час
    if (hours < 10) {
      // Если раньше 10:00, переносим на предыдущий день, на время между 10:00-20:00
      kaliningradTime.setDate(kaliningradTime.getDate() - 1);
      kaliningradTime.setHours(10 + Math.floor(Math.random() * 10), Math.floor(Math.random() * 60), 0, 0);
    } else if (hours >= 20) {
      // Если после 20:00, переносим на время между 10:00-20:00 того же дня
      kaliningradTime.setHours(10 + Math.floor(Math.random() * 10), Math.floor(Math.random() * 60), 0, 0);
    }
    
    // Возвращаем timestamp с учетом обратной конвертации из калининградского времени
    return kaliningradTime.getTime() - offsetDiff * 60000;
  };

  // Генерирует реалистичный статус заявки на основе времени создания
  const generateOrderStatus = (timestamp: number): MockOrder['status'] => {
    const ageInMinutes = Math.floor((Date.now() - timestamp) / 60000);
    
    // Свежие заявки (< 15 мин) - обычно в ожидании или подтверждены
    if (ageInMinutes < 15) {
      return Math.random() < 0.6 ? 'pending' : 'confirmed';
    }
    // Недавние (15-60 мин) - чаще в работе
    else if (ageInMinutes < 60) {
      const rand = Math.random();
      if (rand < 0.1) return 'pending';
      if (rand < 0.3) return 'confirmed';
      return 'in-progress';
    }
    // Старые (1-6 часов) - в основном в работе или выполнены
    else if (ageInMinutes < 360) {
      const rand = Math.random();
      if (rand < 0.7) return 'in-progress';
      return 'completed';
    }
    // Очень старые (> 6 часов) - в основном выполнены
    else {
      return Math.random() < 0.9 ? 'completed' : 'in-progress';
    }
  };

  // Конвертация реального заказа в формат MockOrder
  const convertOrderToMockOrder = (order: Order): MockOrder => {
    // Определяем имя клиента
    const customerName = order.customerName || 'Клиент';
    
    // Определяем услугу - берём первую позицию или общее описание
    let service = 'Электромонтажные работы';
    if (order.items && order.items.length > 0) {
      service = order.items[0].name || service;
    }
    
    // Используем createdAt заказа как timestamp
    const timestamp = order.createdAt || Date.now();
    
    // Маппим статус Order на статус MockOrder
    const statusMapping: Record<string, MockOrder['status']> = {
      'pending': 'pending',
      'confirmed': 'confirmed',
      'on-the-way': 'in-progress',
      'arrived': 'in-progress',
      'in-progress': 'in-progress',
      'completed': 'completed'
    };
    
    const mockStatus = statusMapping[order.status] || 'pending';
    
    return {
      id: order.id,
      customerName: customerName,
      service: service,
      timestamp: timestamp,
      status: mockStatus
    };
  };

  // Объединение реальных и мок-заказов
  const getMergedOrders = (realOrders: Order[], mockOrders: MockOrder[]): MockOrder[] => {
    // Конвертируем реальные заказы в формат MockOrder
    const convertedRealOrders = realOrders.map(convertOrderToMockOrder);
    
    // Объединяем массивы: реальные заказы ПЕРВЫМИ (приоритет)
    const merged = [...convertedRealOrders, ...mockOrders];
    
    // Сортируем по timestamp (новые первыми)
    merged.sort((a, b) => b.timestamp - a.timestamp);
    
    return merged;
  };

  // Generate mock orders for unauthenticated users - simulate active service
  const generateMockOrders = () => {
    const now = Date.now();
    const oneDayMs = 24 * 60 * 60 * 1000;
    
    const services = [
      'Установка розеток',
      'Замена проводки',
      'Монтаж светильников',
      'Ремонт выключателей',
      'Установка счетчика',
      'Прокладка кабеля',
      'Подключение бытовой техники',
      'Ремонт электрощита',
      'Монтаж люстры',
      'Подключение электроплиты',
      'Установка УЗО',
      'Ремонт проводки'
    ];
    
    const names = [
      'Александр П.',
      'Мария К.',
      'Дмитрий С.',
      'Елена В.',
      'Сергей Н.',
      'Ольга М.',
      'Иван Б.',
      'Наталья Л.',
      'Андрей Ж.',
      'Татьяна Ф.',
      'Виктор Р.',
      'Анна Г.',
      'Максим З.',
      'Светлана Д.',
      'Роман К.'
    ];
    
    // Get or create mock orders from localStorage
    const storedMocks = localStorage.getItem('mockOrders');
    const storedDate = localStorage.getItem('mockOrdersDate');
    let existingOrders: MockOrder[] = [];
    
    // Check if we need to regenerate (new day or first visit)
    const needsRegeneration = !storedDate || (now - parseInt(storedDate)) > oneDayMs;
    
    if (needsRegeneration) {
      // Generate initial 24-hour history with 8-15 orders (ТОЛЬКО в рабочее время)
      const totalOrders = Math.floor(Math.random() * 8) + 8; // 8-15 orders
      
      for (let i = 0; i < totalOrders; i++) {
        // Генерируем timestamp только в рабочие часы (10:00-20:00)
        const timestamp = generateWorkingHoursTimestamp(now, oneDayMs);
        
        const order: MockOrder = {
          id: `mock-${timestamp}-${Math.random()}`,
          customerName: names[Math.floor(Math.random() * names.length)],
          service: services[Math.floor(Math.random() * services.length)],
          timestamp,
          status: generateOrderStatus(timestamp)
        };
        
        existingOrders.push(order);
      }
      
      localStorage.setItem('mockOrdersDate', now.toString());
    } else {
      // Load existing orders
      existingOrders = storedMocks ? JSON.parse(storedMocks) : [];
      
      // Remove orders older than 24 hours
      existingOrders = existingOrders.filter(order => now - order.timestamp < oneDayMs);
      
      // Добавляем новую заявку ТОЛЬКО в рабочее время
      // Реалистичная имитация: 12 заявок/день, в основном 10:00-13:00
      const currentHour = new Date(now).getHours();
      const isPeakHours = currentHour >= 10 && currentHour < 13;
      
      // Вероятность новой заявки: выше в пиковые часы, ниже в остальное время
      const probabilityPeak = 0.15; // 15% шанс в пиковые часы при каждой проверке
      const probabilityNormal = 0.02; // 2% шанс в обычное рабочее время
      const probability = isPeakHours ? probabilityPeak : probabilityNormal;
      
      if ((Math.random() < probability || existingOrders.length < 3) && isWorkingHours(now)) {
        const newOrder: MockOrder = {
          id: `mock-${now}-${Math.random()}`,
          customerName: names[Math.floor(Math.random() * names.length)],
          service: services[Math.floor(Math.random() * services.length)],
          timestamp: now,
          status: generateOrderStatus(now)
        };
        
        existingOrders.push(newOrder);
      }
    }
    
    // Sort by timestamp (newest first) and keep top 8
    existingOrders.sort((a, b) => b.timestamp - a.timestamp);
    existingOrders = existingOrders.slice(0, 8);
    
    localStorage.setItem('mockOrders', JSON.stringify(existingOrders));
    setMockOrders(existingOrders);
  };

  // Вычисляем объединённый список заказов (реальные + мок)
  const displayOrders = useMemo(() => {
    return getMergedOrders(orders, mockOrders);
  }, [orders, mockOrders]);

  const formatTimeAgo = (timestamp: number) => {
    const minutes = Math.floor((Date.now() - timestamp) / 60000);
    if (minutes < 1) return 'только что';
    if (minutes < 60) return `${minutes} мин назад`;
    const hours = Math.floor(minutes / 60);
    if (hours === 1) return '1 час назад';
    if (hours < 3) return `${hours} часа назад`;
    if (hours < 5) return `${hours} часа назад`;
    if (hours < 24) return `${hours} часов назад`;
    return 'вчера';
  };

  const markAsRead = (id: string) => {
    const updated = notifications.map(n => 
      n.id === id ? { ...n, read: true } : n
    );
    setNotifications(updated);
    localStorage.setItem('notifications', JSON.stringify(updated));
  };

  const handleNotificationClick = (notification: Notification) => {
    markAsRead(notification.id);
    if (notification.orderId) {
      navigate('/orders');
    }
  };

  const getIcon = (type: Notification['type']) => {
    switch (type) {
      case 'order_created':
        return 'ShoppingBag';
      case 'order_status_changed':
        return 'CheckCircle';
      case 'order_assigned':
        return 'UserCheck';
      case 'payment_received':
        return 'CreditCard';
      case 'system':
        return 'Info';
      default:
        return 'Info';
    }
  };

  return (
    <>
    <div className="min-h-screen relative">
      {/* Background with blur effect - gradient fallback */}
      <div 
        className="fixed inset-0 bg-cover bg-center bg-no-repeat"
        style={{ 
          background: backgroundImageUrl ? `url(${backgroundImageUrl})` : 'linear-gradient(135deg, #1e40af 0%, #3b82f6 50%, #60a5fa 100%)',
          backgroundSize: 'cover',
          filter: 'blur(8px)',
          transform: 'scale(1.1)',
          zIndex: -2
        }}
      />
      <div className="relative z-0">
        {/* Hero Section */}
        <div className="relative px-4 pt-8 pb-12">
          {/* Фоновое изображение или градиент (то же что в PageHeader) */}
          <div 
            className="absolute inset-0 z-0 pointer-events-none"
            style={{
              background: backgroundImageUrl 
                ? `url(${backgroundImageUrl})` 
                : 'linear-gradient(135deg, #1e40af 0%, #3b82f6 50%, #60a5fa 100%)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
              opacity: 0.3
            }}
          />
          {/* Сочная заливка для читаемости текста */}
          <div 
            className="absolute inset-0 bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600"
            style={{ zIndex: 1 }}
          />
          <div className="relative z-10">
        {/* Header with Logo and Phone */}
        <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto mb-8 flex items-center justify-between">
          <button
            onClick={() => navigate('/electrical')}
            className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer"
          >
            <span className="text-2xl md:text-2xl font-bold text-white text-left whitespace-nowrap">
              <span className="hidden md:inline">БАЛТСЕТЬ | Услуги электрика ³⁹</span>
              <span className="md:hidden">БАЛТСЕТЬ | Услуги электрика ³⁹</span>
            </span>
          </button>
          <div className="hidden md:block">
            <a href={`tel:+${phoneNumber.replace(/\D/g, '')}`} className="text-white hover:text-blue-200">
              <Icon name="Phone" size={28} />
            </a>
          </div>
        </div>

        {/* CTA Badge */}
        <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto mb-6 flex items-center gap-3">
          <a href={`tel:+${phoneNumber.replace(/\D/g, '')}`} className="text-white hover:text-blue-200 md:hidden">
            <Icon name="Phone" size={28} />
          </a>
          <button 
            onClick={() => navigate('/products')}
            className="inline-block bg-transparent border-2 border-white text-white px-6 py-2 rounded-full text-sm font-semibold shadow-lg hover:bg-white/20 transition-all cursor-pointer flex-1 md:flex-none"
          >
            Узнайте цену за 2 минуты
          </button>
        </div>

        {/* Hero Title */}
        <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto space-y-6">
          <h1 className="text-3xl md:text-5xl font-bold text-white leading-tight">
            Услуги профессиональных электриков. Честные цены в Калининграде!
          </h1>
          <p className="text-lg text-blue-100">
            Устали от неожиданных доплат? Боитесь доверить работу мастерам без репутации? Рассчитайте точную стоимость работ онлайн или закажите профессиональные услуги проверенных специалистов с гарантией качества.
          </p>
        </div>

        {/* Activity/Notifications Card - Device Mockup */}
        <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto mt-8">
          {/* Device mockup: smartphone on mobile, tablet on desktop */}
          <div className="relative mx-auto">
            {/* Mobile: Smartphone mockup */}
            <div className="lg:hidden relative w-full max-w-[340px] mx-auto bg-gradient-to-br from-gray-900 to-gray-800 rounded-[40px] shadow-2xl p-2">
              {/* Camera notch */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-28 h-6 bg-gray-900 rounded-b-3xl z-10" />
              
              {/* Screen */}
              <div className="relative w-full bg-white rounded-[32px] overflow-hidden">
                <div className="relative bg-gradient-to-br from-orange-50 to-yellow-50">
                  <div className="p-4">
                {/* Unauthenticated users: Show mock order activity */}
                {!isAuthenticated && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-gray-900">Последние заявки</h3>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                        <span className="text-sm text-green-600 font-medium">Онлайн</span>
                      </div>
                    </div>
                    
                    {displayOrders.length === 0 ? (
                      <Card className="p-6 text-center bg-white/50">
                        <Icon name="Clock" size={32} className="text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-600">Ожидаем новые заявки...</p>
                      </Card>
                    ) : (
                      <div className="relative">
                        {/* Контейнер с заявками - показываем только первые 3 */}
                        <div className="space-y-2">
                          {displayOrders.slice(0, 3).map((order, index) => {
                            // Применяем fade-out эффект к последней (3-й) заявке
                            const isFading = index === 2;
                            
                            // Конфигурация стилей для разных статусов
                            const statusConfig = {
                              'pending': {
                                icon: 'Clock',
                                color: 'text-amber-600',
                                bg: 'bg-amber-50',
                                label: 'Ожидает'
                              },
                              'confirmed': {
                                icon: 'CheckCircle2',
                                color: 'text-cyan-600',
                                bg: 'bg-cyan-50',
                                label: 'Подтверждена'
                              },
                              'in-progress': {
                                icon: 'Wrench',
                                color: 'text-blue-600',
                                bg: 'bg-blue-50',
                                label: 'В работе'
                              },
                              'completed': {
                                icon: 'CheckCircle',
                                color: 'text-green-600',
                                bg: 'bg-green-50',
                                label: 'Выполнено'
                              }
                            } as const;
                            
                            const status = statusConfig[order.status] || statusConfig['pending'];
                            
                            return (
                              <Card 
                                key={order.id}
                                className={`p-4 bg-white hover:shadow-md transition-all animate-fadeIn ${isFading ? 'relative' : ''}`}
                                style={{ 
                                  animationDelay: `${index * 100}ms`,
                                  ...(isFading && {
                                    maskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 40%, rgba(0,0,0,0.3) 80%, rgba(0,0,0,0) 100%)',
                                    WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 40%, rgba(0,0,0,0.3) 80%, rgba(0,0,0,0) 100%)'
                                  })
                                }}
                              >
                                <div className="flex items-start gap-3">
                                  <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                                    <Icon name="User" size={20} className="text-blue-600" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-start justify-between gap-2 mb-1">
                                      <h4 className="font-medium text-gray-900">{order.customerName}</h4>
                                      <span className="text-xs text-gray-500">{formatTimeAgo(order.timestamp)}</span>
                                    </div>
                                    <p className="text-sm text-gray-600 mb-2">{order.service}</p>
                                    <div className="flex items-center gap-2">
                                      <div className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full ${status.bg}`}>
                                        <Icon name={status.icon as any} size={12} className={status.color} />
                                        <span className={`${status.color} font-medium`}>{status.label}</span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </Card>
                            );
                          })}
                        </div>
                        
                        {/* Визуальная подсказка о том, что есть ещё заявки */}
                        {mockOrders.length > 3 && (
                          <div className="mt-3 text-center">
                            <p className="text-xs text-gray-400 italic">и ещё {mockOrders.length - 3} {mockOrders.length - 3 === 1 ? 'заявка' : mockOrders.length - 3 < 5 ? 'заявки' : 'заявок'}...</p>
                          </div>
                        )}
                      </div>
                    )}
                    
                    <div className="mt-6 space-y-3">
                      {/* CTA для калькулятора */}
                      <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-4 border-2 border-green-200">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center flex-shrink-0">
                            <Icon name="Calculator" size={20} className="text-white" />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-900 text-xs whitespace-nowrap">Рассчитайте стоимость</h4>
                            <p className="text-xs text-gray-600">Среднее время — 2 минуты</p>
                          </div>
                        </div>
                        <Button
                          onClick={() => navigate('/products')}
                          className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold shadow-md"
                        >
                          <Icon name="Calculator" size={18} className="mr-2" />
                          Начать расчёт
                        </Button>
                      </div>
                      
                      {/* Призыв к действию */}
                      <div className="text-center">
                        <p className="text-sm text-gray-600 mb-3">
                          Оставьте заявку прямо сейчас — регистрация не требуется!
                        </p>
                        <p className="text-xs text-gray-500">
                          После оформления заказа с вами свяжется администатор для уточнения деталей
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Authenticated clients: Show cart receipt */}
                {isAuthenticated && user?.role === 'client' && (
                  <div className="space-y-4">
                    {cart.length === 0 ? (
                      <Card className="p-8 text-center bg-white">
                        <div className="mb-4">
                          <div className="w-20 h-20 mx-auto bg-gradient-to-br from-blue-100 to-purple-100 rounded-full flex items-center justify-center">
                            <Icon name="ShoppingCart" size={40} className="text-blue-600" />
                          </div>
                        </div>
                        <h3 className="text-lg font-semibold mb-2">Корзина пуста</h3>
                        <p className="text-gray-600 mb-6">
                          Добавьте услуги в корзину, чтобы увидеть электронный чек
                        </p>
                        <Button
                          onClick={() => navigate('/products')}
                          className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white"
                        >
                          <Icon name="Plus" size={18} className="mr-2" />
                          Добавить услуги
                        </Button>
                      </Card>
                    ) : (
                      <div className="bg-white rounded-xl shadow-lg p-6">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-lg font-bold text-gray-900">Электронный чек</h3>
                          <div className="px-3 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
                            Черновик
                          </div>
                        </div>
                        
                        <div className="border-t border-dashed border-gray-300 pt-4">
                          <div className="space-y-3 mb-4">
                            {cart.slice(0, 3).map((item, index) => (
                              <div key={index} className="flex items-start justify-between">
                                <div className="flex-1">
                                  <p className="text-sm font-medium text-gray-900">{item.product.name}</p>
                                  <p className="text-xs text-gray-500">
                                    {item.quantity} × {(calculateItemPrice(item) / item.quantity).toLocaleString('ru-RU')} ₽
                                  </p>
                                </div>
                                <p className="text-sm font-semibold text-gray-900">
                                  {calculateItemPrice(item).toLocaleString('ru-RU')} ₽
                                </p>
                              </div>
                            ))}
                            {cart.length > 3 && (
                              <p className="text-xs text-gray-500 text-center">
                                и еще {cart.length - 3} {cart.length - 3 === 1 ? 'услуга' : 'услуги'}
                              </p>
                            )}
                          </div>
                          
                          <div className="border-t border-dashed border-gray-300 pt-4 mb-4">
                            <div className="flex items-center justify-between">
                              <span className="text-base font-bold text-gray-900">Итого:</span>
                              <span className="text-xl font-bold text-green-600">
                                {totalAmount.toLocaleString('ru-RU')} ₽
                              </span>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">Всего позиций: {totalItems}</p>
                          </div>
                          
                          <Button
                            onClick={() => navigate('/cart')}
                            className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white h-12 text-base font-semibold"
                          >
                            Продолжить оформление
                            <Icon name="ArrowRight" size={18} className="ml-2" />
                          </Button>
                          
                          <p className="text-xs text-center text-gray-500 mt-3">
                            Сохраните заявку для быстрого доступа
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Authenticated admins: Show notifications */}
                {isAuthenticated && user?.role === 'admin' && (
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <h3 className="text-lg font-semibold text-gray-900">Уведомления</h3>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate('/notifications')}
                      className="w-full text-sm bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold shadow-lg border-0"
                    >
                      Все уведомления
                      <Icon name="ArrowRight" size={14} className="ml-1" />
                    </Button>
                    
                    {(() => {
                      const storedNotifications = localStorage.getItem('notifications');
                      const notifications = storedNotifications ? JSON.parse(storedNotifications) : [];
                      
                      const getIcon = (type: string) => {
                        switch (type) {
                          case 'order_created': return 'ShoppingBag';
                          case 'order_status_changed': return 'CheckCircle';
                          case 'order_assigned': return 'UserCheck';
                          case 'payment_received': return 'CreditCard';
                          case 'executor_on_way': return 'Navigation';
                          case 'executor_arrived': return 'MapPin';
                          case 'phone_access': return 'Phone';
                          default: return 'Info';
                        }
                      };
                      
                      return notifications.length === 0 ? (
                        <Card className="p-8 text-center bg-white">
                          <div className="mb-4">
                            <div className="w-20 h-20 mx-auto bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center">
                              <Icon name="Bell" size={40} className="text-blue-600" />
                            </div>
                          </div>
                          <h3 className="text-lg font-semibold mb-2">Нет уведомлений</h3>
                          <p className="text-gray-600">
                            Здесь будут появляться важные уведомления
                          </p>
                        </Card>
                      ) : (
                        <div className="relative">
                          <div className="space-y-2 max-h-[280px] overflow-hidden">
                            {notifications.slice(0, 3).map((notification: any, index: number) => {
                              const isFading = index === 2;
                              
                              return (
                                <Card
                                  key={notification.id}
                                  onClick={() => navigate('/notifications')}
                                  className={`p-4 cursor-pointer transition-all hover:shadow-md ${
                                    notification.read
                                      ? 'bg-white'
                                      : notification.priority === 'high'
                                      ? 'bg-gradient-to-r from-blue-50 to-purple-50 border-purple-300 border-2 shadow-lg'
                                      : 'bg-blue-50 border-blue-200 border-2'
                                  } ${isFading ? 'relative' : ''}`}
                                  style={{
                                    animationDelay: `${index * 100}ms`,
                                    ...(isFading && {
                                      maskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 40%, rgba(0,0,0,0.3) 80%, rgba(0,0,0,0) 100%)',
                                      WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 40%, rgba(0,0,0,0.3) 80%, rgba(0,0,0,0) 100%)'
                                    })
                                  }}
                                >
                                  <div className="flex items-start gap-3">
                                    <div className={`p-2 rounded-full flex-shrink-0 ${
                                      notification.read 
                                        ? 'bg-gray-100' 
                                        : notification.priority === 'high'
                                        ? 'bg-gradient-to-br from-purple-100 to-blue-100'
                                        : 'bg-blue-100'
                                    }`}>
                                      <Icon 
                                        name={getIcon(notification.type) as any}
                                        size={20} 
                                        className={notification.read ? 'text-gray-600' : 'text-primary'} 
                                      />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-start justify-between gap-2">
                                        <h4 className={`font-medium ${notification.read ? 'text-gray-700' : 'text-gray-900'}`}>
                                          {notification.title}
                                        </h4>
                                        {!notification.read && (
                                          <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0 mt-1" />
                                        )}
                                      </div>
                                      <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
                                      <p className="text-xs text-gray-400 mt-2">
                                        {new Date(notification.createdAt).toLocaleString('ru-RU')}
                                      </p>
                                    </div>
                                  </div>
                                </Card>
                              );
                            })}
                          </div>
                          
                          {notifications.length > 3 && (
                            <div className="mt-3 text-center">
                              <p className="text-xs text-gray-400 italic">и ещё {notifications.length - 3} {notifications.length - 3 === 1 ? 'уведомление' : notifications.length - 3 < 5 ? 'уведомления' : 'уведомлений'}...</p>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* Authenticated electricians/masters: Show order history */}
                {isAuthenticated && user?.role === 'electrician' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-gray-900">История заявок</h3>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate('/orders')}
                        className="text-sm"
                      >
                        Все заявки
                        <Icon name="ArrowRight" size={14} className="ml-1" />
                      </Button>
                    </div>
                    
                    {orders.length === 0 ? (
                      <Card className="p-8 text-center bg-white">
                        <div className="mb-4">
                          <div className="w-20 h-20 mx-auto bg-gradient-to-br from-purple-100 to-blue-100 rounded-full flex items-center justify-center">
                            <Icon name="Briefcase" size={40} className="text-purple-600" />
                          </div>
                        </div>
                        <h3 className="text-lg font-semibold mb-2">Нет заявок</h3>
                        <p className="text-gray-600">
                          Здесь будет отображаться история ваших заявок
                        </p>
                      </Card>
                    ) : (
                      <div className="space-y-2">
                        {orders.slice(0, 5).map((order) => (
                          <Card
                            key={order.id}
                            onClick={() => navigate('/orders')}
                            className="p-4 cursor-pointer transition-all hover:shadow-md bg-white"
                          >
                            <div className="flex items-start gap-3">
                              <div className={`p-2 rounded-full flex-shrink-0 ${
                                order.status === 'completed' ? 'bg-green-100' :
                                order.status === 'in-progress' ? 'bg-blue-100' :
                                order.status === 'pending' ? 'bg-yellow-100' :
                                'bg-gray-100'
                              }`}>
                                <Icon 
                                  name={
                                    order.status === 'completed' ? 'CheckCircle' :
                                    order.status === 'in-progress' ? 'Clock' :
                                    order.status === 'pending' ? 'AlertCircle' :
                                    'FileText'
                                  }
                                  size={20} 
                                  className={
                                    order.status === 'completed' ? 'text-green-600' :
                                    order.status === 'in-progress' ? 'text-blue-600' :
                                    order.status === 'pending' ? 'text-yellow-600' :
                                    'text-gray-600'
                                  }
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <h4 className="font-medium text-gray-900">Заявка #{order.id.slice(-6)}</h4>
                                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                                    order.status === 'completed' ? 'bg-green-100 text-green-700' :
                                    order.status === 'in-progress' ? 'bg-blue-100 text-blue-700' :
                                    order.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                    'bg-gray-100 text-gray-700'
                                  }`}>
                                    {order.status === 'completed' ? 'Выполнено' :
                                     order.status === 'in-progress' ? 'В работе' :
                                     order.status === 'pending' ? 'Ожидает' :
                                     order.status}
                                  </span>
                                </div>
                                <p className="text-sm text-gray-600 mt-1">
                                  {order.customerName || 'Клиент'}
                                </p>
                                <div className="flex items-center justify-between mt-2">
                                  <p className="text-xs text-gray-400">
                                    {new Date(order.createdAt).toLocaleDateString('ru-RU')}
                                  </p>
                                  <p className="text-sm font-semibold text-gray-900">
                                    {order.totalAmount?.toLocaleString('ru-RU')} ₽
                                  </p>
                                </div>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                  </div>
                </div>
              </div>
              
              {/* Home button */}
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-20 h-1 bg-gray-700 rounded-full" />
            </div>

            {/* Desktop: Tablet mockup */}
            <div className="hidden lg:block relative w-full bg-gradient-to-br from-gray-800 to-gray-900 rounded-[32px] shadow-2xl p-4">
              {/* Camera */}
              <div className="absolute top-3 left-1/2 -translate-x-1/2 w-3 h-3 bg-gray-700 rounded-full z-10" />
              
              {/* Screen */}
              <div className="relative w-full bg-white rounded-[24px] overflow-hidden">
                <div className="relative bg-gradient-to-br from-orange-50 to-yellow-50">
                  <div className="p-6">
                    {/* Duplicate all three content sections for desktop tablet view */}
                    
                    {/* Unauthenticated users: Show guest orders or mock order activity */}
                    {!isAuthenticated && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-lg font-semibold text-gray-900">
                            {orders.length > 0 ? 'Мои заявки' : 'Последние заявки'}
                          </h3>
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                            <span className="text-sm text-green-600 font-medium">Онлайн</span>
                          </div>
                        </div>
                        
                        {orders.length > 0 ? (
                          <div className="relative">
                            <div className="space-y-2">
                              {orders.slice(0, 3).map((order, index) => {
                                const isFading = index === 2;
                                const statusConfig: Record<string, { icon: string; color: string; bg: string; label: string }> = {
                                  'pending': { icon: 'Clock', color: 'text-amber-600', bg: 'bg-amber-50', label: 'Ожидает' },
                                  'confirmed': { icon: 'CheckCircle2', color: 'text-cyan-600', bg: 'bg-cyan-50', label: 'Подтверждена' },
                                  'in-progress': { icon: 'Wrench', color: 'text-blue-600', bg: 'bg-blue-50', label: 'В работе' },
                                  'on-the-way': { icon: 'Truck', color: 'text-blue-600', bg: 'bg-blue-50', label: 'В пути' },
                                  'arrived': { icon: 'MapPin', color: 'text-blue-600', bg: 'bg-blue-50', label: 'Прибыл' },
                                  'completed': { icon: 'CheckCircle', color: 'text-green-600', bg: 'bg-green-50', label: 'Выполнено' }
                                };
                                const status = statusConfig[order.status] || statusConfig['pending'];
                                const serviceName = order.items?.[0]?.name || 'Услуга';
                                return (
                                  <Card 
                                    key={order.id}
                                    className={`p-4 bg-white hover:shadow-md transition-all animate-fadeIn ${isFading ? 'relative' : ''}`}
                                    style={{ 
                                      animationDelay: `${index * 100}ms`,
                                      ...(isFading && {
                                        maskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 40%, rgba(0,0,0,0.3) 80%, rgba(0,0,0,0) 100%)',
                                        WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 40%, rgba(0,0,0,0.3) 80%, rgba(0,0,0,0) 100%)'
                                      })
                                    }}
                                  >
                                    <div className="flex items-start gap-3">
                                      <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                                        <Icon name="User" size={20} className="text-blue-600" />
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-start justify-between gap-2 mb-1">
                                          <h4 className="font-medium text-gray-900">Ваша заявка</h4>
                                          <span className="text-xs text-gray-500">
                                            {order.createdAt ? formatTimeAgo(order.createdAt) : 'Недавно'}
                                          </span>
                                        </div>
                                        <p className="text-sm text-gray-600 mb-2">{serviceName}</p>
                                        <div className="flex items-center gap-2">
                                          <div className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full ${status.bg}`}>
                                            <Icon name={status.icon as any} size={12} className={status.color} />
                                            <span className={`${status.color} font-medium`}>{status.label}</span>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </Card>
                                );
                              })}
                              {orders.length > 3 && (
                                <button
                                  onClick={() => navigate('/cart')}
                                  className="w-full py-2 text-sm text-blue-600 hover:text-blue-700 font-medium"
                                >
                                  Показать все заявки ({orders.length})
                                </button>
                              )}
                            </div>
                          </div>
                        ) : mockOrders.length === 0 ? (
                          <Card className="p-6 text-center bg-white/50">
                            <Icon name="Clock" size={32} className="text-gray-400 mx-auto mb-2" />
                            <p className="text-sm text-gray-600">Ожидаем новые заявки...</p>
                          </Card>
                        ) : (
                          <div className="relative">
                            <div className="space-y-2">
                              {mockOrders.slice(0, 3).map((order, index) => {
                                const isFading = index === 2;
                                const statusConfig = {
                                  'pending': { icon: 'Clock', color: 'text-amber-600', bg: 'bg-amber-50', label: 'Ожидает' },
                                  'confirmed': { icon: 'CheckCircle2', color: 'text-cyan-600', bg: 'bg-cyan-50', label: 'Подтверждена' },
                                  'in-progress': { icon: 'Wrench', color: 'text-blue-600', bg: 'bg-blue-50', label: 'В работе' },
                                  'completed': { icon: 'CheckCircle', color: 'text-green-600', bg: 'bg-green-50', label: 'Выполнено' }
                                } as const;
                                const status = statusConfig[order.status] || statusConfig['pending'];
                                return (
                                  <Card 
                                    key={order.id}
                                    className={`p-4 bg-white hover:shadow-md transition-all animate-fadeIn ${isFading ? 'relative' : ''}`}
                                    style={{ 
                                      animationDelay: `${index * 100}ms`,
                                      ...(isFading && {
                                        maskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 40%, rgba(0,0,0,0.3) 80%, rgba(0,0,0,0) 100%)',
                                        WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 40%, rgba(0,0,0,0.3) 80%, rgba(0,0,0,0) 100%)'
                                      })
                                    }}
                                  >
                                    <div className="flex items-start gap-3">
                                      <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                                        <Icon name="User" size={20} className="text-blue-600" />
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-start justify-between gap-2 mb-1">
                                          <h4 className="font-medium text-gray-900">{order.customerName}</h4>
                                          <span className="text-xs text-gray-500">{formatTimeAgo(order.timestamp)}</span>
                                        </div>
                                        <p className="text-sm text-gray-600 mb-2">{order.service}</p>
                                        <div className="flex items-center gap-2">
                                          <div className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full ${status.bg}`}>
                                            <Icon name={status.icon as any} size={12} className={status.color} />
                                            <span className={`${status.color} font-medium`}>{status.label}</span>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </Card>
                                );
                              })}
                            </div>
                            {mockOrders.length > 3 && (
                              <div className="mt-3 text-center">
                                <p className="text-xs text-gray-400 italic">и ещё {mockOrders.length - 3} {mockOrders.length - 3 === 1 ? 'заявка' : mockOrders.length - 3 < 5 ? 'заявки' : 'заявок'}...</p>
                              </div>
                            )}
                          </div>
                        )}
                        
                        <div className="mt-6 space-y-3">
                          <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-4 border-2 border-green-200">
                            <div className="flex items-center gap-3 mb-3">
                              <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center flex-shrink-0">
                                <Icon name="Calculator" size={20} className="text-white" />
                              </div>
                              <div className="flex-1">
                                <h4 className="font-semibold text-gray-900 text-xs whitespace-nowrap">Рассчитайте стоимость прямо сейчас</h4>
                                <p className="text-xs text-gray-600">Среднее время расчёта — 2 минуты</p>
                              </div>
                            </div>
                            <Button
                              onClick={() => navigate('/products')}
                              className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold shadow-md"
                            >
                              <Icon name="Calculator" size={18} className="mr-2" />
                              Начать расчёт
                            </Button>
                          </div>
                          <div className="text-center">
                            <p className="text-sm text-gray-600 mb-3">
                              Оставьте заявку прямо сейчас — регистрация не требуется!
                            </p>
                            <p className="text-xs text-gray-500">
                              После оформления заказа вы автоматически получите доступ к личному кабинету
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Authenticated clients: Show cart receipt */}
                    {isAuthenticated && user?.role === 'client' && (
                      <div className="space-y-4">
                        {cart.length === 0 ? (
                          <Card className="p-8 text-center bg-white">
                            <div className="mb-4">
                              <div className="w-20 h-20 mx-auto bg-gradient-to-br from-blue-100 to-purple-100 rounded-full flex items-center justify-center">
                                <Icon name="ShoppingCart" size={40} className="text-blue-600" />
                              </div>
                            </div>
                            <h3 className="text-lg font-semibold mb-2">Корзина пуста</h3>
                            <p className="text-gray-600 mb-6">
                              Добавьте услуги в корзину, чтобы увидеть электронный чек
                            </p>
                            <Button
                              onClick={() => navigate('/products')}
                              className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white"
                            >
                              <Icon name="Plus" size={18} className="mr-2" />
                              Добавить услуги
                            </Button>
                          </Card>
                        ) : (
                          <div className="bg-white rounded-xl shadow-lg p-6">
                            <div className="flex items-center justify-between mb-4">
                              <h3 className="text-lg font-bold text-gray-900">Электронный чек</h3>
                              <div className="px-3 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
                                Черновик
                              </div>
                            </div>
                            <div className="border-t border-dashed border-gray-300 pt-4">
                              <div className="space-y-3 mb-4">
                                {cart.slice(0, 3).map((item, index) => (
                                  <div key={index} className="flex items-start justify-between">
                                    <div className="flex-1">
                                      <p className="text-sm font-medium text-gray-900">{item.product.name}</p>
                                      <p className="text-xs text-gray-500">
                                        {item.quantity} × {(calculateItemPrice(item) / item.quantity).toLocaleString('ru-RU')} ₽
                                      </p>
                                    </div>
                                    <p className="text-sm font-semibold text-gray-900">
                                      {calculateItemPrice(item).toLocaleString('ru-RU')} ₽
                                    </p>
                                  </div>
                                ))}
                                {cart.length > 3 && (
                                  <p className="text-xs text-gray-500 text-center">
                                    и еще {cart.length - 3} {cart.length - 3 === 1 ? 'услуга' : 'услуги'}
                                  </p>
                                )}
                              </div>
                              <div className="border-t border-dashed border-gray-300 pt-4 mb-4">
                                <div className="flex items-center justify-between">
                                  <span className="text-base font-bold text-gray-900">Итого:</span>
                                  <span className="text-xl font-bold text-green-600">
                                    {totalAmount.toLocaleString('ru-RU')} ₽
                                  </span>
                                </div>
                                <p className="text-xs text-gray-500 mt-1">Всего позиций: {totalItems}</p>
                              </div>
                              <Button
                                onClick={() => navigate('/cart')}
                                className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white h-12 text-base font-semibold"
                              >
                                Продолжить оформление
                                <Icon name="ArrowRight" size={18} className="ml-2" />
                              </Button>
                              <p className="text-xs text-center text-gray-500 mt-3">
                                Сохраните заявку для быстрого доступа
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Authenticated electricians/masters: Show order history */}
                    {isAuthenticated && user?.role === 'electrician' && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-lg font-semibold text-gray-900">История заявок</h3>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => navigate('/orders')}
                            className="text-sm"
                          >
                            Все заявки
                            <Icon name="ArrowRight" size={14} className="ml-1" />
                          </Button>
                        </div>
                        {orders.length === 0 ? (
                          <Card className="p-8 text-center bg-white">
                            <div className="mb-4">
                              <div className="w-20 h-20 mx-auto bg-gradient-to-br from-purple-100 to-blue-100 rounded-full flex items-center justify-center">
                                <Icon name="Briefcase" size={40} className="text-purple-600" />
                              </div>
                            </div>
                            <h3 className="text-lg font-semibold mb-2">Нет заявок</h3>
                            <p className="text-gray-600">
                              Здесь будет отображаться история ваших заявок
                            </p>
                          </Card>
                        ) : (
                          <div className="space-y-2">
                            {orders.slice(0, 5).map((order) => (
                              <Card
                                key={order.id}
                                onClick={() => navigate('/orders')}
                                className="p-4 cursor-pointer transition-all hover:shadow-md bg-white"
                              >
                                <div className="flex items-start gap-3">
                                  <div className={`p-2 rounded-full flex-shrink-0 ${
                                    order.status === 'completed' ? 'bg-green-100' :
                                    order.status === 'in-progress' ? 'bg-blue-100' :
                                    order.status === 'pending' ? 'bg-yellow-100' :
                                    'bg-gray-100'
                                  }`}>
                                    <Icon 
                                      name={
                                        order.status === 'completed' ? 'CheckCircle' :
                                        order.status === 'in-progress' ? 'Clock' :
                                        order.status === 'pending' ? 'AlertCircle' :
                                        'FileText'
                                      }
                                      size={20} 
                                      className={
                                        order.status === 'completed' ? 'text-green-600' :
                                        order.status === 'in-progress' ? 'text-blue-600' :
                                        order.status === 'pending' ? 'text-yellow-600' :
                                        'text-gray-600'
                                      }
                                    />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-start justify-between gap-2">
                                      <h4 className="font-medium text-gray-900">Заявка #{order.id.slice(-6)}</h4>
                                      <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                                        order.status === 'completed' ? 'bg-green-100 text-green-700' :
                                        order.status === 'in-progress' ? 'bg-blue-100 text-blue-700' :
                                        order.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                        'bg-gray-100 text-gray-700'
                                      }`}>
                                        {order.status === 'completed' ? 'Выполнено' :
                                         order.status === 'in-progress' ? 'В работе' :
                                         order.status === 'pending' ? 'Ожидает' :
                                         order.status}
                                      </span>
                                    </div>
                                    <p className="text-sm text-gray-600 mt-1">
                                      {order.customerName || 'Клиент'}
                                    </p>
                                    <div className="flex items-center justify-between mt-2">
                                      <p className="text-xs text-gray-400">
                                        {new Date(order.createdAt).toLocaleDateString('ru-RU')}
                                      </p>
                                      <p className="text-sm font-semibold text-gray-900">
                                        {order.totalAmount?.toLocaleString('ru-RU')} ₽
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              </Card>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Authenticated admin: Show notifications */}
                    {isAuthenticated && user?.role === 'admin' && (
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3 mb-4">
                          <h3 className="text-lg font-semibold text-gray-900">Уведомления</h3>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => navigate('/notifications')}
                          className="w-full text-sm bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold shadow-lg border-0"
                        >
                          Все уведомления
                          <Icon name="ArrowRight" size={14} className="ml-1" />
                        </Button>
                        
                        {(() => {
                          const storedNotifications = localStorage.getItem('notifications');
                          const notifications = storedNotifications ? JSON.parse(storedNotifications) : [];
                          
                          const getIcon = (type: string) => {
                            switch (type) {
                              case 'order_created': return 'ShoppingBag';
                              case 'order_status_changed': return 'CheckCircle';
                              case 'order_assigned': return 'UserCheck';
                              case 'payment_received': return 'CreditCard';
                              case 'executor_on_way': return 'Navigation';
                              case 'executor_arrived': return 'MapPin';
                              case 'phone_access': return 'Phone';
                              default: return 'Info';
                            }
                          };
                          
                          return notifications.length === 0 ? (
                            <Card className="p-8 text-center bg-white">
                              <div className="mb-4">
                                <div className="w-20 h-20 mx-auto bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center">
                                  <Icon name="Bell" size={40} className="text-blue-600" />
                                </div>
                              </div>
                              <h3 className="text-lg font-semibold mb-2">Нет уведомлений</h3>
                              <p className="text-gray-600">
                                Здесь будут появляться важные уведомления
                              </p>
                            </Card>
                          ) : (
                            <div className="relative">
                              <div className="space-y-2 max-h-[280px] overflow-hidden">
                                {notifications.slice(0, 3).map((notification: any, index: number) => {
                                  const isFading = index === 2;
                                  
                                  return (
                                    <Card 
                                      key={index}
                                      onClick={() => navigate('/notifications')}
                                      className={`p-4 cursor-pointer transition-all hover:shadow-md bg-white ${
                                        notification.isRead ? 'opacity-60' : ''
                                      } ${isFading ? 'relative' : ''}`}
                                      style={{
                                        ...(isFading && {
                                          maskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 40%, rgba(0,0,0,0.3) 80%, rgba(0,0,0,0) 100%)',
                                          WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 40%, rgba(0,0,0,0.3) 80%, rgba(0,0,0,0) 100%)'
                                        })
                                      }}
                                    >
                                      <div className="flex items-start gap-3">
                                        <div className="p-2 bg-blue-100 rounded-full flex-shrink-0">
                                          <Icon name={getIcon(notification.type) as any} size={20} className="text-blue-600" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-start justify-between gap-2 mb-1">
                                            <h4 className="font-medium text-gray-900 text-sm">{notification.title}</h4>
                                            <span className="text-xs text-gray-500 flex-shrink-0">
                                              {new Date(notification.timestamp).toLocaleDateString('ru-RU', { 
                                                day: 'numeric', 
                                                month: 'short',
                                                hour: '2-digit',
                                                minute: '2-digit'
                                              })}
                                            </span>
                                          </div>
                                          <p className="text-sm text-gray-600">{notification.message}</p>
                                        </div>
                                      </div>
                                    </Card>
                                  );
                                })}
                              </div>
                              {notifications.length > 3 && (
                                <div className="mt-3 text-center">
                                  <p className="text-xs text-gray-400 italic">
                                    и ещё {notifications.length - 3} {notifications.length - 3 === 1 ? 'уведомление' : notifications.length - 3 < 5 ? 'уведомления' : 'уведомлений'}...
                                  </p>
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Why Choose Us Section */}
      <div className="bg-white py-12 px-6 relative z-20 mt-8 w-full pb-12 mb-0">
        <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto">
          <h2 className="text-2xl md:text-4xl font-bold text-center text-gray-900 mb-4">
            Почему выбирают нас
          </h2>
          <p className="text-center text-gray-600 mb-12">
            Мы решаем все проблемы за Вас!
          </p>

          <div className="space-y-6">
            {/* Feature 1 */}
            <Card className="bg-blue-50 border-blue-100">
              <div className="p-6 md:p-8 lg:p-10">
                <div className="flex items-start gap-4 md:gap-6 lg:gap-8">
                  <div className="w-14 h-14 md:w-16 md:h-16 lg:w-20 lg:h-20 bg-blue-600 rounded-2xl flex items-center justify-center flex-shrink-0">
                    <Icon name="Calculator" size={28} className="text-white md:!w-8 md:!h-8 lg:!w-10 lg:!h-10" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg md:text-xl lg:text-2xl font-bold text-gray-900 mb-2 md:mb-3 lg:mb-4">
                      Фиксированные цены
                    </h3>
                    <p className="text-sm md:text-base lg:text-lg text-gray-700 mb-3 md:mb-4 lg:mb-5">
                      Узнайте точную стоимость работ за 2 минуты без звонков. Никаких неожиданных доплат — цена фиксируется до начала работ.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <span className="px-3 py-1 md:px-4 md:py-1.5 lg:px-5 lg:py-2 bg-blue-100 text-blue-700 text-xs md:text-sm lg:text-base rounded-full font-medium">
                        Цена = Итог
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Feature 2 */}
            <Card className="bg-purple-50 border-purple-100">
              <div className="p-6 md:p-8 lg:p-10">
                <div className="flex items-start gap-4 md:gap-6 lg:gap-8">
                  <div className="w-14 h-14 md:w-16 md:h-16 lg:w-20 lg:h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center flex-shrink-0">
                    <Icon name="Users" size={28} className="text-white md:!w-8 md:!h-8 lg:!w-10 lg:!h-10" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg md:text-xl lg:text-2xl font-bold text-gray-900 mb-2 md:mb-3 lg:mb-4">
                      Проверенные мастера
                    </h3>
                    <p className="text-sm md:text-base lg:text-lg text-gray-700 mb-3 md:mb-4 lg:mb-5">
                      Все электрики имеют сертификаты, допуски и опыт от 5 лет. Портфолио выполненных работ и реальные отзывы клиентов.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <span className="px-3 py-1 md:px-4 md:py-1.5 lg:px-5 lg:py-2 bg-purple-100 text-purple-700 text-xs md:text-sm lg:text-base rounded-full font-medium">
                        <Icon name="Award" size={14} className="inline mr-1 md:!w-4 md:!h-4 lg:!w-5 lg:!h-5" />
                        Сертифицированы
                      </span>
                      <span className="px-3 py-1 md:px-4 md:py-1.5 lg:px-5 lg:py-2 bg-purple-100 text-purple-700 text-xs md:text-sm lg:text-base rounded-full font-medium">
                        <Icon name="Briefcase" size={14} className="inline mr-1 md:!w-4 md:!h-4 lg:!w-5 lg:!h-5" />
                        Опыт 5+ лет
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Feature 3 */}
            <Card className="bg-green-50 border-green-100">
              <div className="p-6 md:p-8 lg:p-10">
                <div className="flex items-start gap-4 md:gap-6 lg:gap-8">
                  <div className="w-14 h-14 md:w-16 md:h-16 lg:w-20 lg:h-20 bg-green-600 rounded-2xl flex items-center justify-center flex-shrink-0">
                    <Icon name="Shield" size={28} className="text-white md:!w-8 md:!h-8 lg:!w-10 lg:!h-10" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg md:text-xl lg:text-2xl font-bold text-gray-900 mb-2 md:mb-3 lg:mb-4">
                      Гарантия на все работы
                    </h3>
                    <p className="text-sm md:text-base lg:text-lg text-gray-700 mb-3 md:mb-4 lg:mb-5">
                      Официальная гарантия 24 месяца на выполненные работы. Мы уверены в качестве и отвечаем за результат.
                    </p>
                    <div className="inline-block px-3 py-1 md:px-4 md:py-1.5 lg:px-5 lg:py-2 bg-green-100 text-green-700 text-xs md:text-sm lg:text-base rounded-full font-medium">
                      <Icon name="FileText" size={14} className="inline mr-1 md:!w-4 md:!h-4 lg:!w-5 lg:!h-5" />
                      Договор и акт по запросу
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="relative px-4 pt-8 pb-12">
        {/* Фоновое изображение (то же что в PageHeader) */}
        <div 
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            backgroundImage: `url(${backgroundImageUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            opacity: 0.3
          }}
        />
        {/* Сочная заливка для читаемости текста */}
        <div 
          className="absolute inset-0 bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600"
          style={{ zIndex: 1 }}
        />
        <div className="relative z-10">
        <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
            <Icon name="Phone" size={40} className="text-white" />
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Остались вопросы?
          </h2>
          <p className="text-lg text-blue-100 mb-8">
            Позвоните нам или оставьте заявку на сайте — перезвоним в течение 30 минут и ответим на все вопросы, либо согласуем дату для осмотра
          </p>
          
          <div className="space-y-4 max-w-md mx-auto">
            <Button
              size="lg"
              onClick={() => window.location.href = `tel:${phoneNumber.replace(/\D/g, '')}`}
              className="w-full h-14 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white text-lg font-bold rounded-xl shadow-lg"
            >
              <Icon name="Phone" size={20} className="mr-2" />
              {phoneNumber}
            </Button>
            
            <Button
              size="lg"
              onClick={() => navigate('/products')}
              variant="outline"
              className="w-full h-14 bg-white hover:bg-gray-100 text-blue-600 hover:text-blue-700 text-lg font-bold rounded-xl border-2 border-white"
            >
              Оставить заявку
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-6 mt-12 text-white">
            <div>
              <div className="text-3xl md:text-4xl font-bold mb-2">2 500+</div>
              <div className="text-sm text-blue-200">Выполненных заказов</div>
            </div>
            <div>
              <div className="text-3xl md:text-4xl font-bold mb-2">5+</div>
              <div className="text-sm text-blue-200">Лет опыта</div>
            </div>
            <div>
              <div className="text-3xl md:text-4xl font-bold mb-2">5.0</div>
              <div className="text-sm text-blue-200">Рейтинг на Яндексе</div>
            </div>
          </div>
        </div>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-white py-8 px-4 border-t border-gray-200">
        <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto">
          {/* Reviews Section */}
          <div className="mb-8">
            {/* Mobile version - only mobile layout */}
            <div className="mt-4 animate-fadeIn">
              {/* Контейнер с двумя колонками */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-2 max-w-md md:max-w-4xl lg:max-w-6xl mx-auto">
              {/* Левая колонка - Map */}
              <div>
                <div className="bg-gray-100 rounded-xl h-48 mb-4 flex items-center justify-center overflow-hidden pointer-events-none">
                  <iframe
                    src="https://yandex.ru/map-widget/v1/?ll=20.508530%2C54.710162&z=11&l=map&pt=20.508530,54.710162"
                    width="100%"
                    height="100%"
                    frameBorder="0"
                    style={{ borderRadius: '0.75rem', pointerEvents: 'none' }}
                    title="Калининград на карте"
                    scrolling="no"
                    allowFullScreen={false}
                  />
                </div>
                
                <div className="space-y-3 mb-4">
                  <div className="flex items-start gap-2">
                    <Icon name="MapPin" size={18} className="text-blue-600 mt-0.5" />
                    <div>
                      <div className="font-medium text-gray-900">Калининград</div>
                    </div>
                  </div>
                  
                  <div>
                    <div className="font-semibold text-gray-900 mb-2">Области выезда</div>
                    <div className="text-gray-600">Калининград, Гурьевск, Холмогоровка</div>
                  </div>
                  
                  <div className="space-y-2 text-sm text-gray-600 pt-3 border-t border-gray-200">
                    <div>ИНН: 100399033920</div>
                    <div className="flex items-center gap-2 font-medium text-blue-600">
                      <Icon name="Phone" size={16} />
                      <a href="tel:+74012520725" className="hover:underline">{phoneNumber}</a>
                    </div>
                    <div className="pt-2 border-t border-gray-200">
                      <div className="font-medium text-gray-900">БАЛТСЕТЬ | Услуги электрика ³⁹</div>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Правая колонка - Яндекс отзывы */}
              <div className="relative" style={{marginBottom: '80px'}}>
                <div style={{height:'600px', overflow:'hidden', position:'relative', borderRadius:'16px', boxShadow:'0 10px 40px rgba(0,0,0,0.1)'}}>
                  <iframe 
                    title="Яндекс Отзывы" 
                    style={{width:'100%', height:'100%', border:'none', borderRadius:'16px', boxSizing:'border-box'}} 
                    src="https://yandex.ru/maps-reviews-widget/159261695633?comments"
                  />
                  {/* Hide the Yandex link text */}
                  <div
                    style={{
                      position:'absolute',
                      bottom:0,
                      left:0,
                      right:0,
                      height:'60px',
                      background:'white',
                      borderRadius:'0 0 16px 16px',
                      zIndex:10
                    }}
                  />
                </div>
                
                {/* Telegram button overlaying the bottom */}
                <button
                  onClick={() => {
                    const telegramUrl = 'https://t.me/baltset39';
                    if (telegramUrl) window.open(telegramUrl, '_blank', 'noopener,noreferrer');
                  }}
                  className="absolute left-0 right-0 bg-gray-800 text-white py-4 px-6 font-bold text-center rounded-b-2xl hover:bg-gray-700 transition-colors z-20"
                  style={{bottom: '0px', borderRadius:'0 0 16px 16px'}}
                >
                  Присоединяйтесь в Telegram
                </button>
              </div>
              </div>
            </div>
          </div>

          {/* Bottom Navigation */}
          <BottomNavigation />
        </div>
      </div>
      </div>
      
      {/* Checkout Modal */}
      <CheckoutModal 
        open={showCheckoutModal} 
        onClose={() => setShowCheckoutModal(false)} 
      />
    </div>
    </>
  );
};

export default Home;