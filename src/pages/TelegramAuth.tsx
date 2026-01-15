import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

export default function TelegramAuth() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { loginWithTelegram } = useAuth();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Проверка данных...');

  useEffect(() => {
    const token = searchParams.get('token');

    if (!token) {
      setStatus('error');
      setMessage('Токен не найден. Попробуйте войти снова через Telegram бота.');
      setTimeout(() => navigate('/'), 3000);
      return;
    }

    // Проверяем токен и авторизуем пользователя
    verifyToken(token);
  }, [searchParams, navigate, loginWithTelegram]);

  const verifyToken = async (token: string) => {
    try {
      const API_BASE = import.meta.env.VITE_API_URL || '/api';

      const response = await fetch(`${API_BASE}/verify-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ token })
      });

      if (!response.ok) {
        throw new Error('Токен недействителен или истёк');
      }

      const data = await response.json();

      if (data.success && data.user) {
        // Логиним пользователя
        loginWithTelegram({
          uid: data.user.id || data.user.telegram_id?.toString() || Date.now().toString(),
          name: data.user.name || 'Пользователь Telegram',
          phone: data.user.phone || '',
          role: data.user.role || 'client',
          photoURL: data.user.photo_url
        });

        setStatus('success');
        setMessage('✅ Вход выполнен успешно!');

        // Перенаправляем на главную через 1 секунду
        setTimeout(() => navigate('/home'), 1000);
      } else {
        throw new Error('Не удалось получить данные пользователя');
      }
    } catch (error: any) {
      console.error('Token verification error:', error);
      setStatus('error');
      setMessage(error.message || 'Ошибка авторизации. Попробуйте войти снова через Telegram бота.');
      setTimeout(() => navigate('/'), 3000);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-md w-full mx-4">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="flex flex-col items-center text-center">
            {status === 'loading' && (
              <>
                <Loader2 className="h-16 w-16 text-blue-500 animate-spin mb-4" />
                <h2 className="text-2xl font-bold text-gray-800 mb-2">
                  Авторизация...
                </h2>
                <p className="text-gray-600">{message}</p>
              </>
            )}

            {status === 'success' && (
              <>
                <div className="h-16 w-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                  <svg className="h-8 w-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-800 mb-2">
                  Успешно!
                </h2>
                <p className="text-gray-600">{message}</p>
                <p className="text-sm text-gray-500 mt-2">Перенаправление...</p>
              </>
            )}

            {status === 'error' && (
              <>
                <div className="h-16 w-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                  <svg className="h-8 w-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-800 mb-2">
                  Ошибка
                </h2>
                <p className="text-gray-600">{message}</p>
                <p className="text-sm text-gray-500 mt-2">Возврат на главную...</p>
              </>
            )}
          </div>
        </div>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            Авторизация через Telegram бота
          </p>
          <p className="text-xs text-gray-500 mt-1">
            @baltset_bot
          </p>
        </div>
      </div>
    </div>
  );
}
