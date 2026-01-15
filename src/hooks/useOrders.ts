import { useState, useEffect } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

export interface Order {
  id: number;
  order_number: string;
  title: string;
  description?: string;
  address?: string;
  contact_phone: string;
  contact_email?: string;
  status: 'new' | 'assigned' | 'accepted' | 'in_progress' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  estimated_cost?: number;
  scheduled_date?: string;
  scheduled_start_time?: string;
  scheduled_end_time?: string;
  created_at: string;
  executor_id?: number;
}

export interface OrderAssignment {
  id: number;
  order_id: number;
  executor_id: number;
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
  accepted_at?: string;
  rejected_at?: string;
}

export function useOrders(executorId?: number) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);

      // Проверка валидности URL
      const apiUrl = `${API_BASE_URL}/orders`;
      if (!apiUrl.startsWith('http://') && !apiUrl.startsWith('https://')) {
        throw new Error('Invalid API URL: URL must start with http:// or https://');
      }

      const response = await fetch(apiUrl, {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Ошибка загрузки заказов');
      }

      const data = await response.json();
      
      // Фильтруем заказы для мастера
      const filteredOrders = executorId 
        ? data.filter((order: Order) => order.executor_id === executorId)
        : data;
      
      setOrders(filteredOrders);
      setError(null);
    } catch (err) {
      console.error('Error fetching orders:', err);
      setError(err instanceof Error ? err.message : 'Неизвестная ошибка');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [executorId]);

  return { orders, loading, error, refetch: fetchOrders };
}

export function useOrderActions() {
  const [actionLoading, setActionLoading] = useState(false);

  const acceptOrder = async (orderId: number) => {
    try {
      setActionLoading(true);
      const response = await fetch(`${API_BASE_URL}/orders/${orderId}/accept`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Ошибка принятия заказа');
      }

      return await response.json();
    } catch (err) {
      console.error('Error accepting order:', err);
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const departForOrder = async (orderId: number) => {
    try {
      setActionLoading(true);
      const response = await fetch(`${API_BASE_URL}/orders/${orderId}/depart`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Ошибка отметки о выезде');
      }

      return await response.json();
    } catch (err) {
      console.error('Error departing for order:', err);
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const arriveAtOrder = async (orderId: number) => {
    try {
      setActionLoading(true);
      const response = await fetch(`${API_BASE_URL}/orders/${orderId}/arrive`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Ошибка отметки о прибытии');
      }

      return await response.json();
    } catch (err) {
      console.error('Error arriving at order:', err);
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const completeOrder = async (orderId: number, paymentData?: { amount: number; method: string }) => {
    try {
      setActionLoading(true);
      const response = await fetch(`${API_BASE_URL}/orders/${orderId}/complete`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(paymentData),
      });

      if (!response.ok) {
        throw new Error('Ошибка завершения заказа');
      }

      return await response.json();
    } catch (err) {
      console.error('Error completing order:', err);
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const rejectOrder = async (orderId: number, reason?: string) => {
    try {
      setActionLoading(true);
      const response = await fetch(`${API_BASE_URL}/orders/${orderId}/reject`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason }),
      });

      if (!response.ok) {
        throw new Error('Ошибка отклонения заказа');
      }

      return await response.json();
    } catch (err) {
      console.error('Error rejecting order:', err);
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  return {
    acceptOrder,
    departForOrder,
    arriveAtOrder,
    completeOrder,
    rejectOrder,
    actionLoading,
  };
}
