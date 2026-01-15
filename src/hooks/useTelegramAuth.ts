import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

/**
 * Хук для автоматической аутентификации через Telegram Web App
 * Проверяет наличие Telegram WebApp и автоматически входит в систему
 */
export function useTelegramAuth() {
  const { loginWithTelegram, isAuthenticated } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    // Если уже авторизован, ничего не делаем
    if (isAuthenticated) return;

    // Проверяем, запущено ли приложение в Telegram WebApp
    if (window.Telegram?.WebApp) {
      const webApp = window.Telegram.WebApp;
      webApp.ready();
      webApp.expand();

      const initData = webApp.initDataUnsafe;

      // Если есть данные пользователя, автоматически входим
      if (initData?.user) {
        handleTelegramAutoAuth(initData.user);
      }
    }

    // Проверяем URL параметры для авторизации из бота
    const urlParams = new URLSearchParams(window.location.search);
    const tgId = urlParams.get('tg_id');
    const tgFirstName = urlParams.get('tg_first_name');
    const tgLastName = urlParams.get('tg_last_name');
    const tgUsername = urlParams.get('tg_username');
    const phone = urlParams.get('phone');

    // Если есть tg_id в URL - это вход из бота
    if (tgId) {
      const telegramUser = {
        id: parseInt(tgId),
        first_name: tgFirstName || '',
        last_name: tgLastName || '',
        username: tgUsername || ''
      };
      handleTelegramAutoAuth(telegramUser, phone);
    }
  }, [isAuthenticated]);

  const handleTelegramAutoAuth = async (telegramUser: any, phoneNumber?: string | null) => {
    try {
      const API_BASE = import.meta.env.VITE_API_URL || '/api';

      const response = await fetch(`${API_BASE}/telegram-auth`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          phone_number: phoneNumber || '',
          telegram_id: telegramUser.id,
          first_name: telegramUser.first_name,
          last_name: telegramUser.last_name,
          username: telegramUser.username
        })
      });

      if (response.ok) {
        const data = await response.json();

        if (data.success && data.user) {
          const userName = data.user.name ||
                          `${telegramUser.first_name || ''} ${telegramUser.last_name || ''}`.trim() ||
                          'Пользователь';

          loginWithTelegram({
            uid: data.user.id || telegramUser.id?.toString() || Date.now().toString(),
            name: userName,
            phone: data.user.phone || phoneNumber || '',
            role: data.user.role || 'client',
            photoURL: telegramUser.photo_url
          });

          // Очищаем URL параметры
          window.history.replaceState({}, document.title, window.location.pathname);

          console.log('✅ Auto-authenticated via Telegram');
        }
      }
    } catch (error) {
      console.error('Telegram auto-auth error:', error);
    }
  };

  const handleFallbackAuth = async (phone: string, telegramId: string) => {
    try {
      const API_BASE = import.meta.env.VITE_API_URL || '/api';

      const response = await fetch(`${API_BASE}/telegram-auth`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          phone_number: phone,
          telegram_id: parseInt(telegramId)
        })
      });

      if (response.ok) {
        const data = await response.json();

        if (data.success && data.user) {
          loginWithTelegram({
            uid: data.user.id || telegramId,
            name: data.user.name || 'Пользователь',
            phone: data.user.phone || phone,
            role: data.user.role || 'client',
            photoURL: undefined
          });

          // Очищаем URL параметры
          window.history.replaceState({}, document.title, window.location.pathname);

          console.log('✅ Fallback authentication successful');
        }
      }
    } catch (error) {
      console.error('Fallback auth error:', error);
    }
  };
}
