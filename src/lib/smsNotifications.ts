/**
 * SMS уведомления через SMS Aero API
 * Отправка SMS клиентам на разных этапах заказа
 */

const API_BASE = import.meta.env.VITE_API_URL || '/api';
const SMS_API_ENDPOINT = `${API_BASE}/send-sms`;

/**
 * Отправка SMS через backend proxy
 */
async function sendSMS(phone: string, message: string): Promise<boolean> {
  try {
    const response = await fetch(SMS_API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        phone,
        message
      })
    });

    if (!response.ok) {
      throw new Error(`SMS API error: ${response.status}`);
    }

    const result = await response.json();
    return result.success === true;
  } catch (error) {
    console.error('Failed to send SMS:', error);
    return false;
  }
}

/**
 * ПЕРВОЕ SMS: Заявка получена
 * Формат: "Заявка '#номер' принята"
 */
export async function sendOrderReceivedSMS(phone: string, orderId: string): Promise<void> {
  // Форматируем ID для отображения (последние 6 символов)
  const shortOrderId = orderId.slice(-6);
  const message = `Заявка '${shortOrderId}' принята`;
  
  const success = await sendSMS(phone, message);
  
  if (success) {
    console.log(`✅ SMS отправлена: Заявка принята (${phone})`);
  } else {
    console.error(`❌ Не удалось отправить SMS о принятии заявки (${phone})`);
  }
}

/**
 * ВТОРОЕ SMS: Исполнитель назначен, ожидайте мастера
 * Формат: "28 ноября 2025 с 18:00 до 20:00 ожидайте специалиста по заявке 4965086, electro39.ru"
 */
export async function sendExecutorAssignedSMS(
  phone: string,
  orderId: string,
  date: string,
  timeStart: string,
  timeEnd: string
): Promise<void> {
  const shortOrderId = orderId.slice(-6);
  
  // Форматируем дату в читаемый формат "28 ноября 2025"
  const formattedDate = formatDateRussian(date);
  
  const message = `${formattedDate} с ${timeStart} до ${timeEnd} ожидайте специалиста по заявке ${shortOrderId}, electro39.ru`;
  
  const success = await sendSMS(phone, message);
  
  if (success) {
    console.log(`✅ SMS отправлена: Мастер назначен (${phone})`);
  } else {
    console.error(`❌ Не удалось отправить SMS о назначении мастера (${phone})`);
  }
}

/**
 * Форматирование даты в русский формат
 * "2025-11-28" -> "28 ноября 2025"
 */
function formatDateRussian(dateStr: string): string {
  const months = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
  ];
  
  const date = new Date(dateStr);
  const day = date.getDate();
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  
  return `${day} ${month} ${year}`;
}
