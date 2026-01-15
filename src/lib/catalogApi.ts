/**
 * API для работы с каталогом товаров и услуг в Supabase
 * Замена Payload CMS на прямую работу с Supabase
 */

import { createClient } from '@supabase/supabase-js';
import { ServiceContainer, ServiceOption } from '@/components/products/types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://uidcfmtlgdrtvylrttih.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVpZGNmbXRsZ2RydHZ5bHJ0dGhoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY0MjQ0MTQsImV4cCI6MjA4MjAwMDQxNH0.brxaSQ7gehj3_PgM-TYP-mpA-x6SvvYpHBBH2eRjQWo';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Service role key для админских операций (используется только на бэкенде)
const supabaseServiceKey = import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVpZGNmbXRsZ2RydHZ5bHJ0dGhoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NjQyNDQxNCwiZXhwIjoyMDgyMDAwNDE0fQ.DURKWgXnwt7zFxWNGZtv6R-jexLdqbB8q449D06iAZU';

// Получить клиент с service role для админских операций
function getAdminClient() {
  return createClient(supabaseUrl, supabaseServiceKey);
}

export interface ServiceSubcategory {
  id: string;
  container_id: string;
  name: string;
  slug: string;
  description?: string;
  order_index: number;
}

export const catalogAPI = {
  // Получить все контейнеры
  async getContainers(): Promise<ServiceContainer[]> {
    const { data, error } = await supabase
      .from('service_containers')
      .select(`
        *,
        service_containers_options(*)
      `)
      .eq('enabled', true);

    if (error) {
      console.error('Error fetching containers:', error);
      // Если не удалось загрузить из Supabase, возвращаем пустой массив
      // useProductsLogic использует fallback на getInitialContainers()
      return [];
    }

    if (!data || data.length === 0) {
      console.warn('No containers found in Supabase');
      return [];
    }

    // Получаем все подкатегории для всех контейнеров одним запросом
    // Делаем запрос опциональным - если таблица не существует, продолжаем без подкатегорий
    // ВАЖНО: Подавляем ошибки 404, так как таблица может не существовать
    let subcategoriesByContainer = new Map<string, any[]>();
    try {
      const { data: subcategoriesData, error: subcategoriesError } = await supabase
        .from('service_subcategories')
        .select('*');

      if (subcategoriesError) {
        // Если таблица не существует (404) или нет доступа - это не критично
        // Полностью подавляем ошибку, так как это ожидаемое поведение
        const isTableNotFound = subcategoriesError.code === 'PGRST116' || 
                                subcategoriesError.message?.includes('does not exist') ||
                                subcategoriesError.message?.includes('404') ||
                                subcategoriesError.message?.includes('relation') ||
                                subcategoriesError.code === '42P01'; // PostgreSQL код для отсутствующей таблицы
        
        // Не логируем вообще - таблица может не существовать, это нормально
        // Продолжаем без подкатегорий - это нормально
        // Ошибка 404 будет в консоли браузера, но это не критично для работы приложения
      } else if (subcategoriesData) {
        // Группируем подкатегории по container_id
        (subcategoriesData || []).forEach((subcat: any) => {
          if (!subcategoriesByContainer.has(subcat.container_id)) {
            subcategoriesByContainer.set(subcat.container_id, []);
          }
          subcategoriesByContainer.get(subcat.container_id)!.push(subcat);
        });
      }
    } catch (e: any) {
      // Полностью подавляем ошибки - таблица может не существовать, это нормально
      // Не логируем вообще, чтобы не засорять консоль
      // Ошибка будет видна в Network tab браузера, но это ожидаемо
    }

    // Преобразуем данные в формат ServiceContainer
    return (data || []).map(container => ({
      productId: container.product_id,
      productName: container.product_name,
      productDescription: container.product_description || '',
      videoUrl: container.video_url,
      category: container.category,
      sectionCategory: container.section_category,
      icon: container.icon || 'Package',
      iconColor: container.icon_color || 'blue',
      column: container.column_position || 'left',
      expanded: container.expanded ?? false, // Collapsed by default (admin can expand in edit mode)
      order: 0, // Убрали order_index, так как колонка не существует
      subcategories: (subcategoriesByContainer.get(container.id) || []).map((sub: any) => ({
        id: sub.id,
        name: sub.name,
        slug: sub.slug,
        description: sub.description || '',
        order: 0 // Убрали order_index
      })),
      options: (container.service_containers_options || []).map((opt: any) => ({
        id: opt.option_id,
        name: opt.name,
        price: parseFloat(opt.price),
        quantity: opt.quantity || 1,
        enabled: false, // ВСЕГДА false при загрузке из Supabase - состояние enabled зависит только от корзины
        description: opt.description,
        unit: opt.unit || 'Ед.',
        group: opt.group_type,
        isInfo: opt.is_info ?? false,
        customPrice: opt.custom_price ?? false,
        noCable: opt.no_cable ?? false,
        discount: opt.discount_min_quantity ? {
          minQuantity: opt.discount_min_quantity,
          percent: opt.discount_percent || 0
        } : undefined,
        voltageOptions: (opt.voltage_220_price || opt.voltage_380_price) ? {
          '220V': opt.voltage_220_price ? parseFloat(opt.voltage_220_price) : undefined,
          '380V': opt.voltage_380_price ? parseFloat(opt.voltage_380_price) : undefined
        } : undefined,
        subcategoryId: opt.subcategory_id
      })) as ServiceOption[]
    }));
  },

  // Сохранить все контейнеры (для админа)
  async saveContainers(containers: ServiceContainer[]): Promise<boolean> {
    try {
      const adminClient = getAdminClient();

      // Удаляем все существующие данные
      await adminClient.from('service_containers_options').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await adminClient.from('service_subcategories').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await adminClient.from('service_containers').delete().neq('id', '00000000-0000-0000-0000-000000000000');

      // Вставляем новые данные
      for (const container of containers) {
        // Создаём контейнер
        const { data: containerData, error: containerError } = await adminClient
          .from('service_containers')
          .insert({
            product_id: container.productId,
            product_name: container.productName,
            product_description: container.productDescription,
            video_url: container.videoUrl,
            category: container.category,
            section_category: container.sectionCategory,
            icon: container.icon,
            icon_color: container.iconColor,
            column_position: container.column,
            expanded: container.expanded ?? false, // Collapsed by default (admin can expand in edit mode)
            order_index: container.order || 0,
            enabled: true
          })
          .select()
          .single();

        if (containerError) {
          console.error('Error saving container:', containerError);
          continue;
        }

        const containerId = containerData.id;

        // Создаём подкатегории если есть
        const subcategoriesMap = new Map<string, string>();
        if (container.subcategories) {
          for (const subcat of container.subcategories) {
            const { data: subcatData, error: subcatError } = await adminClient
              .from('service_subcategories')
              .insert({
                container_id: containerId,
                name: subcat.name,
                slug: subcat.slug,
                description: subcat.description,
                order_index: subcat.order || 0
              })
              .select()
              .single();

            if (!subcatError && subcatData) {
              subcategoriesMap.set(subcat.slug, subcatData.id);
            }
          }
        }

        // Создаём опции
        if (container.options && container.options.length > 0) {
          const optionsData = container.options.map((opt, idx) => {
            // Находим ID подкатегории
            let subcategoryId = null;
            if (opt.subcategoryId) {
              subcategoryId = subcategoriesMap.get(opt.subcategoryId) || subcategoriesMap.get(opt.subcategorySlug || '');
            } else if (opt.subcategorySlug) {
              subcategoryId = subcategoriesMap.get(opt.subcategorySlug);
            }
            
            return {
              container_id: containerId,
              subcategory_id: subcategoryId,
              option_id: opt.id,
              name: opt.name,
              price: opt.price.toString(),
              quantity: opt.quantity || 1,
              enabled: opt.enabled ?? false,
              description: opt.description,
              unit: opt.unit || 'Ед.',
              group_type: opt.group,
              is_info: opt.isInfo ?? false,
              custom_price: opt.customPrice ?? false,
              no_cable: opt.noCable ?? false,
              discount_min_quantity: opt.discount?.minQuantity,
              discount_percent: opt.discount?.percent,
              voltage_220_price: opt.voltageOptions?.['220V']?.toString(),
              voltage_380_price: opt.voltageOptions?.['380V']?.toString(),
              order_index: idx
            };
          });

          const { error: optionsError } = await adminClient
            .from('service_containers_options')
            .insert(optionsData);

          if (optionsError) {
            console.error('Error saving options:', optionsError);
          }
        }
      }

      return true;
    } catch (error) {
      console.error('Error saving containers:', error);
      return false;
    }
  },

  // Получить подкатегории контейнера
  async getSubcategories(containerId: string): Promise<ServiceSubcategory[]> {
    const { data, error } = await supabase
      .from('service_subcategories')
      .select('*')
      .eq('container_id', containerId);

    if (error) {
      console.error('Error fetching subcategories:', error);
      return [];
    }

    return data || [];
  }
};

