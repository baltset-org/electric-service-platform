/**
 * Утилиты для автоматической обработки SEO контента
 * Применяют изменения динамически при отображении, не изменяя сохранённый контент
 */

/**
 * Автоматически добавляет rel="nofollow" для внешних ссылок
 */
export function addNofollowToExternalLinks(html: string, baseUrl: string = window.location.origin): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  
  const links = doc.querySelectorAll('a[href]');
  links.forEach((link) => {
    const href = link.getAttribute('href');
    if (!href) return;
    
    try {
      // Проверяем, является ли ссылка внешней
      const url = new URL(href, baseUrl);
      const currentOrigin = new URL(baseUrl).origin;
      
      if (url.origin !== currentOrigin && !link.hasAttribute('rel')) {
        link.setAttribute('rel', 'nofollow');
      } else if (url.origin !== currentOrigin && link.getAttribute('rel') && !link.getAttribute('rel')?.includes('nofollow')) {
        link.setAttribute('rel', `${link.getAttribute('rel')} nofollow`);
      }
    } catch (e) {
      // Если не удалось распарсить URL, считаем внешней
      if (!link.hasAttribute('rel')) {
        link.setAttribute('rel', 'nofollow');
      }
    }
  });
  
  return doc.body.innerHTML;
}

/**
 * Автоматически добавляет rel="nofollow" для ссылок на внешние изображения
 */
export function addNofollowToExternalImageLinks(html: string, baseUrl: string = window.location.origin): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  
  const images = doc.querySelectorAll('img[src]');
  images.forEach((img) => {
    const src = img.getAttribute('src');
    if (!src) return;
    
    try {
      // Проверяем, является ли изображение внешним
      const url = new URL(src, baseUrl);
      const currentOrigin = new URL(baseUrl).origin;
      
      // Если изображение внешнее, ищем родительскую ссылку
      if (url.origin !== currentOrigin) {
        const parentLink = img.closest('a');
        if (parentLink) {
          if (!parentLink.hasAttribute('rel')) {
            parentLink.setAttribute('rel', 'nofollow');
          } else if (!parentLink.getAttribute('rel')?.includes('nofollow')) {
            parentLink.setAttribute('rel', `${parentLink.getAttribute('rel')} nofollow`);
          }
        }
      }
    } catch (e) {
      // Игнорируем ошибки парсинга
    }
  });
  
  return doc.body.innerHTML;
}

/**
 * Автоматически добавляет alt атрибуты для изображений без alt
 * Формат: "%title%" где title - заголовок страницы
 */
export function addAltToImages(html: string, pageTitle: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  
  const images = doc.querySelectorAll('img');
  images.forEach((img) => {
    if (!img.hasAttribute('alt') || !img.getAttribute('alt')) {
      img.setAttribute('alt', pageTitle);
    }
  });
  
  return doc.body.innerHTML;
}

/**
 * Автоматически добавляет title атрибуты для изображений без title
 */
export function addTitleToImages(html: string, pageTitle: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  
  const images = doc.querySelectorAll('img');
  images.forEach((img) => {
    if (!img.hasAttribute('title') || !img.getAttribute('title')) {
      img.setAttribute('title', pageTitle);
    }
  });
  
  return doc.body.innerHTML;
}

/**
 * Автоматически добавляет подписи к изображениям без подписи
 */
export function addCaptionsToImages(html: string, pageTitle: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  
  const images = doc.querySelectorAll('img');
  images.forEach((img) => {
    // Проверяем, есть ли уже подпись (обычно в <figure><img><figcaption>)
    const figure = img.closest('figure');
    if (figure) {
      const figcaption = figure.querySelector('figcaption');
      if (!figcaption) {
        const caption = doc.createElement('figcaption');
        caption.textContent = pageTitle;
        figure.appendChild(caption);
      }
    } else {
      // Если изображение не в <figure>, оборачиваем в <figure> с подписью
      const figure = doc.createElement('figure');
      const figcaption = doc.createElement('figcaption');
      figcaption.textContent = pageTitle;
      figcaption.className = 'text-sm text-gray-600 text-center mt-2 italic';
      
      img.parentNode?.insertBefore(figure, img);
      figure.appendChild(img.cloneNode(true));
      figure.appendChild(figcaption);
      img.remove();
    }
  });
  
  return doc.body.innerHTML;
}

/**
 * Комплексная обработка контента для SEO
 */
export function processSeoContent(html: string, pageTitle: string, baseUrl: string = window.location.origin): string {
  let processed = html;
  
  // 1. Добавляем nofollow для внешних ссылок
  processed = addNofollowToExternalLinks(processed, baseUrl);
  
  // 2. Добавляем nofollow для ссылок на внешние изображения
  processed = addNofollowToExternalImageLinks(processed, baseUrl);
  
  // 3. Добавляем alt атрибуты
  processed = addAltToImages(processed, pageTitle);
  
  // 4. Добавляем title атрибуты
  processed = addTitleToImages(processed, pageTitle);
  
  // 5. Добавляем подписи к изображениям
  processed = addCaptionsToImages(processed, pageTitle);
  
  return processed;
}

