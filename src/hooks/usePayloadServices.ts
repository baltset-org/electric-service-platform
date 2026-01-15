import { useState, useEffect } from 'react';
import { ServiceContainer } from '@/components/products/types';

const PAYLOAD_API_URL = import.meta.env.VITE_PAYLOAD_API_URL || 'http://localhost:3002/api';

interface PayloadServiceContainer {
  id: string;
  productId: string;
  productName: string;
  productDescription?: string;
  videoUrl?: string;
  category: 'chandelier' | 'switch' | 'outlet' | 'wiring';
  sectionCategory: 'services' | 'wiring';
  icon?: string;
  enabled: boolean;
  expanded: boolean;
  options: Array<{
    id: string;
    name: string;
    price: number;
    quantity?: number;
    description?: string;
    unit?: string;
    group?: 'construction' | 'panel';
    isInfo?: boolean;
    customPrice?: boolean;
    noCable?: boolean;
    discount?: {
      minQuantity: number;
      percent: number;
    };
    voltageOptions?: {
      voltage220: number;
      voltage380: number;
    };
    additionalOptions?: Array<{
      id: string;
      name: string;
      price: number;
      quantity: number;
    }>;
  }>;
}

/**
 * Хук для загрузки контейнеров услуг из Payload CMS
 */
export function usePayloadServices() {
  const [containers, setContainers] = useState<ServiceContainer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchContainers() {
      try {
        setLoading(true);
        setError(null);

        // Проверка наличия и валидности URL
        if (!PAYLOAD_API_URL) {
          console.warn('VITE_PAYLOAD_API_URL not configured, skipping Payload CMS fetch');
          setContainers([]);
          setLoading(false);
          return;
        }

        if (!PAYLOAD_API_URL.startsWith('http://') && !PAYLOAD_API_URL.startsWith('https://')) {
          console.warn('Invalid PAYLOAD_API_URL:', PAYLOAD_API_URL, '- must start with http:// or https://, skipping');
          setContainers([]);
          setLoading(false);
          return;
        }

        // Проверка валидности URL
        const apiUrl = `${PAYLOAD_API_URL}/service-containers?where[enabled][equals]=true&limit=1000`;

        const response = await fetch(apiUrl);
        
        if (!response.ok) {
          throw new Error(`Ошибка загрузки: ${response.statusText}`);
        }

        const data = await response.json();
        
        // Преобразуем данные из Payload CMS в формат ServiceContainer
        const transformedContainers: ServiceContainer[] = data.docs.map((doc: PayloadServiceContainer) => ({
          productId: doc.productId,
          productName: doc.productName,
          productDescription: doc.productDescription || '',
          videoUrl: doc.videoUrl,
          category: doc.category,
          sectionCategory: doc.sectionCategory,
          expanded: doc.expanded || false,
          options: doc.options.map(opt => ({
            id: opt.id,
            name: opt.name,
            price: opt.price,
            quantity: opt.quantity || 1,
            enabled: false, // По умолчанию все опции выключены
            description: opt.description,
            unit: opt.unit,
            group: opt.group,
            isInfo: opt.isInfo || false,
            customPrice: opt.customPrice || false,
            noCable: opt.noCable || false,
            discount: opt.discount,
            voltageOptions: opt.voltageOptions ? {
              '220V': opt.voltageOptions.voltage220,
              '380V': opt.voltageOptions.voltage380,
            } : undefined,
            selectedVoltage: opt.voltageOptions ? '220V' : undefined,
            additionalOptions: opt.additionalOptions?.map(addOpt => ({
              id: addOpt.id,
              name: addOpt.name,
              price: addOpt.price,
              quantity: addOpt.quantity || 0,
            })),
          })),
        }));

        setContainers(transformedContainers);
      } catch (err) {
        console.error('Ошибка загрузки услуг из Payload CMS:', err);
        setError(err instanceof Error ? err.message : 'Неизвестная ошибка');
        // В случае ошибки возвращаем пустой массив
        setContainers([]);
      } finally {
        setLoading(false);
      }
    }

    fetchContainers();
  }, []);

  return { containers, loading, error };
}




