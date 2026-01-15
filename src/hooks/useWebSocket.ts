import { useEffect, useRef } from 'react';
import { wsClient, WebSocketMessage } from '@/lib/websocket';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

/**
 * Хук для работы с WebSocket уведомлениями
 * Автоматически подключается для мастеров и получает уведомления о новых заказах
 */
export function useWebSocket() {
  const { user } = useAuth();
  const isExecutor = user?.role === 'electrician' || user?.role === 'executor';

  useEffect(() => {
    if (!isExecutor) {
      return; // Подключаемся только для мастеров
    }

    // Обработчик сообщений
    const handleMessage = (message: WebSocketMessage) => {
      switch (message.type) {
        case 'new_order':
          toast({
            title: "Новый заказ",
            description: `Получен новый заказ #${message.data.orderId || 'N/A'}`,
            duration: 5000,
          });
          break;
        case 'order_update':
          toast({
            title: "Обновление заказа",
            description: `Заказ #${message.data.orderId || 'N/A'} обновлён`,
            duration: 3000,
          });
          break;
        case 'status_change':
          toast({
            title: "Изменение статуса",
            description: `Статус заказа #${message.data.orderId || 'N/A'}: ${message.data.status || 'обновлён'}`,
            duration: 3000,
          });
          break;
        case 'executor_assigned':
          if (message.data.executorId === user?.id) {
            toast({
              title: "Заказ назначен",
              description: `Вам назначен заказ #${message.data.orderId || 'N/A'}`,
              duration: 5000,
            });
          }
          break;
      }
    };

    wsClient.onMessage(handleMessage);
    wsClient.onConnect(() => {
      console.log('WebSocket подключен для мастера');
    });
    wsClient.onDisconnect(() => {
      console.log('WebSocket отключен');
    });

    // Подключаемся
    wsClient.connect();

    // Отключаемся при размонтировании
    return () => {
      wsClient.disconnect();
    };
  }, [isExecutor, user?.id]);
}

