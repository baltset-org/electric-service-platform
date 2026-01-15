import { useEffect, useState, useMemo } from 'react';
import { useCart } from '@/contexts/CartContext';
import { Order } from '@/types/electrical';
import Icon from '@/components/ui/icon';
import { getInitialContainers } from '@/components/products/initialContainers';

interface OrdersPreviewProps {
  currentUserId?: string;
  currentUserPhone?: string;
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'completed': return 'bg-green-100 text-green-700';
    case 'confirmed': return 'bg-blue-100 text-blue-700';
    case 'in-progress': return 'bg-orange-100 text-orange-700';
    case 'pending': return 'bg-yellow-100 text-yellow-700';
    default: return 'bg-gray-100 text-gray-700';
  }
};

const getStatusLabel = (status: string) => {
  switch (status) {
    case 'completed': return 'Завершена';
    case 'confirmed': return 'Подтверждена';
    case 'in-progress': return 'В работе';
    case 'pending': return 'Новая';
    default: return status;
  }
};

const formatTime = (timestamp: number) => {
  const date = new Date(timestamp);
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
};

const formatDate = (timestamp: number) => {
  const date = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  if (date.toDateString() === today.toDateString()) {
    return 'Сегодня';
  } else if (date.toDateString() === yesterday.toDateString()) {
    return 'Вчера';
  } else {
    return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  }
};

export default function OrdersPreview({ currentUserId, currentUserPhone }: OrdersPreviewProps) {
  const { orders } = useCart();
  const [displayOrders, setDisplayOrders] = useState<Order[]>([]);

  useEffect(() => {
    // Определяем, какие заявки принадлежат текущему пользователю
    const userOrders: Order[] = [];
    const otherOrders: Order[] = [];
    
    orders.forEach(order => {
      const isUserOrder = currentUserId && (
        order.assignedTo === currentUserId ||
        (currentUserPhone && order.phone === currentUserPhone) ||
        (currentUserPhone && order.customerPhone === currentUserPhone)
      );
      
      if (isUserOrder) {
        userOrders.push(order);
      } else {
        otherOrders.push(order);
      }
    });
    
    // Сортируем каждую группу по дате (новые сверху)
    userOrders.sort((a, b) => b.createdAt - a.createdAt);
    otherOrders.sort((a, b) => b.createdAt - a.createdAt);
    
    // Объединяем: сначала чужие заявки, потом заявки пользователя (чтобы его заявка была последней/внизу)
    const combined = [...otherOrders, ...userOrders];
    
    // Берем последние 4 заявки (но заявки пользователя всегда будут в конце)
    setDisplayOrders(combined.slice(0, 4));
  }, [orders, currentUserId, currentUserPhone]);

  // Мокированные заявки для демонстрации, если реальных заявок недостаточно
  // Генерация реалистичных заявок на основе услуг со страницы /products
  const generateRealisticMockOrders = useMemo((): Order[] => {
    const now = new Date();
    
    // Получаем услуги из initialContainers
    const containers = getInitialContainers();
    const allServices: Array<{ name: string; price: number; category: string }> = [];
    
    containers.forEach(container => {
      container.options.forEach(option => {
        if (!option.isInfo && option.name) {
          allServices.push({
            name: option.name,
            price: option.price,
            category: container.sectionCategory || 'services'
          });
        }
      });
    });
    
    // Имена клиентов (реалистичные русские имена, БЕЗ слова "Демо")
    const names = [
      { first: 'Анна', last: 'К.' },
      { first: 'Иван', last: 'П.' },
      { first: 'Мария', last: 'С.' },
      { first: 'Дмитрий', last: 'В.' },
      { first: 'Елена', last: 'М.' },
      { first: 'Сергей', last: 'Н.' },
      { first: 'Ольга', last: 'Р.' },
      { first: 'Александр', last: 'Т.' },
      { first: 'Наталья', last: 'Л.' },
      { first: 'Андрей', last: 'К.' },
      { first: 'Виктор', last: 'С.' },
      { first: 'Татьяна', last: 'М.' },
      { first: 'Павел', last: 'В.' },
      { first: 'Юлия', last: 'А.' },
    ];
    
    // Улицы Калининграда (реальные улицы, БЕЗ слова "демо")
    const streets = [
      'ул. Ленина',
      'пр. Мира',
      'ул. Гагарина',
      'ул. Невского',
      'ул. Победы',
      'ул. Багратиона',
      'пр. Калинина',
      'ул. Горького',
      'ул. Карла Маркса',
      'ул. Сергеева',
      'ул. Тельмана',
      'пр. Советский',
      'ул. Космонавтов',
      'ул. Кирова',
      'ул. Октябрьская',
      'ул. Комсомольская',
      'ул. Балтийская',
      'ул. Московская',
    ];
    
    // Статусы
    const statuses: Array<'completed' | 'confirmed' | 'in-progress' | 'pending'> = [
      'completed',
      'confirmed',
      'in-progress',
      'pending',
    ];
    
    const mockOrders: Order[] = [];
    
    // Генерируем в 2 раза меньше заявок (было 3-8, теперь 2-4)
    const ordersCount = 2 + Math.floor(Math.random() * 3); // 2-4 заявки
    
    // Функция для генерации времени с учетом распределения
    // 70% заявок в пиковое время 10:00-16:00, 20% в 09:00-10:00 и 16:00-19:00, 10% в остальное время
    const generateOrderTime = (dayOffset: number): Date => {
      const orderTime = new Date(now);
      orderTime.setDate(orderTime.getDate() - dayOffset);
      orderTime.setSeconds(0);
      orderTime.setMilliseconds(0);
      
      const rand = Math.random();
      let hour: number;
      let minute: number;
      
      if (rand < 0.7) {
        // 70% заявок в пиковое время 10:00-16:00
        hour = 10 + Math.floor(Math.random() * 6); // 10-15 часов
        minute = Math.floor(Math.random() * 60);
      } else if (rand < 0.9) {
        // 20% заявок в 09:00-10:00 и 16:00-19:00
        if (Math.random() < 0.5) {
          // 09:00-10:00
          hour = 9;
          minute = Math.floor(Math.random() * 60);
        } else {
          // 16:00-19:00
          hour = 16 + Math.floor(Math.random() * 3); // 16-18 часов
          minute = Math.floor(Math.random() * 60);
        }
      } else {
        // 10% заявок в остальное время (20:00-09:00 следующего дня, но ограничим 20:00-23:59)
        if (Math.random() < 0.7) {
          // 20:00-23:59
          hour = 20 + Math.floor(Math.random() * 4); // 20-23 часа
          minute = Math.floor(Math.random() * 60);
        } else {
          // Раннее утро 08:00-09:00
          hour = 8;
          minute = Math.floor(Math.random() * 60);
        }
      }
      
      orderTime.setHours(hour, minute, 0, 0);
      
      // Если время оказалось в будущем, переносим на предыдущий день
      if (orderTime.getTime() > now.getTime()) {
        orderTime.setDate(orderTime.getDate() - 1);
      }
      
      return orderTime;
    };
    
    // Генерируем заявки за последние 1-2 дня
    for (let i = 0; i < ordersCount; i++) {
      // Распределяем заявки по дням: 60% сегодня, 30% вчера, 10% позавчера
      const dayRand = Math.random();
      let dayOffset: number;
      
      if (dayRand < 0.6) {
        dayOffset = 0; // Сегодня
      } else if (dayRand < 0.9) {
        dayOffset = 1; // Вчера
      } else {
        dayOffset = 2; // Позавчера
      }
      
      const orderTime = generateOrderTime(dayOffset);
      
      const name = names[Math.floor(Math.random() * names.length)];
      const street = streets[Math.floor(Math.random() * streets.length)];
      // Используем услуги из initialContainers (со страницы /products)
      const service = allServices[Math.floor(Math.random() * allServices.length)];
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      
      // Количество услуг (1-3)
      const quantity = Math.floor(1 + Math.random() * 3);
      
      // Исправляем цены для определенных услуг
      let servicePrice = service.price;
      
      // "Добавить розетку" или "Добавить выключатель" - добавляем +2500
      if (service.name === 'Добавить розетку' || service.name === 'Добавить выключатель') {
        servicePrice = service.price + 2500;
      }
      
      // "Замена автомата с учётом материала" - максимум 3000 (один стоит 3000)
      if (service.name === 'Замена автомата с учётом материала') {
        servicePrice = Math.min(service.price, 3000);
      }
      
      const totalPrice = servicePrice * quantity;
      
      mockOrders.push({
        id: `mock-${i + 1}`,
        customerName: `${name.first} ${name.last}`,
        phone: `+7 (4012) ${Math.floor(10 + Math.random() * 90)}-${Math.floor(10 + Math.random() * 90)}-${Math.floor(10 + Math.random() * 90)}`,
        customerPhone: `+7 (4012) ${Math.floor(10 + Math.random() * 90)}-${Math.floor(10 + Math.random() * 90)}-${Math.floor(10 + Math.random() * 90)}`,
        status: status,
        totalPrice: totalPrice,
        totalAmount: totalPrice,
        address: `${street}, ${Math.floor(1 + Math.random() * 150)}`,
        items: [{ 
          name: service.name, 
          price: servicePrice, 
          quantity: quantity, 
          category: service.category 
        }],
        createdAt: orderTime.getTime(),
        totalSwitches: 0,
        totalOutlets: 0,
        totalPoints: 0,
        date: orderTime.toISOString().split('T')[0],
        time: `${orderTime.getHours().toString().padStart(2, '0')}:${orderTime.getMinutes().toString().padStart(2, '0')}`,
      });
    }
    
    // Сортируем по времени (новые сверху)
    return mockOrders.sort((a, b) => b.createdAt - a.createdAt);
  }, []); // Зависимости пусты, так как функция не зависит от пропсов или состояния
  
  const mockOrders = generateRealisticMockOrders;

  // Если реальных заявок меньше 3, добавляем мокированные
  // Показываем максимум 3-4 заявки (в 2 раза меньше чем было)
  const maxOrdersToShow = 4;
  
  // Фильтруем мокированные заявки - убираем те, что содержат "Демо" или "демо" в любом регистре
  const filteredMockOrders = mockOrders.filter(order => {
    const name = (order.customerName || '').toLowerCase();
    const address = (order.address || '').toLowerCase();
    return !name.includes('демо') && !address.includes('демо');
  });
  
  // Также фильтруем реальные заявки от демо-данных
  const filteredDisplayOrders = displayOrders.filter(order => {
    const name = (order.customerName || '').toLowerCase();
    const address = (order.address || '').toLowerCase();
    return !name.includes('демо') && !address.includes('демо');
  });
  
  const ordersToShow = filteredDisplayOrders.length >= 3 
    ? filteredDisplayOrders.slice(0, maxOrdersToShow)
    : [...filteredDisplayOrders, ...filteredMockOrders.slice(0, maxOrdersToShow - filteredDisplayOrders.length)].slice(0, maxOrdersToShow);

  if (ordersToShow.length === 0) {
    return null;
  }

  return (
    <div className="overflow-hidden relative max-h-[400px]">
      {/* Бесконечная лента заявок */}
      <div
        className="space-y-3"
        style={{
          animation: ordersToShow.length > 0 ? 'scrollOrders 30s linear infinite' : 'none'
        }}
      >
        {/* Первый набор заявок */}
        {ordersToShow.map((order, index) => {
        // Определяем, является ли это заявкой текущего пользователя
        const isCurrentUser = currentUserId && (
          order.assignedTo === currentUserId ||
          (currentUserPhone && order.phone === currentUserPhone) ||
          (currentUserPhone && order.customerPhone === currentUserPhone)
        );
        const statusColor = getStatusColor(order.status || 'pending');
        const statusLabel = getStatusLabel(order.status || 'pending');
        
        // Определяем имя для отображения
        const displayName = isCurrentUser && currentUserId 
          ? 'Вы' 
          : order.customerName || 'Клиент';
        
        // Определяем инициал для аватара
        const avatarInitial = isCurrentUser 
          ? 'В' 
          : (order.customerName?.[0]?.toUpperCase() || 'К');
        
        return (
          <div
            key={order.id || `order-${index}`}
            className={`bg-white rounded-xl p-4 shadow-sm border-2 transition-all ${
              isCurrentUser ? 'border-blue-400 bg-blue-50 ring-2 ring-blue-200' : 'border-gray-200 hover:border-blue-200'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className={`w-10 h-10 rounded-full bg-gradient-to-br flex items-center justify-center flex-shrink-0 ${
                  isCurrentUser 
                    ? 'from-blue-400 to-blue-600' 
                    : 'from-gray-300 to-gray-400'
                }`}>
                  <span className="text-white text-sm font-bold">
                    {avatarInitial}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="font-semibold text-sm text-gray-900 truncate">
                      {displayName}
                    </div>
                    <div className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor}`}>
                      {statusLabel}
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 mb-1">
                    {formatDate(order.createdAt)} {formatTime(order.createdAt)}
                  </div>
                  <div className="text-xs text-gray-700 line-clamp-1 mb-1">
                    {order.items?.[0]?.name || 'Услуга электрика'}
                  </div>
                  {order.address && (
                    <div className="text-xs text-gray-500 flex items-center gap-1">
                      <Icon name="MapPin" size={12} />
                      <span className="truncate">{order.address}</span>
                    </div>
                  )}
                </div>
              </div>
              
              {(order.totalPrice || order.totalAmount) && (
                <div className="text-base font-bold text-gray-900 flex-shrink-0">
                  {(order.totalPrice || order.totalAmount || 0).toLocaleString('ru-RU')} ₽
                </div>
              )}
            </div>
          </div>
        );
        })}
        {/* Второй набор заявок для бесконечной анимации */}
        {ordersToShow.map((order, index) => {
          const isCurrentUser = currentUserId && (
            order.assignedTo === currentUserId ||
            (currentUserPhone && order.phone === currentUserPhone) ||
            (currentUserPhone && order.customerPhone === currentUserPhone)
          );
          const statusColor = getStatusColor(order.status || 'pending');
          const statusLabel = getStatusLabel(order.status || 'pending');
          
          const displayName = isCurrentUser && currentUserId 
            ? 'Вы' 
            : order.customerName || 'Клиент';
          
          const avatarInitial = isCurrentUser 
            ? 'В' 
            : (order.customerName?.[0]?.toUpperCase() || 'К');
          
          return (
            <div
              key={`duplicate-${order.id || `order-${index}`}`}
              className={`bg-white rounded-xl p-4 shadow-sm border-2 transition-all ${
                isCurrentUser ? 'border-blue-400 bg-blue-50 ring-2 ring-blue-200' : 'border-gray-200 hover:border-blue-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className={`w-10 h-10 rounded-full bg-gradient-to-br flex items-center justify-center flex-shrink-0 ${
                    isCurrentUser 
                      ? 'from-blue-400 to-blue-600' 
                      : 'from-gray-300 to-gray-400'
                  }`}>
                    <span className="text-white text-sm font-bold">
                      {avatarInitial}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="font-semibold text-sm text-gray-900 truncate">
                        {displayName}
                      </div>
                      <div className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor}`}>
                        {statusLabel}
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 mb-1">
                      {formatDate(order.createdAt)} {formatTime(order.createdAt)}
                    </div>
                    <div className="text-xs text-gray-700 line-clamp-1 mb-1">
                      {order.items?.[0]?.name || 'Услуга электрика'}
                    </div>
                    {order.address && (
                      <div className="text-xs text-gray-500 flex items-center gap-1">
                        <Icon name="MapPin" size={12} />
                        <span className="truncate">{order.address}</span>
                      </div>
                    )}
                  </div>
                </div>
                
                {(order.totalPrice || order.totalAmount) && (
                  <div className="text-base font-bold text-gray-900 flex-shrink-0">
                    {(order.totalPrice || order.totalAmount || 0).toLocaleString('ru-RU')} ₽
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

