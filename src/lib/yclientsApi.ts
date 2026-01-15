/**
 * YClients API Client
 * Клиент для работы с yClients API на фронтенде
 */

import { Order } from '@/types/electrical';

// Базовый URL API (используем тот же, что и для других API)
const API_BASE = import.meta.env.VITE_API_URL || '/api';
const YCLIENTS_API_URL = `${API_BASE}/yclients`;

export interface YClientsService {
  id: number;
  title: string;
  price_min: number;
  price_max: number;
  category_id?: number;
}

export interface YClientsStaff {
  id: number;
  name: string;
  specialization?: string;
  avatar?: string;
  is_enabled: boolean;
}

export interface YClientsAvailability {
  date: string;
  available_slots: Array<{
    time: string;
    duration: number;
    staff_id: number;
  }>;
}

export interface YClientsSyncResult {
  success: boolean;
  yclients_record_id?: number;
  yclients_client_id?: number;
  sync_status?: string;
  error?: string;
}

/**
 * Синхронизировать заказ с yClients
 */
export const syncOrderToYclients = async (orderData: Partial<Order>): Promise<YClientsSyncResult> => {
  try {
    const response = await fetch(YCLIENTS_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        order_uid: orderData.id,
        customer_name: orderData.customerName || '',
        customer_phone: orderData.phone || '',
        customer_email: orderData.customerEmail || '',
        address: orderData.address || '',
        scheduled_date: orderData.date || '',
        scheduled_time: orderData.time || '',
        items: orderData.items || [],
        total_price: orderData.totalAmount || 0,
        status: orderData.status || 'pending',
        assigned_to: orderData.assignedTo || null,
        assigned_to_name: orderData.assignedToName || null,
        client_notes: orderData.notes || '',
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return {
      success: true,
      ...result,
    };
  } catch (error) {
    console.error('Failed to sync order to yClients:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
};

/**
 * Получить доступность мастера на дату
 */
export const getYclientsAvailability = async (
  staffId: number,
  date: string
): Promise<YClientsAvailability | null> => {
  try {
    const response = await fetch(
      `${YCLIENTS_API_URL}?availability=true&staff_id=${staffId}&date=${date}`
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.data || null;
  } catch (error) {
    console.error('Failed to get yClients availability:', error);
    return null;
  }
};

/**
 * Получить свободные слоты для услуги
 */
export const getYclientsAvailableSlots = async (
  serviceId: number,
  date: string,
  staffId?: number
): Promise<Array<{ time: string; duration: number; staff_id: number }> | null> => {
  try {
    let url = `${YCLIENTS_API_URL}?availability=true&service_id=${serviceId}&date=${date}`;
    if (staffId) {
      url += `&staff_id=${staffId}`;
    }

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.data?.available_sessions || null;
  } catch (error) {
    console.error('Failed to get yClients available slots:', error);
    return null;
  }
};

/**
 * Получить список услуг из yClients
 */
export const getYclientsServices = async (): Promise<YClientsService[]> => {
  try {
    const response = await fetch(`${YCLIENTS_API_URL}?services=true`);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.data || [];
  } catch (error) {
    console.error('Failed to get yClients services:', error);
    return [];
  }
};

/**
 * Получить список мастеров из yClients
 */
export const getYclientsStaff = async (): Promise<YClientsStaff[]> => {
  try {
    const response = await fetch(`${YCLIENTS_API_URL}?staff=true`);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.data || [];
  } catch (error) {
    console.error('Failed to get yClients staff:', error);
    return [];
  }
};

/**
 * Получить статус синхронизации заказа
 */
export const getYclientsSyncStatus = async (orderId: string): Promise<{
  sync_status?: string;
  yclients_record_id?: number;
  last_synced_at?: string;
} | null> => {
  try {
    const response = await fetch(`${YCLIENTS_API_URL}?order_id=${orderId}`);

    if (!response.ok) {
      if (response.status === 404) {
        return null; // Заказ еще не синхронизирован
      }
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.data || null;
  } catch (error) {
    console.error('Failed to get yClients sync status:', error);
    return null;
  }
};

/**
 * Создать категорию в YClients
 */
export const createYclientsCategory = async (
  title: string,
  sex: number = 0
): Promise<{ success: boolean; data?: any; error?: string }> => {
  try {
    const response = await fetch(YCLIENTS_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        operation_type: 'create_category',
        title,
        sex,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Failed to create category in yClients:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
};

/**
 * Создать услугу в YClients
 */
export const createYclientsService = async (
  title: string,
  categoryId?: number,
  priceMin?: number,
  priceMax?: number,
  duration?: number
): Promise<{ success: boolean; data?: any; error?: string }> => {
  try {
    const response = await fetch(YCLIENTS_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        operation_type: 'create_service',
        title,
        category_id: categoryId,
        price_min: priceMin || 0,
        price_max: priceMax || 0,
        duration: duration || 60,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Failed to create service in yClients:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
};





