// Система Push-уведомлений для брошенных корзин

const VAPID_PUBLIC_KEY = 'BMxVzFKYkJR5zzJ1PzLCH9YqP1VzrYNkQHCF5q3nLVpW6qHRqPTz7cHH7KqL1z0YpVzPzL7'; // Замените на свой VAPID ключ

export interface PushSubscriptionData {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

/**
 * Запрос разрешения на push-уведомления
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!('Notification' in window)) {
    console.warn('Push-уведомления не поддерживаются');
    return 'denied';
  }

  if (Notification.permission === 'granted') {
    return 'granted';
  }

  // НЕ запрашиваем разрешение автоматически - только если уже было предоставлено
  // Запрос разрешения должен происходить только по действию пользователя
  return Notification.permission;
}

/**
 * Подписка на push-уведомления
 */
export async function subscribeToPushNotifications(): Promise<PushSubscriptionData | null> {
  try {
    // Проверяем разрешение БЕЗ запроса (только если уже предоставлено)
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      console.log('Разрешение на уведомления не предоставлено');
      return null;
    }

    const registration = await navigator.serviceWorker.ready;
    
    // Проверяем существующую подписку
    let subscription = await registration.pushManager.getSubscription();
    
    if (!subscription) {
      // Создаем новую подписку
      const keyArray = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: keyArray as BufferSource
      });
    }

    const subscriptionData: PushSubscriptionData = {
      endpoint: subscription.endpoint,
      keys: {
        p256dh: arrayBufferToBase64(subscription.getKey('p256dh')!),
        auth: arrayBufferToBase64(subscription.getKey('auth')!)
      }
    };

    // Сохраняем подписку в localStorage
    localStorage.setItem('push-subscription', JSON.stringify(subscriptionData));

    return subscriptionData;
  } catch (error) {
    console.error('Ошибка подписки на push-уведомления:', error);
    return null;
  }
}

/**
 * Отписка от push-уведомлений
 */
export async function unsubscribeFromPushNotifications(): Promise<boolean> {
  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    
    if (subscription) {
      await subscription.unsubscribe();
      localStorage.removeItem('push-subscription');
      return true;
    }
    
    return false;
  } catch (error) {
    console.error('Ошибка отписки от push-уведомлений:', error);
    return false;
  }
}

/**
 * Отправка локального уведомления (для тестирования)
 */
export async function showLocalNotification(title: string, options?: any) {
  if (!('Notification' in window)) {
    console.warn('Уведомления не поддерживаются');
    return;
  }

  const permission = await requestNotificationPermission();
  
  if (permission === 'granted') {
    const registration = await navigator.serviceWorker.ready;
    
    await registration.showNotification(title, {
      icon: '/android-chrome-192x192.png',
      badge: '/favicon-32x32.png',
      vibrate: [200, 100, 200],
      tag: 'abandoned-cart',
      requireInteraction: false,
      data: {
        url: '/cart',
        ...options?.data
      },
      ...options
    });
  }
}

/**
 * Получение настроек уведомлений из localStorage
 */
function getNotificationConfig(): { title: string; message: string; delayMinutes: number; imageUrl?: string; actionUrl?: string } | null {
  try {
    const stored = localStorage.getItem('notification-configs');
    if (stored) {
      const configs: Array<{ id: string; title: string; message: string; delayMinutes: number; enabled: boolean; imageUrl?: string; actionUrl?: string }> = JSON.parse(stored);
      // Берем первое активное уведомление или первое по умолчанию
      const activeConfig = configs.find(c => c.enabled) || configs[0];
      if (activeConfig) {
        return {
          title: activeConfig.title,
          message: activeConfig.message,
          delayMinutes: activeConfig.delayMinutes,
          imageUrl: activeConfig.imageUrl,
          actionUrl: activeConfig.actionUrl || '/electrical'
        };
      }
    }
  } catch (e) {
    console.error('Failed to load notification config:', e);
  }
  // Дефолтные настройки
  return {
    title: 'Здравствуйте!',
    message: 'Ваш список задач сохранён на baltset39.ru 😊 Продолжите оформление — когда будет удобно!',
    delayMinutes: 60,
    actionUrl: '/electrical'
  };
}

/**
 * Отправка уведомления о брошенной корзине
 */
export async function sendAbandonedCartNotification(itemCount: number) {
  const config = getNotificationConfig();
  if (!config) return;
  
  await showLocalNotification(config.title, {
    body: config.message,
    icon: config.imageUrl || '/android-chrome-192x192.png',
    image: config.imageUrl, // Большая картинка для уведомления
    badge: '/favicon-32x32.png',
    tag: 'abandoned-cart',
    requireInteraction: false,
    data: {
      url: config.actionUrl || '/electrical'
    }
  });
}

/**
 * Установка таймера для уведомления о брошенной корзине
 */
export function setupAbandonedCartTimer(itemCount: number, delayMinutes?: number) {
  // Если delayMinutes не указан, берем из настроек
  if (delayMinutes === undefined) {
    const config = getNotificationConfig();
    delayMinutes = config?.delayMinutes || 60;
  }
  // Очищаем предыдущий таймер
  const existingTimer = localStorage.getItem('abandoned-cart-timer');
  if (existingTimer) {
    clearTimeout(Number(existingTimer));
  }

  // Устанавливаем новый таймер (10 минут по умолчанию)
  const timerId = setTimeout(async () => {
    // Проверяем, что корзина все еще не пуста
    const cart = localStorage.getItem('electrical-cart');
    if (cart) {
      const cartData = JSON.parse(cart);
      if (cartData.length > 0) {
        await sendAbandonedCartNotification(cartData.length);
      }
    }
    localStorage.removeItem('abandoned-cart-timer');
  }, delayMinutes * 60 * 1000); // Конвертируем минуты в миллисекунды

  // Сохраняем ID таймера
  localStorage.setItem('abandoned-cart-timer', timerId.toString());
  
  // Сохраняем время последнего обновления корзины
  localStorage.setItem('cart-last-update', Date.now().toString());
}

/**
 * Отмена таймера уведомления о брошенной корзине
 */
export function cancelAbandonedCartTimer() {
  const timerId = localStorage.getItem('abandoned-cart-timer');
  if (timerId) {
    clearTimeout(Number(timerId));
    localStorage.removeItem('abandoned-cart-timer');
  }
  localStorage.removeItem('cart-last-update');
}

// Вспомогательные функции

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}
