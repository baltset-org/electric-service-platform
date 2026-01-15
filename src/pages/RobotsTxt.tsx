import { useEffect } from 'react';

/**
 * Динамический robots.txt
 * Если физический файл robots.txt существует в public/, он имеет приоритет
 */
export default function RobotsTxt() {
  useEffect(() => {
    // Генерируем содержимое robots.txt динамически
    const robotsContent = `User-agent: *
Allow: /

# Блокируем служебные страницы
Disallow: /seo-builder
Disallow: /admin-panel
Disallow: /admin
Disallow: /executor-profile
Disallow: /executor-profile-settings
Disallow: /google-callback
Disallow: /auth
Disallow: /login
Disallow: /role-select

# Разрешаем индексирование всех SEO страниц
Allow: /
Allow: /*

# Sitemap
Sitemap: ${window.location.origin}/sitemap.xml
`;

    // Проверяем, существует ли физический файл
    fetch('/robots.txt', { method: 'HEAD' })
      .then(() => {
        // Файл существует, не перезаписываем
        console.log('Physical robots.txt exists, using it instead');
      })
      .catch(() => {
        // Файла нет, устанавливаем динамический
        const blob = new Blob([robotsContent], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        // Сохраняем для использования через fetch
        (window as any).__robotsTxtContent = robotsContent;
      });
  }, []);

  return null;
}

