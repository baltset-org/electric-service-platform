import { Order } from '@/types/electrical';
import { googleAuth } from './googleAuth';

class GoogleTasksService {
  private static instance: GoogleTasksService;

  private constructor() {}

  static getInstance(): GoogleTasksService {
    if (!GoogleTasksService.instance) {
      GoogleTasksService.instance = new GoogleTasksService();
    }
    return GoogleTasksService.instance;
  }

  async createTask(order: Order): Promise<string | null> {
    const token = await googleAuth.getValidAccessToken();
    if (!token) {
      console.warn('Google Tasks: No access token');
      return null;
    }

    const settings = googleAuth.getSettings();
    if (!settings?.calendarEnabled) {
      return null;
    }

    // Формат задачи по требованиям: заголовок = адрес, описание = телефон, срок = дата и время
    const [hours, minutes] = order.time.split(':');
    const dueDate = new Date(order.date || order.preferredDate || '');
    dueDate.setHours(parseInt(hours), parseInt(minutes), 0);

    const taskData = {
      title: order.address, // Заголовок = адрес клиента
      notes: order.phone || order.customerPhone, // Описание = номер телефона клиента
      due: dueDate.toISOString(), // Срок = выбранная дата и время
      status: 'needsAction'
    };

    try {
      const response = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/@default/tasks`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(taskData)
      });

      if (!response.ok) {
        throw new Error(`Google Tasks API error: ${response.statusText}`);
      }

      const task = await response.json();
      return task.id || null;
    } catch (error) {
      console.error('Failed to create Google Task:', error);
      return null;
    }
  }

  async updateTask(taskId: string, order: Order): Promise<boolean> {
    const token = await googleAuth.getValidAccessToken();
    if (!token) {
      return false;
    }

    const [hours, minutes] = order.time.split(':');
    const dueDate = new Date(order.date || order.preferredDate || '');
    dueDate.setHours(parseInt(hours), parseInt(minutes), 0);

    const taskData = {
      title: order.address,
      notes: order.phone || order.customerPhone,
      due: dueDate.toISOString(),
      status: order.status === 'completed' ? 'completed' : 'needsAction'
    };

    try {
      const response = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/@default/tasks/${taskId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(taskData)
      });

      return response.ok;
    } catch (error) {
      console.error('Failed to update Google Task:', error);
      return false;
    }
  }

  async deleteTask(taskId: string): Promise<boolean> {
    const token = await googleAuth.getValidAccessToken();
    if (!token) {
      return false;
    }

    try {
      const response = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/@default/tasks/${taskId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      return response.ok;
    } catch (error) {
      console.error('Failed to delete Google Task:', error);
      return false;
    }
  }
}

export const googleTasks = GoogleTasksService.getInstance();
