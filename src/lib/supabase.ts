import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://uidcfmtlgdrtvylrttih.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVpZGNmbXRsZ2RydHZ5bHJ0dGloIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY0MjQ0MTQsImV4cCI6MjA4MjAwMDQxNH0.brxaSQ7gehj3_PgM-TYP-mpA-x6SvvYpHBBH2eRjQWo';

if (!supabaseAnonKey) {
  console.error('Missing Supabase anon key. Set VITE_SUPABASE_ANON_KEY in .env');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Service role key для админских операций (используется только на бэкенде)
const supabaseServiceKey = import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVpZGNmbXRsZ2RydHZ5bHJ0dGloIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NjQyNDQxNCwiZXhwIjoyMDgyMDAwNDE0fQ.DURKWgXnwt7zFxWNGZtv6R-jexLdqbB8q449D06iAZU';

// Получить клиент с service role для админских операций
export function getAdminClient() {
  return createClient(supabaseUrl, supabaseServiceKey);
}

// Database types
export interface SEOCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  parent_id?: string; // Родительская рубрика для иерархии
  parent?: SEOCategory; // Родительская рубрика (join)
  created_at: string;
  updated_at: string;
}

export interface SEOPage {
  id: string;
  title: string;
  slug: string;
  category_id?: string;
  category?: SEOCategory;
  meta_title?: string;
  meta_description?: string;
  keywords?: string;
  canonical_url?: string;
  h1?: string;
  content: string;
  status: 'draft' | 'published';
  published_at?: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
  // Новые поля после обновления таблицы
  featured_image?: string; // Главная картинка под заголовком
  show_related_articles?: boolean; // Чекбокс №1: показывать контейнеры со статьями
  show_table_of_contents?: boolean; // Чекбокс №2: показывать содержание
  tags?: string[]; // Хэштеги/категории для перелинковки (JSON массив строк)
}

// API functions
export const seoAPI = {
  // Categories
  async getCategories() {
    try {
      // Используем admin client для получения всех категорий (обходит RLS)
      const adminClient = getAdminClient();
      const { data, error } = await adminClient
        .from('seo_categories')
        .select(`
          *,
          parent:seo_categories!seo_categories_parent_id_fkey(*)
        `)
        .order('name');
      
      if (error) {
        console.error('Error loading SEO categories:', error);
        // Проверяем код ошибки PostgreSQL для отсутствующей таблицы
        const errorCode = (error as any).code;
        if (errorCode === '42P01' || (error.message && (error.message.includes('relation') || error.message.includes('does not exist')))) {
          console.warn('Table seo_categories does not exist. Please run create_seo_tables_complete.sql');
          return [];
        }
        throw new Error(`Ошибка загрузки категорий: ${error.message}`);
      }
      return data || [];
    } catch (error) {
      console.error('Failed to load SEO categories:', error);
      // Если таблица не существует, возвращаем пустой массив
      const errorCode = error instanceof Error ? (error as any).code : undefined;
      if (error instanceof Error && (errorCode === '42P01' || error.message.includes('relation') || error.message.includes('does not exist'))) {
        console.warn('Table seo_categories does not exist. Please run create_seo_tables_complete.sql');
        return [];
      }
      throw error;
    }
  },

  async createCategory(category: Omit<SEOCategory, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await supabase
      .from('seo_categories')
      .insert([category])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Pages
  async getPages() {
    try {
      // Используем admin client для получения всех страниц (обходит RLS)
      const adminClient = getAdminClient();
      const { data, error } = await adminClient
        .from('seo_pages')
        .select(`
          *,
          category:seo_categories(*)
        `)
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error loading SEO pages:', error);
        // Проверяем код ошибки PostgreSQL для отсутствующей таблицы
        const errorCode = (error as any).code;
        if (errorCode === '42P01' || (error.message && (error.message.includes('relation') || error.message.includes('does not exist')))) {
          console.warn('Table seo_pages does not exist. Please run create_seo_tables_complete.sql');
          return [];
        }
        throw new Error(`Ошибка загрузки страниц: ${error.message}`);
      }
      
      // Преобразуем tags из JSONB в массив
      return (data || []).map((page: any) => {
        if (page.tags) {
          // Если это строка, парсим
          if (typeof page.tags === 'string') {
            try {
              page.tags = JSON.parse(page.tags);
            } catch (e) {
              page.tags = undefined;
            }
          }
          // Если это уже массив или объект, оставляем как есть
        }
        return page;
      });
    } catch (error) {
      console.error('Failed to load SEO pages:', error);
      // Если таблица не существует, возвращаем пустой массив
      if (error instanceof Error && error.message.includes('relation') && error.message.includes('does not exist')) {
        console.warn('Table seo_pages does not exist. Please run create_seo_tables_complete.sql');
        return [];
      }
      throw error;
    }
  },

  async getPageBySlug(slug: string) {
    // Используем admin client для получения страницы (обходит RLS)
    const adminClient = getAdminClient();
    // Пробуем найти по slug сначала в таблице страниц
    let { data, error } = await adminClient
      .from('seo_pages')
      .select(`
        *,
        category:seo_categories(*)
      `)
      .eq('slug', slug)
      .eq('status', 'published')
      .single();
    
    // Если не найдено, возможно это категория
    if (error && error.code === 'PGRST116') {
      const { data: categoryData } = await adminClient
        .from('seo_categories')
        .select('*')
        .eq('slug', slug)
        .single();
      
      if (categoryData) {
        // Возвращаем страницы категории
        const { data: pagesData } = await adminClient
          .from('seo_pages')
          .select(`
            *,
            category:seo_categories(*)
          `)
          .eq('category_id', categoryData.id)
          .eq('status', 'published');
        
        return pagesData?.[0] || null;
      }
    }
    
    if (error && error.code !== 'PGRST116') {
      console.error('Error loading SEO page by slug:', error);
      throw error;
    }
    return data;
  },
  
  async getPageByCategoryAndSlug(categorySlug: string, pageSlug: string) {
    // Используем admin client для получения страницы (обходит RLS)
    const adminClient = getAdminClient();
    // Находим категорию по slug
    const { data: category } = await adminClient
      .from('seo_categories')
      .select('*')
      .eq('slug', categorySlug)
      .single();
    
    if (!category) return null;
    
    // Находим страницу в этой категории
    const { data, error } = await adminClient
      .from('seo_pages')
      .select(`
        *,
        category:seo_categories(*)
      `)
      .eq('category_id', category.id)
      .eq('slug', pageSlug)
      .eq('status', 'published')
      .single();
    
    if (error && error.code !== 'PGRST116') {
      console.error('Error loading SEO page by category and slug:', error);
      throw error;
    }
    return data;
  },


  async createPage(page: Omit<SEOPage, 'id' | 'created_at' | 'updated_at' | 'category'>) {
    // Подготавливаем данные для вставки
    const pageData: any = { ...page };
    
    // Преобразуем category_id: undefined -> null
    if (pageData.category_id === undefined || pageData.category_id === '') {
      pageData.category_id = null;
    }
    
    // Преобразуем tags: массив -> JSONB (Supabase автоматически конвертирует, но убедимся)
    if (pageData.tags !== undefined) {
      if (Array.isArray(pageData.tags)) {
        // Если массив пустой, отправляем null вместо undefined
        pageData.tags = pageData.tags.length > 0 ? pageData.tags : null;
      } else if (!pageData.tags) {
        pageData.tags = null;
      }
    }
    
    // Преобразуем другие опциональные поля
    if (pageData.meta_title === undefined || pageData.meta_title === '') {
      pageData.meta_title = pageData.title || '';
    }
    if (pageData.meta_description === undefined) {
      pageData.meta_description = '';
    }
    if (pageData.keywords === undefined) {
      pageData.keywords = '';
    }
    if (pageData.h1 === undefined || pageData.h1 === '') {
      pageData.h1 = pageData.title || '';
    }
    if (pageData.canonical_url === undefined || pageData.canonical_url === '') {
      pageData.canonical_url = `https://electro39.ru/${pageData.slug || ''}`;
    }
    if (pageData.featured_image === undefined || pageData.featured_image === '') {
      pageData.featured_image = null;
    }
    if (pageData.published_at === undefined || pageData.published_at === '') {
      pageData.published_at = null;
    }
    
    // Убираем только действительно undefined поля (после всех преобразований)
    Object.keys(pageData).forEach(key => {
      if (pageData[key] === undefined) {
        delete pageData[key];
      }
    });
    
    // Используем admin client для создания страниц (обходит RLS)
    const adminClient = getAdminClient();
    const { data, error } = await adminClient
      .from('seo_pages')
      .insert([pageData])
      .select(`
        *,
        category:seo_categories(*)
      `)
      .single();
    
    if (error) {
      console.error('Error creating SEO page:', error);
      throw error;
    }
    
    // Преобразуем tags обратно в массив при чтении
    if (data && data.tags && typeof data.tags === 'string') {
      try {
        data.tags = JSON.parse(data.tags);
      } catch (e) {
        // Если не JSON, оставляем как есть
      }
    }
    
    return data;
  },

  async updatePage(id: string, updates: Partial<SEOPage>) {
    // Подготавливаем обновления
    const updateData: any = { ...updates, updated_at: new Date().toISOString() };
    
    // Обрабатываем tags
    if (updateData.tags !== undefined) {
      if (Array.isArray(updateData.tags)) {
        updateData.tags = updateData.tags.length > 0 ? updateData.tags : null;
      } else if (!updateData.tags) {
        updateData.tags = null;
      }
    }
    
    // Убираем undefined поля
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined) {
        delete updateData[key];
      }
    });
    
    // Используем admin client для обновления страниц (обходит RLS)
    const adminClient = getAdminClient();
    const { data, error } = await adminClient
      .from('seo_pages')
      .update(updateData)
      .eq('id', id)
      .select(`
        *,
        category:seo_categories(*)
      `)
      .single();
    
    if (error) {
      console.error('Error updating SEO page:', error);
      throw error;
    }
    
    // Преобразуем tags обратно в массив при чтении
    if (data && data.tags && typeof data.tags === 'string') {
      try {
        data.tags = JSON.parse(data.tags);
      } catch (e) {
        // Если не JSON, оставляем как есть
      }
    }
    
    return data;
  },

  async deletePage(id: string) {
    // Используем admin client для удаления страниц (обходит RLS)
    const adminClient = getAdminClient();
    const { error } = await adminClient
      .from('seo_pages')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  async checkSlugExists(slug: string, excludeId?: string) {
    let query = supabase
      .from('seo_pages')
      .select('id')
      .eq('slug', slug);
    
    if (excludeId) {
      query = query.neq('id', excludeId);
    }
    
    const { data, error } = await query;
    
    if (error) throw error;
    return (data || []).length > 0;
  }
};
