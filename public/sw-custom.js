// Service Worker для обработки push-уведомлений
// Этот файл копируется в dist при сборке и включается через importScripts

// Базовый URL сайта (будет использоваться как fallback)
const SITE_URL = 'https://electro39.ru';
const DEFAULT_URL = '/electrical';

// Обработка входящих push-уведомлений
self.addEventListener('push', (event) => {
  console.log('[SW] Push notification received:', event);

  let notificationData = {
    title: 'БАЛТСЕТЬ',
    body: 'Что-то помешало вам сделать задачу на БАЛТСЕТЬ. Продолжим?',
    icon: '/android-chrome-192x192.png',
    badge: '/favicon-32x32.png',
    tag: 'baltset-notification-' + Date.now(),
    requireInteraction: false,
    data: {
      url: DEFAULT_URL
    }
  };

  // Если сервер отправил данные
  if (event.data) {
    try {
      const data = event.data.json();
      // Объединяем данные, сохраняя url в data.url
      notificationData = {
        ...notificationData,
        ...data,
        data: {
          url: data.data?.url || data.url || data.actionUrl || DEFAULT_URL
        }
      };
    } catch (e) {
      console.error('[SW] Failed to parse push data:', e);
    }
  }

  // ВАЖНО: добавляем actions для Android/iOS
  const notificationOptions = {
    body: notificationData.body,
    icon: notificationData.icon,
    badge: notificationData.badge,
    tag: notificationData.tag,
    requireInteraction: notificationData.requireInteraction,
    data: notificationData.data,
    vibrate: [200, 100, 200],
    // Добавляем actions - кнопки в уведомлении
    actions: [
      {
        action: 'open',
        title: 'Открыть'
      }
    ],
    // Важно для iOS Safari
    renotify: true
  };

  event.waitUntil(
    self.registration.showNotification(notificationData.title, notificationOptions)
  );
});

// Обработка клика по уведомлению - КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ для iOS/Android
self.addEventListener('notificationclick', (event) => {
  console.log('[SW] Notification clicked:', event);
  console.log('[SW] Notification data:', event.notification.data);
  console.log('[SW] Action:', event.action);

  // Закрываем уведомление сразу
  event.notification.close();

  // Получаем URL из данных уведомления
  let urlToOpen = DEFAULT_URL;

  if (event.notification.data) {
    urlToOpen = event.notification.data.url || event.notification.data.actionUrl || DEFAULT_URL;
  }

  console.log('[SW] URL to open:', urlToOpen);

  // Формируем полный URL
  let fullUrl;
  try {
    if (urlToOpen.startsWith('http://') || urlToOpen.startsWith('https://')) {
      fullUrl = urlToOpen;
    } else {
      // Используем origin service worker или fallback на SITE_URL
      const baseUrl = self.location.origin || SITE_URL;
      fullUrl = new URL(urlToOpen, baseUrl).href;
    }
  } catch (e) {
    console.error('[SW] Error creating URL:', e);
    fullUrl = SITE_URL + (urlToOpen.startsWith('/') ? urlToOpen : '/' + urlToOpen);
  }

  console.log('[SW] Full URL:', fullUrl);

  // КРИТИЧНО: используем event.waitUntil для корректной работы на мобильных
  event.waitUntil(
    (async () => {
      try {
        // Пытаемся найти открытое окно сайта
        const windowClients = await clients.matchAll({
          type: 'window',
          includeUncontrolled: true
        });

        console.log('[SW] Found clients:', windowClients.length);

        // Ищем окно с нашим сайтом
        for (const client of windowClients) {
          try {
            const clientUrl = new URL(client.url);
            const swUrl = new URL(self.location.origin);

            // Проверяем origin
            if (clientUrl.origin === swUrl.origin ||
                clientUrl.hostname.includes('electro39') ||
                clientUrl.hostname.includes('baltset')) {
              console.log('[SW] Found matching client, focusing...');

              // Отправляем сообщение для навигации внутри приложения
              await client.postMessage({
                type: 'NAVIGATE_TO',
                url: urlToOpen
              });

              // Фокусируемся на окне
              if ('focus' in client) {
                await client.focus();
                console.log('[SW] Client focused');
                return;
              }
            }
          } catch (e) {
            console.warn('[SW] Error checking client:', e);
          }
        }

        // Если окно не найдено - открываем новое
        console.log('[SW] No matching client, opening new window:', fullUrl);

        // clients.openWindow - главный способ открытия на мобильных
        const newClient = await clients.openWindow(fullUrl);
        console.log('[SW] New window opened:', newClient);

      } catch (error) {
        console.error('[SW] Error handling notification click:', error);

        // Fallback: пробуем открыть окно напрямую
        try {
          await clients.openWindow(fullUrl);
        } catch (e) {
          console.error('[SW] Fallback openWindow failed:', e);
        }
      }
    })()
  );
});

// Обработка закрытия уведомления (свайп или dismiss)
self.addEventListener('notificationclose', (event) => {
  console.log('[SW] Notification closed (dismissed):', event);
});

// Активация service worker - важно для корректной работы
self.addEventListener('activate', (event) => {
  console.log('[SW] Service Worker activated');
  event.waitUntil(clients.claim());
});

// Установка service worker
self.addEventListener('install', (event) => {
  console.log('[SW] Service Worker installed');
  self.skipWaiting();
});
