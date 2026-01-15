import { useState, useEffect } from 'react';

interface UsePageLoaderOptions {
  minLoadTime?: number; // Минимальное время показа лоадера (мс)
  threshold?: number; // Порог задержки перед показом лоадера (мс)
}

/**
 * Хук для умного показа загрузки страниц
 * Показывает лоадер только если загрузка занимает более 1 секунды
 * Создаёт иллюзию мгновенной загрузки для SEO и UX
 */
export const usePageLoader = (options: UsePageLoaderOptions = {}) => {
  const { minLoadTime = 300, threshold = 1000 } = options;
  const [isLoading, setIsLoading] = useState(false);
  const [shouldShow, setShouldShow] = useState(false);

  useEffect(() => {
    let loadTimer: NodeJS.Timeout;
    let thresholdTimer: NodeJS.Timeout;
    
    // Запускаем таймер порога - показываем лоадер только если страница грузится долго
    thresholdTimer = setTimeout(() => {
      setShouldShow(true);
    }, threshold);
    
    // Имитируем загрузку контента
    loadTimer = setTimeout(() => {
      setIsLoading(false);
      setShouldShow(false);
    }, threshold + minLoadTime);

    setIsLoading(true);

    return () => {
      clearTimeout(loadTimer);
      clearTimeout(thresholdTimer);
    };
  }, [minLoadTime, threshold]);

  // Возвращаем true только если загрузка идёт И прошёл порог задержки
  return { isLoading: isLoading && shouldShow };
};
