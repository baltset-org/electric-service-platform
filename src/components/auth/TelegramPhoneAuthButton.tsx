import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import Icon from '@/components/ui/icon';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface TelegramPhoneAuthButtonProps {
  onSuccess?: () => void;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp: {
        initData: string;
        initDataUnsafe: any;
        ready: () => void;
        expand: () => void;
        close: () => void;
        requestContact: (callback: (contact: any) => void) => void;
        MainButton: {
          text: string;
          onClick: (callback: () => void) => void;
          show: () => void;
          hide: () => void;
          setText: (text: string) => void;
        };
      };
    };
  }
}

export default function TelegramPhoneAuthButton({ onSuccess }: TelegramPhoneAuthButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { loginWithTelegram } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (window.Telegram?.WebApp) {
      window.Telegram.WebApp.ready();
      window.Telegram.WebApp.expand();
    }
  }, []);

  const handleTelegramPhoneAuth = async () => {
    if (!window.Telegram?.WebApp) {
      // Если не в Telegram, открываем бота
      const BOT_USERNAME = 'baltset_bot'; // Имя бота в @BotFather
      window.open(`https://t.me/${BOT_USERNAME}?start=auth`, '_blank');
      toast({
        title: 'Откройте Telegram',
        description: 'Для авторизации перейдите в бота Telegram',
      });
      return;
    }

    setIsLoading(true);

    try {
      // Получаем данные пользователя из Telegram WebApp
      const webApp = window.Telegram.WebApp;
      const initData = webApp.initDataUnsafe;

      if (initData?.user) {
        // Если у нас есть данные пользователя, аутентифицируемся
        await authenticateWithTelegram(initData.user);
      } else {
        toast({
          title: 'Ошибка',
          description: 'Не удалось получить данные пользователя',
          variant: 'destructive'
        });
        setIsLoading(false);
      }
    } catch (error) {
      console.error('Telegram auth error:', error);
      toast({
        title: 'Ошибка',
        description: 'Не удалось войти через Telegram',
        variant: 'destructive'
      });
      setIsLoading(false);
    }
  };

  const authenticateWithTelegram = async (telegramUser: any) => {
    try {
      const API_BASE = import.meta.env.VITE_API_URL || '/api';

      // Получаем номер телефона из URL параметров (если был передан из бота)
      const urlParams = new URLSearchParams(window.location.search);
      const phoneFromUrl = urlParams.get('phone');

      const response = await fetch(`${API_BASE}/telegram-auth`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          phone_number: phoneFromUrl || '',
          telegram_id: telegramUser.id,
          first_name: telegramUser.first_name,
          last_name: telegramUser.last_name,
          username: telegramUser.username
        })
      });

      if (!response.ok) {
        throw new Error('Ошибка авторизации');
      }

      const data = await response.json();

      if (data.success && data.user) {
        const userName = data.user.name ||
                        `${telegramUser.first_name || ''} ${telegramUser.last_name || ''}`.trim() ||
                        'Пользователь';

        loginWithTelegram({
          uid: data.user.id || telegramUser.id?.toString() || Date.now().toString(),
          name: userName,
          phone: data.user.phone || phoneFromUrl || '',
          role: data.user.role || 'client',
          photoURL: telegramUser.photo_url
        });

        toast({
          title: 'Успешно!',
          description: `Добро пожаловать, ${userName}!`
        });

        // Очищаем URL параметры
        window.history.replaceState({}, document.title, window.location.pathname);

        onSuccess?.();
      } else {
        throw new Error(data.message || 'Ошибка авторизации');
      }
    } catch (error: any) {
      console.error('Auth error:', error);
      toast({
        title: 'Ошибка',
        description: error.message || 'Не удалось войти через Telegram',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      onClick={handleTelegramPhoneAuth}
      disabled={isLoading}
      className="w-full bg-gradient-to-r from-[#0088cc] to-[#006699] hover:from-[#006699] hover:to-[#005577] text-white"
    >
      <Icon name="Send" size={18} className="mr-2" />
      {isLoading ? 'Вход...' : 'Через Telegram'}
    </Button>
  );
}

