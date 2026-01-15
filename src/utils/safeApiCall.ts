import { toast } from '@/hooks/use-toast';

export interface SafeApiCallOptions {
  retries?: number;
  delay?: number;
  showErrorToast?: boolean;
  errorMessage?: string;
  timeout?: number;
  silent?: boolean; // Не логировать ошибки (для опциональных API)
}

/**
 * Определяет тип ошибки для лучшей диагностики
 */
export function getErrorType(error: any): 'network' | 'timeout' | 'server' | 'client' | 'unknown' {
  if (!error) return 'unknown';
  
  // Таймаут
  if (error instanceof Error && error.message === 'Request timeout') {
    return 'timeout';
  }
  
  // Сетевые ошибки
  if (error instanceof TypeError && (
    error.message.includes('fetch') ||
    error.message.includes('network') ||
    error.message.includes('Failed to fetch') ||
    error.message.includes('Load failed')
  )) {
    return 'network';
  }
  
  // Ошибки сервера (5xx)
  if (error instanceof Error && error.message.includes('status: 5')) {
    return 'server';
  }
  
  // Ошибки клиента (4xx)
  if (error instanceof Error && error.message.includes('status: 4')) {
    return 'client';
  }
  
  return 'unknown';
}

/**
 * Безопасный вызов API с автоматическими повторными попытками и обработкой ошибок
 */
export async function safeApiCall<T>(
  apiCall: () => Promise<T>,
  options: SafeApiCallOptions = {}
): Promise<T | null> {
  const {
    retries = 3,
    delay = 1000,
    showErrorToast = true,
    errorMessage = 'Не удалось выполнить операцию. Попробуйте позже.',
    timeout = 10000, // 10 секунд по умолчанию
    silent = false // По умолчанию логируем ошибки
  } = options;

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      // Создаем промис с таймаутом
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Request timeout')), timeout);
      });

      const result = await Promise.race([apiCall(), timeoutPromise]);
      return result;
    } catch (error: any) {
      const isLastAttempt = attempt === retries - 1;
      
      // Определяем тип ошибки для лучшей диагностики
      const errorType = getErrorType(error);
      const isNetworkError = errorType === 'network';
      const isTimeoutError = errorType === 'timeout';
      const isServerError = errorType === 'server';
      
      // Логируем ошибку с деталями (если не silent)
      if (!silent && (process.env.NODE_ENV === 'development' || isLastAttempt)) {
        const errorDetails = {
          attempt: attempt + 1,
          totalAttempts: retries,
          errorType,
          error: error instanceof Error ? error.message : String(error),
          stack: error instanceof Error ? error.stack : undefined
        };
        
        if (isLastAttempt) {
          console.error(`[safeApiCall] Все попытки исчерпаны:`, errorDetails);
        } else {
          console.warn(`[safeApiCall] Попытка ${attempt + 1}/${retries} не удалась:`, errorDetails);
        }
      }

      // Для сетевых ошибок и таймаутов не показываем toast на каждой попытке
      if (isLastAttempt) {
        // Последняя попытка не удалась
        if (showErrorToast) {
          let finalErrorMessage = errorMessage;
          
          // Улучшаем сообщение об ошибке в зависимости от типа
          if (isNetworkError) {
            finalErrorMessage = 'Не удалось подключиться к серверу. Проверьте подключение к интернету.';
          } else if (isTimeoutError) {
            finalErrorMessage = 'Превышено время ожидания ответа от сервера.';
          } else if (isServerError) {
            finalErrorMessage = 'Сервер временно недоступен. Попробуйте позже.';
          }
          
          toast({
            title: 'Ошибка',
            description: finalErrorMessage,
            variant: 'destructive',
            duration: 5000
          });
        }
        return null;
      }

      // Ждем перед следующей попыткой (экспоненциальная задержка)
      // Для сетевых ошибок увеличиваем задержку
      const baseWaitTime = delay * Math.pow(2, attempt);
      const waitTime = isNetworkError ? baseWaitTime * 1.5 : baseWaitTime;
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }

  return null;
}

/**
 * Безопасный fetch с автоматическими повторными попытками
 */
export async function safeFetch(
  url: string,
  options: RequestInit = {},
  apiOptions: SafeApiCallOptions = {}
): Promise<Response | null> {
  // Проверка валидности URL
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    console.error('Invalid URL:', url);
    if (apiOptions.showErrorToast !== false) {
      toast({
        title: 'Ошибка',
        description: 'Некорректный URL запроса',
        variant: 'destructive'
      });
    }
    return null;
  }

  return safeApiCall(
    async () => {
      const response = await fetch(url, options);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return response;
    },
    apiOptions
  );
}

/**
 * Безопасный fetch с парсингом JSON
 */
export async function safeFetchJson<T>(
  url: string,
  options: RequestInit = {},
  apiOptions: SafeApiCallOptions = {}
): Promise<T | null> {
  const response = await safeFetch(url, options, apiOptions);
  
  if (!response) {
    return null;
  }

  try {
    const data = await response.json();
    return data as T;
  } catch (error) {
    console.error('Error parsing JSON response:', error);
    if (apiOptions.showErrorToast !== false) {
      toast({
        title: 'Ошибка',
        description: 'Не удалось обработать ответ сервера',
        variant: 'destructive'
      });
    }
    return null;
  }
}

/**
 * Безопасный вызов API с обработкой сетевых ошибок
 */
export async function safeApiCallWithNetworkHandling<T>(
  apiCall: () => Promise<T>,
  options: SafeApiCallOptions = {}
): Promise<T | null> {
  try {
    return await safeApiCall(apiCall, options);
  } catch (error) {
    // Обработка специфичных типов ошибок
    if (error instanceof TypeError && error.message.includes('fetch')) {
      // Сетевая ошибка
      if (options.showErrorToast !== false) {
        toast({
          title: 'Ошибка сети',
          description: 'Проверьте подключение к интернету',
          variant: 'destructive'
        });
      }
    } else if (error instanceof Error && error.message === 'Request timeout') {
      // Таймаут
      if (options.showErrorToast !== false) {
        toast({
          title: 'Превышено время ожидания',
          description: 'Сервер не отвечает. Попробуйте позже.',
          variant: 'destructive'
        });
      }
    }
    
    return null;
  }
}

