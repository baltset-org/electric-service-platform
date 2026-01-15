/**
 * WebSocket клиент для получения уведомлений в реальном времени
 * Используется для отправки уведомлений мастерам о новых заказах
 */

export interface WebSocketMessage {
  type: 'new_order' | 'order_update' | 'status_change' | 'executor_assigned';
  data: any;
}

export class WebSocketClient {
  private ws: WebSocket | null = null;
  private reconnectInterval: number = 3000; // 3 секунды
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 10;
  private url: string;
  private onMessageCallback: ((message: WebSocketMessage) => void) | null = null;
  private onConnectCallback: (() => void) | null = null;
  private onDisconnectCallback: (() => void) | null = null;

  constructor(url: string) {
    this.url = url;
  }

  connect() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return; // Уже подключен
    }

    try {
      this.ws = new WebSocket(this.url);

      this.ws.onopen = () => {
        console.log('WebSocket подключен');
        this.reconnectAttempts = 0;
        if (this.onConnectCallback) {
          this.onConnectCallback();
        }
      };

      this.ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          if (this.onMessageCallback) {
            this.onMessageCallback(message);
          }
        } catch (error) {
          console.error('Ошибка парсинга сообщения WebSocket:', error);
        }
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket ошибка:', error);
      };

      this.ws.onclose = () => {
        console.log('WebSocket отключен');
        if (this.onDisconnectCallback) {
          this.onDisconnectCallback();
        }
        
        // Попытка переподключения
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
          this.reconnectAttempts++;
          setTimeout(() => {
            console.log(`Попытка переподключения ${this.reconnectAttempts}...`);
            this.connect();
          }, this.reconnectInterval);
        }
      };
    } catch (error) {
      console.error('Ошибка подключения WebSocket:', error);
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  send(message: WebSocketMessage) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      console.warn('WebSocket не подключен, сообщение не отправлено');
    }
  }

  onMessage(callback: (message: WebSocketMessage) => void) {
    this.onMessageCallback = callback;
  }

  onConnect(callback: () => void) {
    this.onConnectCallback = callback;
  }

  onDisconnect(callback: () => void) {
    this.onDisconnectCallback = callback;
  }

  isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }
}

// Создаём глобальный экземпляр WebSocket клиента
// URL должен быть настроен в переменных окружения
const WS_URL = import.meta.env.VITE_WS_URL || 'wss://electro39.ru/ws';

export const wsClient = new WebSocketClient(WS_URL);

