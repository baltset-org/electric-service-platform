'''
YClients Mapping
Маппинг данных между сайтом и yClients API
'''

from typing import Dict, Any, Optional
from datetime import datetime


class YClientsMapper:
    """Класс для маппинга данных между сайтом и yClients"""
    
    # Маппинг статусов сайта → yClients (attendance field)
    STATUS_TO_YCLIENTS = {
        'pending': 0,      # Новая
        'confirmed': 1,    # Подтверждена
        'in-progress': 2,  # В работе
        'completed': 3,    # Завершена
        'cancelled': 4     # Отменена
    }
    
    # Маппинг статусов yClients → сайт
    STATUS_FROM_YCLIENTS = {
        0: 'pending',
        1: 'confirmed',
        2: 'in-progress',
        3: 'completed',
        4: 'cancelled'
    }
    
    @staticmethod
    def normalize_phone(phone: str) -> str:
        """Нормализовать номер телефона"""
        # Убираем все символы кроме цифр
        normalized = ''.join(filter(str.isdigit, phone))
        
        # Если номер начинается с 8, заменяем на 7
        if normalized.startswith('8') and len(normalized) == 11:
            normalized = '7' + normalized[1:]
        
        # Если номер короче 11 цифр, добавляем 7 в начало
        if len(normalized) == 10:
            normalized = '7' + normalized
        
        return normalized
    
    @staticmethod
    def format_datetime(date: str, time: str) -> str:
        """Форматировать дату и время для yClients API"""
        # Формат yClients: "YYYY-MM-DD HH:MM:SS"
        try:
            # Если дата в формате "YYYY-MM-DD"
            if len(date) == 10:
                # Если время в формате "HH:MM"
                if len(time) == 5:
                    return f"{date} {time}:00"
                elif len(time) == 8:  # "HH:MM:SS"
                    return f"{date} {time}"
                else:
                    return f"{date} 10:00:00"  # По умолчанию
            return date
        except:
            return datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    
    @staticmethod
    def map_order_to_yclients_record(
        order_data: Dict[str, Any],
        client_id: int,
        service_id: Optional[int] = None,
        staff_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """Преобразовать заказ сайта в запись yClients"""
        record = {
            'client_id': client_id
        }
        
        # Дата и время
        if order_data.get('scheduled_date') and order_data.get('scheduled_time'):
            record['datetime'] = YClientsMapper.format_datetime(
                order_data['scheduled_date'],
                order_data['scheduled_time']
            )
        elif order_data.get('scheduled_date'):
            record['datetime'] = YClientsMapper.format_datetime(
                order_data['scheduled_date'],
                '10:00'
            )
        
        # Мастер
        if staff_id:
            record['staff_id'] = staff_id
        
        # Услуга
        if service_id:
            record['services'] = [{'id': service_id}]
        elif order_data.get('items') and len(order_data['items']) > 0:
            # Берем первую услугу из заказа
            first_item = order_data['items'][0]
            # Если есть yclients_service_id в item, используем его
            if first_item.get('yclients_service_id'):
                record['services'] = [{'id': first_item['yclients_service_id']}]
        
        # Комментарий
        comment_parts = []
        if order_data.get('customer_name'):
            comment_parts.append(f"Клиент: {order_data['customer_name']}")
        if order_data.get('address'):
            comment_parts.append(f"Адрес: {order_data['address']}")
        if order_data.get('client_notes'):
            comment_parts.append(f"Заметки: {order_data['client_notes']}")
        
        if order_data.get('items'):
            items_text = ', '.join([
                f"{item.get('name', 'Услуга')} x{item.get('quantity', 1)}"
                for item in order_data['items']
            ])
            comment_parts.append(f"Услуги: {items_text}")
        
        if order_data.get('total_price'):
            comment_parts.append(f"Сумма: {order_data['total_price']}₽")
        
        if comment_parts:
            record['comment'] = '\n'.join(comment_parts)
        
        # Статус
        site_status = order_data.get('status', 'pending')
        record['attendance'] = YClientsMapper.STATUS_TO_YCLIENTS.get(site_status, 0)
        
        return record
    
    @staticmethod
    def map_yclients_record_to_order(
        yclients_record: Dict[str, Any],
        order_uid: Optional[str] = None
    ) -> Dict[str, Any]:
        """Преобразовать запись yClients в заказ сайта"""
        # Извлекаем данные из записи yClients
        client = yclients_record.get('client', {})
        staff = yclients_record.get('staff', {})
        services = yclients_record.get('services', [])
        
        # Дата и время
        datetime_str = yclients_record.get('datetime', '')
        date = ''
        time = ''
        if datetime_str:
            parts = datetime_str.split(' ')
            if len(parts) >= 1:
                date = parts[0]
            if len(parts) >= 2:
                time = parts[1][:5]  # Берем только HH:MM
        
        # Статус
        attendance = yclients_record.get('attendance', 0)
        status = YClientsMapper.STATUS_FROM_YCLIENTS.get(attendance, 'pending')
        
        # Услуги
        items = []
        for service in services:
            items.append({
                'name': service.get('title', 'Услуга'),
                'quantity': 1,
                'price': service.get('price', 0)
            })
        
        return {
            'order_uid': order_uid or f"YC-{yclients_record.get('id', '')}",
            'customer_name': client.get('name', ''),
            'customer_phone': client.get('phone', ''),
            'customer_email': client.get('email', ''),
            'address': yclients_record.get('comment', ''),  # Адрес в комментарии
            'scheduled_date': date,
            'scheduled_time': time,
            'items': items,
            'total_price': yclients_record.get('price', 0),
            'status': status,
            'assigned_to': str(staff.get('id', '')) if staff else None,
            'assigned_to_name': staff.get('name', '') if staff else None,
            'client_notes': yclients_record.get('comment', '')
        }
    
    @staticmethod
    def map_status_to_yclients(site_status: str) -> int:
        """Преобразовать статус сайта в статус yClients"""
        return YClientsMapper.STATUS_TO_YCLIENTS.get(site_status, 0)
    
    @staticmethod
    def map_status_from_yclients(yclients_status: int) -> str:
        """Преобразовать статус yClients в статус сайта"""
        return YClientsMapper.STATUS_FROM_YCLIENTS.get(yclients_status, 'pending')
    
    @staticmethod
    def map_service_to_yclients(service_name: str, mapping_table: Dict[str, int]) -> Optional[int]:
        """Найти ID услуги yClients по названию услуги сайта"""
        return mapping_table.get(service_name.lower())
    
    @staticmethod
    def map_staff_to_yclients(staff_id: str, mapping_table: Dict[str, int]) -> Optional[int]:
        """Найти ID мастера yClients по ID мастера сайта"""
        return mapping_table.get(staff_id)





