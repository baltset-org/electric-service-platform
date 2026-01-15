import { Order, PaymentStatus } from '@/types/electrical';

// Use local API endpoints
const API_BASE = import.meta.env.VITE_API_URL || '/api';
const ORDERS_API_URL = `${API_BASE}/orders`;
const PLANFIX_API_URL = `${API_BASE}/planfix`;

export const loadOrdersFromApi = async (): Promise<any[]> => {
  try {
    const response = await fetch(ORDERS_API_URL);
    if (!response.ok) {
      // Если API недоступен (404, 500 и т.д.), возвращаем пустой массив
      // Это нормально - заказы могут загружаться из localStorage
      if (process.env.NODE_ENV === 'development') {
        console.info('[apiService] Orders API недоступен, используем данные из localStorage');
      }
      return [];
    }
    return await response.json();
  } catch (error: any) {
    // Сетевые ошибки или другие проблемы - возвращаем пустой массив
    // Это не критично, так как заказы могут быть в localStorage
    if (process.env.NODE_ENV === 'development') {
      console.info('[apiService] Не удалось загрузить заказы из API (не критично):', error?.message || error);
    }
    return [];
  }
};

export const saveOrderToApi = async (orderData: any): Promise<void> => {
  try {
    const response = await fetch(ORDERS_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderData)
    });
    
    if (!response.ok) {
      // Если API недоступен, это не критично - заказ сохраняется в localStorage
      if (process.env.NODE_ENV === 'development') {
        console.info('[apiService] Не удалось сохранить заказ в API (не критично)');
      }
      return; // Не бросаем ошибку, просто возвращаемся
    }
  } catch (error: any) {
    // Сетевые ошибки - не критично
    if (process.env.NODE_ENV === 'development') {
      console.info('[apiService] Ошибка при сохранении заказа в API (не критично):', error?.message || error);
    }
    // Не бросаем ошибку - заказ сохраняется в localStorage
  }
};

export const syncOrderToPlanfix = async (planfixData: any): Promise<void> => {
  try {
    const response = await fetch(PLANFIX_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(planfixData)
    });
    
    if (!response.ok && process.env.NODE_ENV === 'development') {
      console.info('[apiService] Не удалось синхронизировать заказ с Planfix (не критично)');
    }
  } catch (error: any) {
    // Не критично - просто логируем в development
    if (process.env.NODE_ENV === 'development') {
      console.info('[apiService] Ошибка синхронизации с Planfix (не критично):', error?.message || error);
    }
  }
};

export const updateOrderStatusInApi = async (orderId: string, status: Order['status']): Promise<void> => {
  try {
    const response = await fetch(`${ORDERS_API_URL}?id=${orderId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    
    if (!response.ok && process.env.NODE_ENV === 'development') {
      console.info('[apiService] Не удалось обновить статус заказа в API (не критично)');
    }
  } catch (error: any) {
    if (process.env.NODE_ENV === 'development') {
      console.info('[apiService] Ошибка обновления статуса заказа (не критично):', error?.message || error);
    }
  }
};

export const assignExecutorInApi = async (
  orderId: string,
  electricianId: string,
  electricianName: string
): Promise<void> => {
  try {
    const response = await fetch(`${ORDERS_API_URL}?id=${orderId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        assigned_to: electricianId, 
        assigned_to_name: electricianName 
      })
    });
    
    if (!response.ok && process.env.NODE_ENV === 'development') {
      console.info('[apiService] Не удалось назначить исполнителя в API (не критично)');
    }
  } catch (error: any) {
    if (process.env.NODE_ENV === 'development') {
      console.info('[apiService] Ошибка назначения исполнителя (не критично):', error?.message || error);
    }
  }
};
