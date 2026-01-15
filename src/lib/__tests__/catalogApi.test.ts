/**
 * Тесты для catalogApi
 * Проверяем обработку ошибок и fallback логику
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { catalogAPI } from '../catalogApi';
import { getInitialContainers } from '@/components/products/initialContainers';

// Мокаем Supabase
vi.mock('../supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => Promise.resolve({ data: [], error: null }))
      }))
    }))
  }
}));

describe('catalogAPI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getContainers', () => {
    it('должен возвращать пустой массив при ошибке загрузки из Supabase', async () => {
      const { supabase } = await import('../supabase');
      
      // Мокаем ошибку при загрузке контейнеров
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn(() => ({
          eq: vi.fn(() => Promise.resolve({ 
            data: null, 
            error: { message: 'Table does not exist', code: 'PGRST116' } 
          }))
        }))
      } as any);

      const containers = await catalogAPI.getContainers();
      
      expect(containers).toEqual([]);
    });

    it('должен обрабатывать отсутствие таблицы service_subcategories', async () => {
      const { supabase } = await import('../supabase');
      
      // Мокаем успешную загрузку контейнеров, но ошибку при загрузке подкатегорий
      let callCount = 0;
      vi.mocked(supabase.from).mockImplementation((table: string) => {
        if (table === 'service_containers') {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => Promise.resolve({ 
                data: [
                  {
                    id: '1',
                    product_id: 'test-1',
                    product_name: 'Test Container',
                    enabled: true,
                    service_containers_options: []
                  }
                ], 
                error: null 
              }))
            }))
          } as any;
        } else if (table === 'service_subcategories') {
          return {
            select: vi.fn(() => Promise.resolve({ 
              data: null, 
              error: { message: 'relation "service_subcategories" does not exist', code: 'PGRST116' } 
            }))
          } as any;
        }
        return {} as any;
      });

      const containers = await catalogAPI.getContainers();
      
      // Должен вернуть контейнеры даже если подкатегории не загрузились
      expect(containers.length).toBeGreaterThan(0);
      expect(containers[0].subcategories).toEqual([]);
    });

    it('должен возвращать пустой массив если нет данных в Supabase', async () => {
      const { supabase } = await import('../supabase');
      
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn(() => ({
          eq: vi.fn(() => Promise.resolve({ data: [], error: null }))
        }))
      } as any);

      const containers = await catalogAPI.getContainers();
      
      expect(containers).toEqual([]);
    });
  });
});

describe('Fallback логика', () => {
  it('getInitialContainers должен возвращать контейнеры', () => {
    const containers = getInitialContainers();
    
    expect(containers).toBeInstanceOf(Array);
    expect(containers.length).toBeGreaterThan(0);
    
    // Проверяем структуру контейнеров
    containers.forEach(container => {
      expect(container).toHaveProperty('productId');
      expect(container).toHaveProperty('productName');
      expect(container).toHaveProperty('options');
      expect(container.options).toBeInstanceOf(Array);
    });
  });

  it('должен быть хотя бы один контейнер с категорией services', () => {
    const containers = getInitialContainers();
    const servicesContainers = containers.filter(c => c.sectionCategory === 'services');
    
    expect(servicesContainers.length).toBeGreaterThan(0);
  });

  it('должен быть хотя бы один контейнер с категорией wiring', () => {
    const containers = getInitialContainers();
    const wiringContainers = containers.filter(c => c.sectionCategory === 'wiring');
    
    expect(wiringContainers.length).toBeGreaterThan(0);
  });
});



