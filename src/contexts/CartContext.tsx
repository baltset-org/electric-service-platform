import { createContext, useContext, useState, useEffect, ReactNode, useMemo, useCallback, useRef } from 'react';
import { CartItem, Product, Order, ServiceOption, Payment, PaymentStatus, calculateExecutorEarnings, updateExecutorProfileAfterOrder } from '@/types/electrical';
import { useNotifications } from './NotificationContext';
import { useAuth } from './AuthContext';
import { sendOrderNotification, sendStatusUpdateNotification } from '@/lib/emailNotifications';
import { sendOrderReceivedSMS, sendExecutorAssignedSMS } from '@/lib/smsNotifications';
import { sendOrderToBackend } from '@/lib/backendApi';
import {
  setupAbandonedCartTimer,
  cancelAbandonedCartTimer,
  subscribeToPushNotifications
} from '@/lib/pushNotifications';
import {
  addItemToCart,
  removeItemFromCart,
  updateItemQuantity,
  updateItemOption,
  toggleItemAdditionalOption
} from './cart/cartOperations';
import {
  createOrderFromCart,
  updateOrderInList,
  addPaymentToOrder,
  updatePaymentInOrder,
  formatOrderForDatabase,
  formatOrderForPlanfix,
  formatOrderForYclients,
  parseOrderFromDatabase
} from './cart/orderOperations';
import {
  loadOrdersFromApi,
  saveOrderToApi,
  syncOrderToPlanfix,
  updateOrderStatusInApi,
  assignExecutorInApi
} from './cart/apiService';
import { syncOrderToYclients } from '@/lib/yclientsApi';
import { loadCartFromStorage, loadOrdersFromStorage } from '@/utils/validation';
import { safeApiCallWithNetworkHandling } from '@/utils/safeApiCall';

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number, option?: ServiceOption, additionalOptions?: string[]) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  updateOption: (productId: string, option: ServiceOption) => void;
  toggleAdditionalOption: (productId: string, optionId: string) => void;
  clearCart: () => void;
  orders: Order[];
  createOrder: (orderData: Omit<Order, 'id' | 'items' | 'createdAt' | 'totalSwitches' | 'totalOutlets' | 'totalPoints' | 'estimatedCable' | 'estimatedFrames'>) => Order;
  updateOrderStatus: (orderId: string, status: Order['status']) => void;
  updateOrder: (order: Order) => void;
  assignExecutor: (orderId: string, electricianId: string, electricianName: string) => void;
  syncAllExecutorOrders: (executorId: string) => Promise<{ synced: number; errors: number }>;
  addPayment: (orderId: string, payment: Omit<Payment, 'id' | 'createdAt'>) => void;
  updatePaymentStatus: (orderId: string, paymentId: string, status: PaymentStatus) => void;
  markOrderAsViewed: (orderId: string, userId: string) => void;
  deleteOrder: (orderId: string, userId: string, userName?: string) => void;
  restoreOrder: (orderId: string, userId: string, userName?: string) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  // Безопасное получение контекста уведомлений
  let notificationsContext;
  try {
    notificationsContext = useNotifications();
  } catch (error) {
    console.warn('NotificationContext not available in CartProvider');
    notificationsContext = null;
  }
  const { updateUser, getExecutorProfile } = useAuth();
  
  // Используем валидацию при загрузке корзины из localStorage
  const [cart, setCart] = useState<CartItem[]>(() => {
    return loadCartFromStorage('electrical-cart');
  });

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoaded, setOrdersLoaded] = useState(false);

  // Подписка на push-уведомления при монтировании
  // Только если разрешение уже было предоставлено ранее
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'granted') {
      subscribeToPushNotifications().catch(err => 
        console.warn('Push subscription failed:', err)
      );
    }
  }, []);

  useEffect(() => {
    const loadOrders = async () => {
      // Используем безопасный вызов API с повторными попытками
      const dbOrders = await safeApiCallWithNetworkHandling(
        () => loadOrdersFromApi(),
        {
          retries: 3,
          delay: 1000,
          showErrorToast: false, // Не показываем toast при загрузке при старте
          errorMessage: 'Не удалось загрузить заказы',
          silent: true // Не логируем ошибки - API может быть недоступен
        }
      );

      let formattedOrders: Order[] = [];
      
      if (dbOrders) {
        formattedOrders = dbOrders.map(parseOrderFromDatabase);
      }
      
      // Если не удалось загрузить из API, пробуем из localStorage
      if (formattedOrders.length === 0) {
        formattedOrders = loadOrdersFromStorage('electrical-orders');
      }
      
      if (formattedOrders.length < 5) {
        const mockOrdersNeeded = 5 - formattedOrders.length;
        const mockOrders: Order[] = Array.from({ length: mockOrdersNeeded }, (_, i) => ({
          id: `demo-${Date.now()}-${i}`,
          items: [
            { name: 'Установить розетку', price: 500, quantity: 2, category: 'установка' },
            { name: 'Установить выключатель', price: 400, quantity: 1, category: 'установка' }
          ],
          status: ['pending', 'confirmed', 'in-progress'][i % 3] as Order['status'],
          customerName: 'Демо Клиент',
          customerPhone: '+7 (999) 123-45-67',
          phone: '+7 (999) 123-45-67',
          address: 'Калининград, демо-адрес',
          date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
          time: '10:00',
          createdAt: Date.now() - (i * 86400000),
          totalAmount: 1400,
          totalSwitches: 1,
          totalOutlets: 2,
          totalPoints: 3,
          estimatedCable: 15,
          estimatedFrames: 3,
          isDemo: true
        }));
        
        formattedOrders = [...formattedOrders, ...mockOrders];
      }
      
      setOrders(formattedOrders);
      setOrdersLoaded(true);
    };

    loadOrders();
  }, []);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      localStorage.setItem('electrical-cart', JSON.stringify(cart));
      
      // Установка таймера для уведомления о брошенной корзине
      if (cart.length > 0) {
        setupAbandonedCartTimer(cart.length, 60); // 1 час (60 минут)
      } else {
        cancelAbandonedCartTimer();
      }
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [cart]);

  useEffect(() => {
    if (ordersLoaded) {
      const timeoutId = setTimeout(() => {
        localStorage.setItem('electrical-orders', JSON.stringify(orders));
      }, 500);
      return () => clearTimeout(timeoutId);
    }
  }, [orders, ordersLoaded]);

  const addToCart = (product: Product, quantity = 1, option: ServiceOption = 'install-only', additionalOptions?: string[]) => {
    setCart(prev => addItemToCart(prev, product, quantity, option, additionalOptions));
    
    // Трекинг добавления в корзину
    if (typeof window !== 'undefined') {
      import('@/utils/analytics').then(({ trackAddToCart }) => {
        const price = option === 'install-only' ? product.priceInstallOnly : product.priceWithWiring;
        trackAddToCart(product.name, product.id, price, quantity);
      });
    }
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => removeItemFromCart(prev, productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart(prev => updateItemQuantity(prev, productId, quantity));
  };

  const updateOption = (productId: string, option: ServiceOption) => {
    setCart(prev => updateItemOption(prev, productId, option));
  };

  const toggleAdditionalOption = (productId: string, optionId: string) => {
    setCart(prev => toggleItemAdditionalOption(prev, productId, optionId));
  };

  const clearCart = () => {
    setCart([]);
    cancelAbandonedCartTimer(); // Отменяем таймер при очистке корзины
  };

  const createOrder = (orderData: Omit<Order, 'id' | 'items' | 'createdAt' | 'totalSwitches' | 'totalOutlets' | 'totalPoints' | 'estimatedCable' | 'estimatedFrames'>) => {
    console.log('[createOrder] Creating new order from cart:', { cartLength: cart.length, orderData });
    const newOrder = createOrderFromCart(cart, orderData);
    console.log('[createOrder] Order created:', { id: newOrder.id, items: newOrder.items.length, total: newOrder.totalAmount });

    setOrders(prev => [newOrder, ...prev]);
    clearCart();

    const dbOrderData = formatOrderForDatabase(newOrder);
    console.log('[createOrder] Saving to database...');
    saveOrderToApi(dbOrderData).catch(err =>
      console.error('[createOrder] ✗ DB save failed:', err)
    );

    const planfixData = formatOrderForPlanfix(newOrder);
    console.log('[createOrder] Syncing to Planfix...');
    syncOrderToPlanfix(planfixData).catch(err =>
      console.error('[createOrder] ✗ Planfix sync failed:', err)
    );

    // Синхронизация с yClients
    const yclientsData = formatOrderForYclients(newOrder);
    console.log('[createOrder] Syncing to YClients:', yclientsData);
    syncOrderToYclients(yclientsData)
      .then(result => console.log('[createOrder] ✓ YClients sync result:', result))
      .catch(err => console.error('[createOrder] ✗ YClients sync failed:', err));

    // Отправка в Ai.batlset.ru_App_Platform backend
    console.log('[createOrder] Sending to backend...');
    sendOrderToBackend({
      title: `Электромонтажные работы`,
      description: newOrder.items.map(item => `${item.name} x ${item.quantity}`).join(', '),
      address: newOrder.address,
      contact_phone: newOrder.phone,
      scheduled_date: newOrder.date ? `${newOrder.date}T00:00:00Z` : undefined,
      scheduled_start_time: newOrder.time ? `${newOrder.date}T${newOrder.time}:00Z` : undefined,
      estimated_cost: newOrder.totalAmount,
      priority: 'medium',
      items: newOrder.items.map(item => ({
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        description: item.description
      }))
    }).catch(err =>
      console.error('[createOrder] ✗ Backend API failed:', err)
    );

    console.log('[createOrder] Sending email notification...');
    sendOrderNotification(newOrder)
      .then(() => console.log('[createOrder] ✓ Email sent successfully'))
      .catch(err => console.error('[createOrder] ✗ Email notification failed:', err));
    
    // ПЕРВОЕ SMS: Заявка принята
    if (newOrder.phone) {
      sendOrderReceivedSMS(newOrder.phone, newOrder.id).catch(err =>
        console.error('SMS notification failed:', err)
      );
    }
    
    if (notificationsContext) {
      notificationsContext.addNotification({
        type: 'new_order',
        orderId: newOrder.id,
        title: 'Заявка создана',
        message: `Заявка #${newOrder.id.slice(-6)} успешно создана и отправлена на обработку`
      });
    }
    
    return newOrder;
  };

  const updateOrderStatus = (orderId: string, status: Order['status']) => {
    const statusMessages = {
      'pending': 'ожидает подтверждения',
      'confirmed': 'подтверждена и принята в работу',
      'on-the-way': 'мастер в пути',
      'arrived': 'мастер прибыл',
      'in-progress': 'начата, мастер приступил к работе',
      'completed': 'завершена'
    };

    const notificationTitles = {
      'pending': 'Поиск мастера',
      'confirmed': '✅ Заявка подтверждена',
      'on-the-way': '🚗 Мастер в пути',
      'arrived': '✅ Мастер прибыл',
      'in-progress': '🔧 Работа началась',
      'completed': '🎉 Работа завершена'
    };
    
    const order = orders.find(o => o.id === orderId);
    const oldStatus = order?.status || 'pending';
    
    setOrders(prev => updateOrderInList(prev, orderId, { status }));
    
    updateOrderStatusInApi(orderId, status).catch(err => 
      console.error('Failed to update order status in DB:', err)
    );
    
    if (order) {
      sendStatusUpdateNotification({ ...order, status }, oldStatus).catch(err =>
        console.error('Email notification failed:', err)
      );
    }
    
    if (status === 'completed') {
      const order = orders.find(o => o.id === orderId);
      const executorProfile = getExecutorProfile();
      
      if (order && executorProfile) {
        const earnings = calculateExecutorEarnings(order, executorProfile);
        const updatedProfile = updateExecutorProfileAfterOrder(executorProfile, earnings);
        
        updateUser({
          rank: updatedProfile.rank,
          completedOrders: updatedProfile.completedOrders,
          totalRevenue: updatedProfile.totalRevenue,
          isPro: updatedProfile.isPro,
          proUnlockedAt: updatedProfile.proUnlockedAt
        });
        
        if (notificationsContext) {
          notificationsContext.addNotification({
            type: 'info',
            orderId: orderId,
            title: 'Доход начислен',
            message: `Вы заработали ${earnings.executorEarnings.toLocaleString()} ₽ за заказ #${orderId.slice(-6)}`
          });
          
          if (updatedProfile.rank !== executorProfile.rank) {
            notificationsContext.addNotification({
              type: 'info',
              orderId: orderId,
              title: 'Повышение звания!',
              message: `Поздравляем! Вы получили новое звание: ${updatedProfile.rank}`
            });
          }
        }
      }
    }
    
    if (notificationsContext && oldStatus !== status) {
      const priority = ['on-the-way', 'arrived', 'completed'].includes(status) ? 'high' : 'normal';
      
      notificationsContext.addNotification({
        type: 'status_change',
        orderId: orderId,
        newStatus: status,
        title: notificationTitles[status] || 'Статус заявки изменен',
        message: `Заявка #${orderId.slice(-6)} ${statusMessages[status] || 'обновлена'}`,
        priority: priority as any
      });
    }
  };

  const assignExecutor = async (orderId: string, electricianId: string, electricianName: string) => {
    const order = orders.find(o => o.id === orderId);
    
    setOrders(prev => 
      updateOrderInList(prev, orderId, { 
        assignedTo: electricianId, 
        assignedToName: electricianName 
      })
    );
    
    assignExecutorInApi(orderId, electricianId, electricianName).catch(err => 
      console.error('Failed to assign executor in DB:', err)
    );
    
    // Синхронизация с Google Calendar и Tasks для мастера
    // Синхронизация происходит на стороне мастера, когда он авторизуется в Google
    // Эта логика обрабатывается в useGoogleAutoSync
    
    if (notificationsContext && electricianId) {
      notificationsContext.addNotification({
        type: 'info',
        orderId: orderId,
        title: '👷 Исполнитель назначен',
        message: `На заявку #${orderId.slice(-6)} назначен мастер: ${electricianName}`,
        priority: 'high' as any
      });
    }

    // ВТОРОЕ SMS: Уведомление о назначении исполнителя
    if (order && order.phone) {
      const date = order.date || order.preferredDate;
      const time = order.time;
      
      if (date && time) {
        // Определяем временной интервал (если время указано как "10:00", делаем интервал 10:00-12:00)
        const timeStart = time;
        const timeEnd = calculateEndTime(time); // +2 часа от начала
        
        sendExecutorAssignedSMS(
          order.phone,
          orderId,
          date,
          timeStart,
          timeEnd
        ).catch(err =>
          console.error('SMS notification failed:', err)
        );
      }
    }
  };

  // Вспомогательная функция для расчета времени окончания (+2 часа)
  const calculateEndTime = (startTime: string): string => {
    const [hours, minutes] = startTime.split(':').map(Number);
    const endHours = (hours + 2) % 24;
    return `${endHours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  };

  const addPayment = (orderId: string, paymentData: Omit<Payment, 'id' | 'createdAt'>) => {
    setOrders(prev =>
      prev.map(order => {
        if (order.id !== orderId) return order;
        return addPaymentToOrder(order, paymentData);
      })
    );

    if (notificationsContext) {
      notificationsContext.addNotification({
        type: 'info',
        orderId: orderId,
        title: 'Платеж добавлен',
        message: `Платеж на сумму ${paymentData.amount.toLocaleString()} ₽ добавлен к заявке #${orderId.slice(-6)}`
      });
    }
  };

  const updatePaymentStatus = (orderId: string, paymentId: string, status: PaymentStatus) => {
    setOrders(prev =>
      prev.map(order => {
        if (order.id !== orderId) return order;
        return updatePaymentInOrder(order, paymentId, status);
      })
    );
  };

  const updateOrder = (updatedOrder: Order) => {
    setOrders(prev => 
      prev.map(order => order.id === updatedOrder.id ? updatedOrder : order)
    );
  };

  const markOrderAsViewed = (orderId: string, userId: string) => {
    setOrders(prev => 
      prev.map(order => {
        if (order.id !== orderId) return order;
        if (order.viewedBy?.includes(userId)) return order;
        return {
          ...order,
          viewedBy: [...(order.viewedBy || []), userId]
        };
      })
    );
  };

  const deleteOrder = (orderId: string, userId: string, userName?: string) => {
    setOrders(prev => 
      prev.map(order => {
        if (order.id !== orderId) return order;
        
        const historyEntry: import('@/types/electrical').OrderHistoryEntry = {
          id: `history-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          orderId,
          action: 'deleted',
          description: `Заказ удалён пользователем ${userName || userId}`,
          performedBy: userId,
          performedByName: userName,
          timestamp: Date.now()
        };
        
        return {
          ...order,
          status: 'deleted' as import('@/types/electrical').OrderStatus,
          deletedAt: Date.now(),
          deletedBy: userId,
          deletedByName: userName,
          history: [...(order.history || []), historyEntry]
        };
      })
    );
  };

  const restoreOrder = (orderId: string, userId: string, userName?: string) => {
    setOrders(prev => 
      prev.map(order => {
        if (order.id !== orderId) return order;
        
        const historyEntry: import('@/types/electrical').OrderHistoryEntry = {
          id: `history-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          orderId,
          action: 'restored',
          description: `Заказ восстановлен пользователем ${userName || userId}`,
          oldValue: 'deleted',
          newValue: 'pending',
          performedBy: userId,
          performedByName: userName,
          timestamp: Date.now()
        };
        
        return {
          ...order,
          status: 'pending',
          deletedAt: undefined,
          deletedBy: undefined,
          deletedByName: undefined,
          history: [...(order.history || []), historyEntry]
        };
      })
    );
  };

  // Функция для синхронизации всех заявок мастера с Google Calendar и Tasks
  const syncAllExecutorOrders = async (executorId: string): Promise<{ synced: number; errors: number }> => {
    const { googleAuth } = await import('@/lib/googleAuth');
    const { googleCalendar } = await import('@/lib/googleCalendar');
    const { googleTasks } = await import('@/lib/googleTasks');
    
    if (!googleAuth.isAuthenticated()) {
      throw new Error('Google не авторизован. Пожалуйста, подключите Google Calendar в настройках.');
    }

    let synced = 0;
    let errors = 0;

    // Находим все заявки мастера
    const executorOrders = orders.filter(order => 
      order.assignedTo === executorId || order.assignedExecutors?.some(ex => ex.id === executorId)
    );

    for (const order of executorOrders) {
      try {
        // Синхронизируем с Google Calendar
        if (!order.googleCalendarEventId) {
          const calendarEvent = await googleCalendar.createEvent(order);
          if (calendarEvent) {
            setOrders(prev => 
              updateOrderInList(prev, order.id, { 
                googleCalendarEventId: calendarEvent.eventId 
              })
            );
            synced++;
          }
        }

        // Синхронизируем с Google Tasks
        if (!order.googleTaskId) {
          const taskId = await googleTasks.createTask(order);
          if (taskId) {
            setOrders(prev => 
              updateOrderInList(prev, order.id, { 
                googleTaskId: taskId 
              })
            );
            synced++;
          }
        }
      } catch (error) {
        console.error(`Ошибка синхронизации заявки ${order.id}:`, error);
        errors++;
      }
    }

    return { synced, errors };
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        updateOption,
        toggleAdditionalOption,
        clearCart,
        orders,
        createOrder,
        updateOrderStatus,
        updateOrder,
        assignExecutor,
        syncAllExecutorOrders,
        addPayment,
        updatePaymentStatus,
        markOrderAsViewed,
        deleteOrder,
        restoreOrder
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }
  return context;
}