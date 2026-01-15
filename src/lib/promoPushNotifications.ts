// Утилиты для отправки push-уведомлений о промокодах

import { shouldSendPushNotification, getActivePromoCodesWithTimer } from './promoTimerUtils';
import type { PromoCode } from '@/types/promocode';

// Хранилище для отслеживания отправленных уведомлений (чтобы не отправлять повторно)
const sentNotifications = new Map<string, number>(); // promoCodeId -> timestamp

/**
 * Проверяет и отправляет push-уведомления для промокодов
 */
export async function checkAndSendPromoPushNotifications(): Promise<void> {
  try {
    const activePromoCodes = await getActivePromoCodesWithTimer();
    
    for (const promoCode of activePromoCodes) {
      if (shouldSendPushNotification(promoCode)) {
        // Проверяем, не отправляли ли мы уже уведомление для этого промокода сегодня
        const notificationKey = `promo-${promoCode.id}`;
        const lastSent = sentNotifications.get(notificationKey);
        const now = Date.now();
        const oneDay = 24 * 60 * 60 * 1000;
        
        // Отправляем только если не отправляли за последние 24 часа
        if (!lastSent || (now - lastSent) > oneDay) {
          await sendPromoPushNotification(promoCode);
          sentNotifications.set(notificationKey, now);
        }
      }
    }
  } catch (error) {
    console.error('Error checking and sending promo push notifications:', error);
  }
}

/**
 * Отправляет push-уведомление о промокоде
 */
async function sendPromoPushNotification(promoCode: PromoCode): Promise<void> {
  if (!promoCode.push_notification_message) {
    return;
  }

  // Проверяем, разрешены ли уведомления
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      const notification = new Notification('🎁 Специальное предложение!', {
        body: promoCode.push_notification_message,
        icon: '/icon.png',
        badge: '/badge.png',
        tag: `promo-${promoCode.id}`, // Тег для предотвращения дублирования
        requireInteraction: false,
      });

      // При клике на уведомление открываем сайт
      notification.onclick = () => {
        window.focus();
        notification.close();
      };

      // Автоматически закрываем уведомление через 5 секунд
      setTimeout(() => {
        notification.close();
      }, 5000);
    } catch (error) {
      console.error('Error sending push notification:', error);
    }
  } else if ('Notification' in window && Notification.permission === 'default') {
    // Запрашиваем разрешение, если еще не запрашивали
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        // Повторно пытаемся отправить уведомление
        await sendPromoPushNotification(promoCode);
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
    }
  }
}

/**
 * Инициализирует периодическую проверку и отправку push-уведомлений
 */
export function initPromoPushNotifications(): () => void {
  // Проверяем каждые 5 минут
  const intervalId = setInterval(() => {
    checkAndSendPromoPushNotifications();
  }, 5 * 60 * 1000);

  // Проверяем сразу при инициализации
  checkAndSendPromoPushNotifications();

  // Возвращаем функцию очистки
  return () => clearInterval(intervalId);
}

