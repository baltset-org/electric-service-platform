/**
 * API интеграция с Ai.batlset.ru_App_Platform backend
 */

const API_BASE_URL = import.meta.env.VITE_BACKEND_API_URL || 'http://localhost:8000/api/v1';

interface CreateOrderPayload {
  title: string;
  description?: string;
  address: string;
  contact_phone: string;
  contact_email?: string;
  scheduled_date?: string;
  scheduled_start_time?: string;
  estimated_cost?: number;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  items?: Array<{
    name: string;
    quantity: number;
    price: number;
    description?: string;
  }>;
}

/**
 * Отправить заявку в backend API
 */
export async function sendOrderToBackend(orderData: CreateOrderPayload): Promise<any> {
  try {
    const response = await fetch(`${API_BASE_URL}/orders/public`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(orderData),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Backend API error:', errorData);
      throw new Error(`Backend API error: ${response.status}`);
    }

    const result = await response.json();
    console.log('✅ Order sent to backend:', result);
    return result;
  } catch (error) {
    console.error('❌ Failed to send order to backend:', error);
    throw error;
  }
}

/**
 * Проверить подключение к backend
 */
export async function checkBackendConnection(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
    });
    return response.ok;
  } catch (error) {
    console.error('Backend is not available:', error);
    return false;
  }
}
