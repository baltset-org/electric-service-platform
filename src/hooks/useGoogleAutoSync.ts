import { useEffect } from 'react';
import { Order } from '@/types/electrical';
import { googleAuth } from '@/lib/googleAuth';
import { googleCalendar } from '@/lib/googleCalendar';
import { googleTasks } from '@/lib/googleTasks';
import { useAuth } from '@/contexts/AuthContext';
import { usePermissions } from './usePermissions';
import { useCart } from '@/contexts/CartContext';

export function useGoogleAutoSync(orders: Order[]) {
  const { isAuthenticated, user } = useAuth();
  const permissions = usePermissions();
  const { updateOrder } = useCart();

  useEffect(() => {
    if (!isAuthenticated || !googleAuth.isAuthenticated()) {
      return;
    }

    const syncOrders = async () => {
      for (const order of orders) {
        // Админы синхронизируют все заказы
        if (permissions.isAdmin && !order.googleCalendarEventId) {
          const event = await googleCalendar.createEvent(order);
          if (event) {
            updateOrder({ ...order, googleCalendarEventId: event.eventId });
            console.log(`✅ Заявка ${order.id} синхронизирована с Google Calendar`);
          }
        }

        // Мастера синхронизируют только свои заказы (назначенные или принятые)
        if (permissions.isExecutor && user && (order.assignedTo === user.id || order.assignedExecutors?.some(ex => ex.id === user.id))) {
          // Синхронизируем с Google Calendar
          if (!order.googleCalendarEventId) {
            const event = await googleCalendar.createEvent(order);
            if (event) {
              updateOrder({ ...order, googleCalendarEventId: event.eventId });
              console.log(`✅ Заявка ${order.id} синхронизирована с Google Calendar для мастера`);
            }
          }
          
          // Синхронизируем с Google Tasks
          if (!order.googleTaskId) {
            const taskId = await googleTasks.createTask(order);
            if (taskId) {
              updateOrder({ ...order, googleTaskId: taskId });
              console.log(`✅ Заявка ${order.id} синхронизирована с Google Tasks для мастера`);
            }
          }
        }
      }
    };

    syncOrders();
  }, [orders, isAuthenticated, permissions, user, updateOrder]);
}
