import { Order } from '@/types/electrical';

const API_BASE = import.meta.env.VITE_API_URL || '/api';
const EMAIL_API_URL = `${API_BASE}/send-email`;
const DEFAULT_ADMIN_EMAIL = 'electro.me@yandex.ru';
const ADMIN_TELEGRAM = 't.me/konigelectric';

// Функция для получения email адреса из настроек или использования значения по умолчанию
export function getAdminEmail(): string {
  if (typeof window !== 'undefined') {
    const savedEmail = localStorage.getItem('admin_notification_email');
    if (savedEmail && savedEmail.trim()) {
      return savedEmail.trim();
    }
  }
  return DEFAULT_ADMIN_EMAIL;
}

// Функция форматирования телефона в международный формат
function formatPhone(phone: string): string {
  // Убираем все нецифровые символы
  const digits = phone.replace(/\D/g, '');
  
  // Если начинается с 8, заменяем на 7
  if (digits.startsWith('8') && digits.length === 11) {
    return '+7' + digits.slice(1);
  }
  
  // Если начинается с 7 и длина 11 цифр
  if (digits.startsWith('7') && digits.length === 11) {
    return '+' + digits;
  }
  
  // Если 10 цифр, добавляем +7
  if (digits.length === 10) {
    return '+7' + digits;
  }
  
  // Возвращаем как есть, если формат неизвестен
  return phone;
}

// Функция для создания текстового тела письма (fallback)
function createEmailBody(order: Order): string {
  const itemsText = order.items.map(item => 
    `- ${item.name}: ${item.quantity} шт. × ${item.price.toLocaleString('ru-RU')} ₽ = ${(item.quantity * item.price).toLocaleString('ru-RU')} ₽`
  ).join('\n');
  
  return `
🔌 НОВАЯ ЗАЯВКА #${order.id.slice(-6)}

📞 Телефон: ${formatPhone(order.phone)}
📍 Адрес: ${order.address}
📅 Дата и время: ${order.date} в ${order.time}
💰 Сумма: ${order.totalAmount?.toLocaleString('ru-RU')} ₽

Состав заказа:
${itemsText}

${order.totalSwitches ? `
📊 Итого:
Выключателей: ${order.totalSwitches} шт.
Розеток: ${order.totalOutlets} шт.
Точек: ${order.totalPoints} шт.
Кабеля (оценка): ${order.estimatedCable} м
Рамок: ${order.estimatedFrames} шт.
` : ''}

Создано: ${new Date(order.createdAt).toLocaleString('ru-RU')}
Статус: ${getStatusText(order.status)}
  `.trim();
}

export async function sendOrderNotification(order: Order): Promise<void> {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; background: #f5f5f5; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .order-id { font-size: 24px; font-weight: bold; margin: 10px 0; color: #333; }
        .content { background: #fff; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .info-row { margin: 10px 0; padding: 10px; background: #f9f9f9; border-radius: 4px; border-left: 3px solid #667eea; }
        .label { font-weight: bold; color: #667eea; }
        .items { margin-top: 20px; }
        .item { background: #f9f9f9; padding: 10px; margin: 5px 0; border-left: 3px solid #667eea; border-radius: 4px; }
        .footer { margin-top: 20px; padding: 15px; background: transparent; color: #666; text-align: center; border-top: 1px solid #e5e5e5; }
        .status-link { display: inline-block; padding: 8px 16px; background: #667eea; color: white; text-decoration: none; border-radius: 4px; font-weight: bold; }
        .status-link:hover { background: #5568d3; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="order-id">🔌 Заявка #${order.id.slice(-6)}</div>
        
        <div class="content">
          <div class="info-row">
            <span class="label">📞 Телефон:</span> ${formatPhone(order.phone)}
          </div>
          
          <div class="info-row">
            <span class="label">📍 Адрес:</span> ${order.address}
          </div>
          
          <div class="info-row">
            <span class="label">📅 Дата и время:</span> ${order.date} в ${order.time}
          </div>
          
          <div class="info-row">
            <span class="label">💰 Сумма:</span> ${order.totalAmount?.toLocaleString('ru-RU')} ₽
          </div>
          
          <div class="items">
            <h3>Состав заказа:</h3>
            ${order.items.map(item => `
              <div class="item">
                <strong>${item.name}</strong><br>
                Количество: ${item.quantity} шт. × ${item.price.toLocaleString('ru-RU')} ₽ = ${(item.quantity * item.price).toLocaleString('ru-RU')} ₽
                ${item.description ? `<br><small>${item.description}</small>` : ''}
              </div>
            `).join('')}
          </div>
          
          ${order.totalSwitches ? `
            <div class="info-row">
              <span class="label">📊 Итого:</span><br>
              Выключателей: ${order.totalSwitches} шт.<br>
              Розеток: ${order.totalOutlets} шт.<br>
              Точек: ${order.totalPoints} шт.<br>
              Кабеля (оценка): ${order.estimatedCable} м<br>
              Рамок: ${order.estimatedFrames} шт.
            </div>
          ` : ''}
        </div>
        
        <div class="footer">
          <p>Создано: ${new Date(order.createdAt).toLocaleString('ru-RU')}</p>
          <p>
            <a href="https://${ADMIN_TELEGRAM}" class="status-link">
              ${getStatusText(order.status)}
            </a>
          </p>
        </div>
      </div>
    </body>
    </html>
  `;

  const emailAddress = getAdminEmail();
  const subject = `🔌 Новая заявка #${order.id.slice(-6)} на ${order.totalAmount?.toLocaleString('ru-RU')} ₽`;
  
  console.log('='.repeat(60));
  console.log('[sendOrderNotification] 📧 Отправка уведомления о новой заявке');
  console.log('[sendOrderNotification] Получатель:', emailAddress);
  console.log('[sendOrderNotification] API URL:', EMAIL_API_URL);
  console.log('[sendOrderNotification] API Base:', API_BASE);
  console.log('[sendOrderNotification] VITE_API_URL:', import.meta.env.VITE_API_URL || 'не установлен (используется /api)');
  console.log('[sendOrderNotification] Тема письма:', subject);
  console.log('='.repeat(60));

  // Попытка 1: Отправка через API
  try {
    const emailPayload = {
      to: emailAddress,
      subject,
      html
    };

    // Создаем AbortController для таймаута
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 секунд таймаут

    const response = await fetch(EMAIL_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(emailPayload),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    console.log('[sendOrderNotification] Response status:', response.status);
    console.log('[sendOrderNotification] Response ok:', response.ok);

    if (response.ok) {
      const result = await response.json().catch(() => ({ success: true }));
      console.log('[sendOrderNotification] ✅ Email sent successfully via API:', result);
      console.log('='.repeat(60));
      return; // Успешно отправлено
    }

    const errorText = await response.text().catch(() => 'Unknown error');
    console.warn('[sendOrderNotification] ⚠️ API вернул ошибку:', response.status, errorText);
    throw new Error(`Email API error: ${response.status} - ${errorText}`);
  } catch (apiError) {
    console.error('[sendOrderNotification] ❌ API отправка не удалась:', apiError);
    
    // Попытка 2: Fallback через mailto (откроет почтовый клиент)
    try {
      const emailBody = createEmailBody(order);
      const mailtoLink = `mailto:${emailAddress}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(emailBody)}`;
      
      console.log('[sendOrderNotification] 🔄 Пробуем fallback через mailto...');
      
      // Сохраняем информацию о заявке в localStorage для возможного ручного отправления
      const orderInfo = {
        id: order.id,
        phone: order.phone,
        address: order.address,
        date: order.date,
        time: order.time,
        totalAmount: order.totalAmount,
        items: order.items,
        createdAt: order.createdAt
      };
      
      localStorage.setItem('pending_email_order', JSON.stringify(orderInfo));
      localStorage.setItem('pending_email_address', emailAddress);
      localStorage.setItem('pending_email_subject', subject);
      localStorage.setItem('pending_email_body', emailBody);
      
      console.log('[sendOrderNotification] 📝 Информация о заявке сохранена в localStorage');
      console.log('[sendOrderNotification] 💡 Для отправки письма используйте:');
      console.log(`   mailto:${emailAddress}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(emailBody.substring(0, 100) + '...')}`);

      // ВАЖНО: НЕ открываем mailto автоматически - пользователь может сделать это вручную при необходимости
      console.log('[sendOrderNotification] ℹ️ mailto НЕ открывается автоматически - пользователь может связаться через Telegram');
    } catch (fallbackError) {
      console.error('[sendOrderNotification] ❌ Fallback также не удался:', fallbackError);
    }
    
    console.error('[sendOrderNotification] Проверьте:');
    console.error('  1. Настроен ли API endpoint /api/send-email');
    console.error('  2. Правильно ли настроен nginx proxy (если используется)');
    console.error('  3. Работает ли функция send-email на сервере');
    console.error('  4. Настроены ли переменные YANDEX_SMTP_USER и YANDEX_SMTP_PASSWORD');
    console.error('  5. Проверьте консоль браузера на наличие CORS ошибок');
    console.log('='.repeat(60));
    
    // Не пробрасываем ошибку дальше, чтобы не блокировать создание заявки
  }
}

export async function sendStatusUpdateNotification(order: Order, oldStatus: string): Promise<void> {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 20px; border-radius: 8px 8px 0 0; }
        .content { background: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px; }
        .status-change { background: white; padding: 15px; border-radius: 4px; margin: 15px 0; }
        .old-status { color: #9ca3af; text-decoration: line-through; }
        .new-status { color: #10b981; font-weight: bold; font-size: 18px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>📋 Обновление статуса заявки</h1>
          <div style="font-size: 20px; margin-top: 10px;">Заявка #${order.id.slice(-6)}</div>
        </div>
        
        <div class="content">
          <div class="status-change">
            <p>Статус изменён:</p>
            <div class="old-status">${getStatusText(oldStatus)}</div>
            <div style="font-size: 30px; margin: 10px 0;">↓</div>
            <div class="new-status">${getStatusText(order.status)}</div>
          </div>
          
          <div style="background: white; padding: 15px; border-radius: 4px; margin-top: 15px;">
            <p><strong>📞 Телефон:</strong> ${formatPhone(order.phone)}</p>
            <p><strong>📍 Адрес:</strong> ${order.address}</p>
            <p><strong>💰 Сумма:</strong> ${order.totalAmount?.toLocaleString('ru-RU')} ₽</p>
            ${order.electricianName ? `<p><strong>👷 Исполнитель:</strong> ${order.electricianName}</p>` : ''}
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    const response = await fetch(EMAIL_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: getAdminEmail(),
        subject: `📋 Заявка #${order.id.slice(-6)}: ${getStatusText(order.status)}`,
        html
      })
    });

    if (!response.ok) {
      throw new Error(`Email API error: ${response.status}`);
    }
  } catch (error) {
    console.error('Failed to send status update notification:', error);
  }
}

function getStatusText(status: string): string {
  const statusMap: Record<string, string> = {
    'pending': '⏳ Ожидает подтверждения',
    'confirmed': '✅ Подтверждена',
    'in-progress': '🔧 В работе',
    'completed': '✔️ Завершена'
  };
  return statusMap[status] || status;
}
