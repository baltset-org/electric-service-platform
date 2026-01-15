/**
 * Универсальный API для работы с SEO страницами
 * Поддерживает работу с Payload CMS и Supabase синхронно
 */

import { seoAPI, type SEOPage } from './supabase';
import { getSeoPageBySlug as getPayloadSeoPage, type PayloadSeoPage } from './payloadApi';

export interface UnifiedSeoPage {
  id: string;
  payloadId?: number;
  title: string;
  slug: string;
  metaTitle?: string;
  metaDescription?: string;
  keywords?: string;
  canonicalUrl?: string;
  h1?: string;
  content: string;
  status: 'draft' | 'published';
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
  category?: string | { name: string; slug: string; id: string }; // Категория может быть строкой или объектом
}

/**
 * Получить SEO страницу по slug
 * Приоритет: Supabase (синхронизированные данные) > Payload CMS
 * Поддерживает формат без категории: /page-slug или с категорией: /category-slug/page-slug
 */
export async function getSeoPageBySlug(slug: string): Promise<UnifiedSeoPage | null> {
  try {
    // Сначала пытаемся получить из Supabase (синхронизированные данные)
    const supabasePage = await seoAPI.getPageBySlug(slug);
    
    if (supabasePage) {
      return convertSupabaseToUnified(supabasePage);
    }
    
    // Если нет в Supabase, пытаемся получить из Payload
    const payloadPage = await getPayloadSeoPage(slug);
    
    if (payloadPage) {
      return convertPayloadToUnified(payloadPage);
    }
    
    return null;
  } catch (error) {
    console.error('Error fetching SEO page:', error);
    return null;
  }
}

/**
 * Получить SEO страницу по категории и slug
 */
export async function getSeoPageByCategoryAndSlug(categorySlug: string, pageSlug: string): Promise<UnifiedSeoPage | null> {
  try {
    const { seoAPI } = await import('./supabase');
    const supabasePage = await seoAPI.getPageByCategoryAndSlug(categorySlug, pageSlug);
    
    if (supabasePage) {
      return convertSupabaseToUnified(supabasePage);
    }
    
    return null;
  } catch (error) {
    console.error('Error fetching SEO page by category and slug:', error);
    return null;
  }
}

/**
 * Получить все опубликованные SEO страницы
 * Объединяет данные из Supabase и Payload
 */
export async function getAllSeoPages(): Promise<UnifiedSeoPage[]> {
  try {
    const [supabasePages, payloadPages] = await Promise.all([
      seoAPI.getPages().catch(() => []),
      getPayloadSeoPages().catch(() => [])
    ]);
    
    // Создаем Map для дедупликации по slug (приоритет Supabase)
    const pagesMap = new Map<string, UnifiedSeoPage>();
    
    // Сначала добавляем страницы из Supabase
    supabasePages.forEach(page => {
      if (page.status === 'published') {
        pagesMap.set(page.slug, convertSupabaseToUnified(page));
      }
    });
    
    // Затем добавляем страницы из Payload, которых нет в Supabase
    payloadPages.forEach(page => {
      if (page.status === 'published' && !pagesMap.has(page.slug)) {
        pagesMap.set(page.slug, convertPayloadToUnified(page));
      }
    });
    
    return Array.from(pagesMap.values());
  } catch (error) {
    console.error('Error fetching all SEO pages:', error);
    return [];
  }
}

/**
 * Получить все опубликованные SEO страницы из Payload
 */
async function getPayloadSeoPages(): Promise<PayloadSeoPage[]> {
  try {
    const PAYLOAD_API_URL = import.meta.env.VITE_PAYLOAD_API_URL || 'http://localhost:9000/api';
    const apiUrl = `${PAYLOAD_API_URL}/seo-pages?where[status][equals]=published&limit=100`;

    // Проверка валидности URL
    if (!apiUrl.startsWith('http://') && !apiUrl.startsWith('https://')) {
      throw new Error('Invalid API URL: URL must start with http:// or https://');
    }

    const response = await fetch(apiUrl);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch SEO pages: ${response.statusText}`);
    }
    
    const data = await response.json();
    return data.docs || [];
  } catch (error) {
    console.error('Error fetching Payload SEO pages:', error);
    return [];
  }
}

/**
 * Конвертировать страницу из Supabase в унифицированный формат
 */
function convertSupabaseToUnified(page: SEOPage): UnifiedSeoPage {
  return {
    id: page.id,
    payloadId: (page as any).payload_id,
    title: page.title,
    slug: page.slug,
    metaTitle: page.meta_title,
    metaDescription: page.meta_description,
    keywords: page.keywords,
    canonicalUrl: page.canonical_url,
    h1: page.h1 || page.title,
    content: page.content,
    status: page.status,
    publishedAt: page.published_at,
    createdAt: page.created_at,
    updatedAt: page.updated_at,
  };
}

/**
 * Конвертировать страницу из Payload в унифицированный формат
 */
function convertPayloadToUnified(page: PayloadSeoPage): UnifiedSeoPage {
  // Конвертируем Rich Text контент в HTML
  const content = convertRichTextToHTML(page.content);
  
  return {
    id: page.id,
    payloadId: parseInt(page.id),
    title: page.title,
    slug: page.slug,
    metaTitle: page.metaTitle || page.title,
    metaDescription: page.metaDescription,
    keywords: page.metaKeywords,
    h1: page.title,
    content: content,
    status: page.status,
    publishedAt: page.publishedAt,
    createdAt: page.createdAt,
    updatedAt: page.updatedAt,
  };
}

/**
 * Конвертировать Rich Text контент из Payload в HTML
 */
function convertRichTextToHTML(content: any): string {
  if (!content) return '';
  
  // Если это уже строка (HTML), вернуть как есть
  if (typeof content === 'string') {
    return content;
  }
  
  // Если это JSON объект от Lexical/Slate редактора
  if (typeof content === 'object') {
    try {
      return convertLexicalToHTML(content);
    } catch (error) {
      console.error('Error converting rich text:', error);
      return JSON.stringify(content);
    }
  }
  
  return '';
}

/**
 * Конвертировать Lexical формат в HTML
 */
function convertLexicalToHTML(node: any): string {
  if (!node) return '';
  
  if (typeof node === 'string') {
    return node;
  }
  
  if (Array.isArray(node)) {
    return node.map(convertLexicalToHTML).join('');
  }
  
  if (node.type === 'root') {
    return convertLexicalToHTML(node.children);
  }
  
  if (node.type === 'heading') {
    const level = node.tag || 'h2';
    const text = convertLexicalToHTML(node.children);
    return `<${level}>${text}</${level}>`;
  }
  
  if (node.type === 'paragraph') {
    const text = convertLexicalToHTML(node.children);
    return `<p>${text}</p>`;
  }
  
  if (node.type === 'text') {
    let text = node.text || '';
    
    // Применяем форматирование
    if (node.format) {
      if (node.format & 1) text = `<strong>${text}</strong>`; // Bold
      if (node.format & 2) text = `<em>${text}</em>`; // Italic
    }
    
    return text;
  }
  
  if (node.type === 'list') {
    const tag = node.listType === 'bullet' ? 'ul' : 'ol';
    const items = convertLexicalToHTML(node.children);
    return `<${tag}>${items}</${tag}>`;
  }
  
  if (node.type === 'listitem') {
    const text = convertLexicalToHTML(node.children);
    return `<li>${text}</li>`;
  }
  
  if (node.type === 'link') {
    const text = convertLexicalToHTML(node.children);
    const url = node.url || '#';
    return `<a href="${url}">${text}</a>`;
  }
  
  // Рекурсивно обрабатываем children
  if (node.children) {
    return convertLexicalToHTML(node.children);
  }
  
  return '';
}


