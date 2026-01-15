import { useEffect, useState } from 'react';
import { useCart } from '@/contexts/CartContext';
import { Order } from '@/types/electrical';
import Icon from '@/components/ui/icon';

interface PhoneMockupProps {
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

export default function PhoneMockup({ currentUserId, currentUserPhone }: PhoneMockupProps) {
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
  const mockOrders: Order[] = [
    {
      id: 'mock-1',
      customerName: 'Анна К.',
      phone: '+7 (***) ***-**45',
      customerPhone: '+7 (***) ***-**45',
      status: 'completed' as const,
      totalPrice: 3500,
      totalAmount: 3500,
      address: 'ул. Ленина, 25',
      items: [{ name: 'Установка розетки', price: 1500, quantity: 2, category: 'установка' }],
      createdAt: Date.now() - 3600000, // 1 час назад
      totalSwitches: 0,
      totalOutlets: 0,
      totalPoints: 0,
      date: new Date(Date.now() - 3600000).toISOString().split('T')[0],
      time: '10:00',
    },
    {
      id: 'mock-2',
      customerName: 'Иван П.',
      phone: '+7 (***) ***-**89',
      customerPhone: '+7 (***) ***-**89',
      status: 'confirmed' as const,
      totalPrice: 8500,
      totalAmount: 8500,
      address: 'пр. Мира, 12',
      items: [{ name: 'Замена проводки', price: 8500, quantity: 1, category: 'проводка' }],
      createdAt: Date.now() - 7200000, // 2 часа назад
      totalSwitches: 0,
      totalOutlets: 0,
      totalPoints: 0,
      date: new Date(Date.now() - 7200000).toISOString().split('T')[0],
      time: '11:30',
    },
    {
      id: 'mock-3',
      customerName: 'Мария С.',
      phone: '+7 (***) ***-**23',
      customerPhone: '+7 (***) ***-**23',
      status: 'in-progress' as const,
      totalPrice: 2200,
      totalAmount: 2200,
      address: 'ул. Гагарина, 8',
      items: [{ name: 'Установка выключателя', price: 2200, quantity: 1, category: 'установка' }],
      createdAt: Date.now() - 10800000, // 3 часа назад
      totalSwitches: 0,
      totalOutlets: 0,
      totalPoints: 0,
      date: new Date(Date.now() - 10800000).toISOString().split('T')[0],
      time: '09:00',
    },
  ];

  // Если реальных заявок меньше 3, добавляем мокированные
  const ordersToShow = displayOrders.length >= 3 
    ? displayOrders 
    : [...displayOrders, ...mockOrders.slice(0, 3 - displayOrders.length)].slice(0, 4);

  return (
    <div className="relative w-full max-w-[320px] mx-auto">
      {/* Phone Frame */}
      <div className="relative bg-black rounded-[3rem] p-2 shadow-2xl">
        {/* Screen */}
        <div className="bg-white rounded-[2.5rem] overflow-hidden">
          {/* Status Bar */}
          <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-6 pt-3 pb-2">
            <div className="flex items-center justify-between text-xs mb-2">
              <span>19:47</span>
              <div className="flex items-center gap-1">
                <div className="w-1 h-1 bg-white rounded-full"></div>
                <div className="w-1 h-1 bg-white rounded-full"></div>
                <div className="w-1 h-1 bg-white rounded-full"></div>
                <div className="w-4 h-2 border border-white rounded-sm">
                  <div className="w-full h-full bg-white rounded-sm"></div>
                </div>
              </div>
            </div>
            
            {/* Header */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                <Icon name="Zap" size={20} className="text-white" />
              </div>
              <div className="flex-1">
                <div className="font-bold text-sm">БАЛТСЕТЬ</div>
                <div className="text-xs opacity-90">Новые заявки</div>
              </div>
            </div>
          </div>

          {/* Orders List */}
          <div className="bg-gray-50 p-3 space-y-2 max-h-[400px] overflow-y-auto">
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
                  className={`bg-white rounded-xl p-3 shadow-sm border-2 transition-all ${
                    isCurrentUser ? 'border-blue-400 bg-blue-50 ring-2 ring-blue-200' : 'border-gray-200'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <div className={`w-8 h-8 rounded-full bg-gradient-to-br flex items-center justify-center flex-shrink-0 ${
                          isCurrentUser 
                            ? 'from-blue-400 to-blue-600' 
                            : 'from-gray-300 to-gray-400'
                        }`}>
                          <span className="text-white text-xs font-bold">
                            {avatarInitial}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-sm text-gray-900 truncate">
                            {displayName}
                          </div>
                          <div className="text-xs text-gray-500">
                            {formatDate(order.createdAt)} {formatTime(order.createdAt)}
                          </div>
                        </div>
                      </div>
                      
                      <div className="text-xs text-gray-700 mt-1 line-clamp-1">
                        {order.items?.[0]?.name || 'Услуга электрика'}
                      </div>
                      {order.address && (
                        <div className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                          <Icon name="MapPin" size={12} />
                          <span className="truncate">{order.address}</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex flex-col items-end gap-1 ml-2">
                      <div className={`px-2 py-1 rounded-full text-xs font-medium ${statusColor}`}>
                        {statusLabel}
                      </div>
                      {(order.totalPrice || order.totalAmount) && (
                        <div className="text-sm font-bold text-gray-900">
                          {(order.totalPrice || order.totalAmount || 0).toLocaleString('ru-RU')} ₽
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Navigation Indicator */}
          <div className="bg-white border-t border-gray-200 h-2"></div>
        </div>
      </div>
    </div>
  );
}

