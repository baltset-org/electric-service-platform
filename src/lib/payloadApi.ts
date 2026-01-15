/**
 * Payload CMS API Client
 * Клиент для работы с Payload CMS для получения SEO-страниц и контента
 */

const PAYLOAD_API_URL = import.meta.env.VITE_PAYLOAD_API_URL || 'http://localhost:3000/api';

export interface PayloadSeoPage {
  id: string;
  slug: string;
  title: string;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  ogImage?: string;
  content: any; // Rich text content from Payload
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
  status: 'draft' | 'published';
}

export interface PayloadService {
  id: string;
  name: string;
  slug: string;
  description?: string;
  price?: number;
  metaTitle?: string;
  metaDescription?: string;
  content?: any;
  createdAt?: string;
  updatedAt?: string;
  status: 'draft' | 'published';
}

/**
 * Проверка валидности URL
 */
function validateUrl(url: string): void {
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    throw new Error('Invalid API URL: URL must start with http:// or https://');
  }
}

/**
 * Получить все опубликованные SEO-страницы
 */
export async function getSeoPages(): Promise<PayloadSeoPage[]> {
  try {
    const apiUrl = `${PAYLOAD_API_URL}/seo-pages?where[status][equals]=published&limit=100`;
    validateUrl(apiUrl);
    const response = await fetch(apiUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch SEO pages: ${response.statusText}`);
    }
    const data = await response.json();
    return data.docs || [];
  } catch (error) {
    console.error('Error fetching SEO pages:', error);
    return [];
  }
}

/**
 * Получить SEO-страницу по slug
 */
export async function getSeoPageBySlug(slug: string): Promise<PayloadSeoPage | null> {
  try {
    const apiUrl = `${PAYLOAD_API_URL}/seo-pages?where[slug][equals]=${slug}&where[status][equals]=published&limit=1`;
    validateUrl(apiUrl);
    const response = await fetch(apiUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch SEO page: ${response.statusText}`);
    }
    const data = await response.json();
    return data.docs?.[0] || null;
  } catch (error) {
    console.error('Error fetching SEO page:', error);
    return null;
  }
}

/**
 * Получить все опубликованные услуги из Payload
 */
export async function getPayloadServices(): Promise<PayloadService[]> {
  try {
    const apiUrl = `${PAYLOAD_API_URL}/services?where[status][equals]=published&limit=100`;
    validateUrl(apiUrl);
    const response = await fetch(apiUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch services: ${response.statusText}`);
    }
    const data = await response.json();
    return data.docs || [];
  } catch (error) {
    console.error('Error fetching services:', error);
    return [];
  }
}

/**
 * Получить услугу по slug
 */
export async function getServiceBySlug(slug: string): Promise<PayloadService | null> {
  try {
    const apiUrl = `${PAYLOAD_API_URL}/services?where[slug][equals]=${slug}&where[status][equals]=published&limit=1`;
    validateUrl(apiUrl);
    const response = await fetch(apiUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch service: ${response.statusText}`);
    }
    const data = await response.json();
    return data.docs?.[0] || null;
  } catch (error) {
    console.error('Error fetching service:', error);
    return null;
  }
}

/**
 * Получить sitemap данные для всех опубликованных страниц
 */
export async function getSitemapData(): Promise<{ slug: string; updatedAt: string }[]> {
  try {
    const [seoPages, services] = await Promise.all([
      getSeoPages(),
      getPayloadServices()
    ]);

    const sitemapEntries = [
      ...seoPages.map(page => ({
        slug: page.slug,
        updatedAt: page.updatedAt
      })),
      ...services.map(service => ({
        slug: `services/${service.slug}`,
        updatedAt: service.updatedAt || new Date().toISOString()
      }))
    ];

    return sitemapEntries;
  } catch (error) {
    console.error('Error generating sitemap data:', error);
    return [];
  }
}
