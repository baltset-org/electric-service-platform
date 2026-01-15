// Утилита для трекинга конверсий и аналитики

// Расширяем Window интерфейс для TypeScript
declare global {
  interface Window {
    ym?: (counterId: number, method: string, target: string, params?: any) => void;
    gtag?: (...args: any[]) => void;
    dataLayer?: any[];
    fbq?: (...args: any[]) => void;
    VK?: {
      Retargeting: {
        Init: (id: string) => void;
        Hit: () => void;
        Event: (id: string, params?: any) => void;
      };
    };
  }
}

// ID счетчиков
const YANDEX_METRIKA_ID = 106071902;

/**
 * Получить UTM параметры из URL
 */
export function getUTMParams(): Record<string, string> {
  const params = new URLSearchParams(window.location.search);
  const utmParams: Record<string, string> = {};
  
  const utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
  
  utmKeys.forEach(key => {
    const value = params.get(key);
    if (value) {
      utmParams[key] = value;
      // Сохраняем в localStorage для отслеживания на всех страницах
      sessionStorage.setItem(key, value);
    } else {
      // Восстанавливаем из sessionStorage если есть
      const saved = sessionStorage.getItem(key);
      if (saved) {
        utmParams[key] = saved;
      }
    }
  });
  
  return utmParams;
}

/**
 * Инициализация UTM трекинга при загрузке страницы
 */
export function initUTMTracking() {
  const utmParams = getUTMParams();
  
  if (Object.keys(utmParams).length > 0) {
    // Сохраняем UTM параметры в dataLayer для Google Tag Manager
    if (window.dataLayer) {
      window.dataLayer.push({
        event: 'utm_params',
        ...utmParams
      });
    }
    
    // Отправляем в Yandex.Metrika
    if (window.ym) {
      window.ym(YANDEX_METRIKA_ID, 'params', utmParams);
    }
  }
}

/**
 * Трекинг конверсий
 */
export function trackConversion(
  eventName: string,
  value?: number,
  additionalParams?: Record<string, any>
) {
  const utmParams = getUTMParams();
  const params = {
    ...utmParams,
    ...additionalParams,
    ...(value && { value, currency: 'RUB' })
  };

  // Yandex.Metrika - достижение цели
  if (window.ym) {
    window.ym(YANDEX_METRIKA_ID, 'reachGoal', eventName, params);
    
    // Также отправляем как событие для ecommerce
    if (value) {
      window.ym(YANDEX_METRIKA_ID, 'params', {
        event: eventName,
        value,
        currency: 'RUB',
        ...params
      });
    }
  }

  // Google Analytics через dataLayer
  if (window.dataLayer) {
    window.dataLayer.push({
      event: eventName,
      ...params
    });
  }

  // Google Analytics через gtag (если доступен)
  if (window.gtag) {
    window.gtag('event', eventName, {
      ...params
    });
  }

  // Facebook Pixel
  if (window.fbq) {
    window.fbq('track', eventName.toUpperCase().replace(/[^A-Z0-9]/g, '_'), {
      ...params
    });
  }

  // VK Retargeting
  if (window.VK?.Retargeting) {
    window.VK.Retargeting.Event(eventName, params);
  }

  console.log('📊 Conversion tracked:', eventName, params);
}

/**
 * Трекинг просмотра страницы
 */
export function trackPageView(pageName?: string) {
  const path = window.location.pathname;
  const fullPageName = pageName || path;
  const utmParams = getUTMParams();

  // Yandex.Metrika
  if (window.ym) {
    window.ym(YANDEX_METRIKA_ID, 'hit', fullPageName, {
      ...utmParams
    });
  }

  // Google Analytics
  if (window.gtag) {
    window.gtag('config', 'G-KWHR7H4Z', {
      page_path: path,
      page_title: document.title,
      ...utmParams
    });
  }

  // Facebook Pixel
  if (window.fbq) {
    window.fbq('track', 'PageView');
  }

  // VK Retargeting
  if (window.VK?.Retargeting) {
    window.VK.Retargeting.Hit();
  }

  console.log('📄 Page view tracked:', fullPageName, utmParams);
}

/**
 * Трекинг добавления в корзину
 */
export function trackAddToCart(productName: string, productId: string, price: number, quantity: number = 1) {
  const params = {
    item_name: productName,
    item_id: productId,
    price,
    quantity,
    currency: 'RUB'
  };

  trackConversion('add_to_cart', price * quantity, params);

  // Ecommerce tracking для Google Analytics
  if (window.gtag) {
    window.gtag('event', 'add_to_cart', {
      currency: 'RUB',
      value: price * quantity,
      items: [{
        item_id: productId,
        item_name: productName,
        price,
        quantity
      }]
    });
  }
}

/**
 * Трекинг начала оформления заказа
 */
export function trackBeginCheckout(totalValue: number, items: Array<{ name: string; id: string; price: number; quantity: number }>) {
  trackConversion('begin_checkout', totalValue, {
    items: items.map(item => `${item.name} x${item.quantity}`).join(', ')
  });

  // Ecommerce tracking
  if (window.gtag) {
    window.gtag('event', 'begin_checkout', {
      currency: 'RUB',
      value: totalValue,
      items: items.map(item => ({
        item_id: item.id,
        item_name: item.name,
        price: item.price,
        quantity: item.quantity
      }))
    });
  }
}

/**
 * Трекинг завершения заказа
 */
export function trackPurchase(
  orderId: string,
  totalValue: number,
  items: Array<{ name: string; id: string; price: number; quantity: number }>,
  promoCode?: string
) {
  trackConversion('purchase', totalValue, {
    order_id: orderId,
    promo_code: promoCode || '',
    items_count: items.length
  });

  // Ecommerce tracking
  if (window.gtag) {
    window.gtag('event', 'purchase', {
      transaction_id: orderId,
      value: totalValue,
      currency: 'RUB',
      items: items.map(item => ({
        item_id: item.id,
        item_name: item.name,
        price: item.price,
        quantity: item.quantity
      })),
      ...(promoCode && { coupon: promoCode })
    });
  }
}

/**
 * Трекинг применения промокода
 */
export function trackPromoCodeApplied(code: string, discount: number) {
  trackConversion('promo_code_applied', discount, {
    promo_code: code
  });
}

/**
 * Трекинг ввода телефона (лид)
 */
export function trackPhoneEntered(source: string = 'unknown') {
  trackConversion('phone_entered', 0, {
    lead_source: source
  });
}



