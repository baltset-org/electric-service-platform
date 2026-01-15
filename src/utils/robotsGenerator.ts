/**
 * Динамический генератор robots.txt
 * Если фактический robots.txt присутствует в корневой папке сайта,
 * эта опция не вступит в силу, и можно будет редактировать файл напрямую или удалить его при необходимости
 */

export function generateRobotsTxt(baseUrl?: string): string {
  const siteUrl = baseUrl || (typeof window !== 'undefined' 
    ? window.location.origin 
    : 'https://electro39.ru');

  return `User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

User-agent: Twitterbot
Allow: /

User-agent: facebookexternalhit
Allow: /

User-agent: *
Allow: /

Sitemap: ${siteUrl}/sitemap.xml
`;
}

