'''
YClients Sync Service
Сервис для синхронизации заказов с yClients
'''

import os
import json
import sys
import psycopg2
import psycopg2.extras
from typing import Dict, Any, Optional
from datetime import datetime

# Добавляем путь для импортов
sys.path.insert(0, os.path.dirname(__file__))

try:
    from yclients_api import YClientsAPI
    from yclients_mapping import YClientsMapper
except ImportError:
    # Если импорты не работают, определяем базовые классы
    YClientsAPI = None
    YClientsMapper = None


class YClientsSyncService:
    """Сервис синхронизации с yClients"""
    
    def __init__(self):
        self.api = YClientsAPI()
        self.mapper = YClientsMapper()
        self.db_url = os.environ.get('DATABASE_URL')
        if not self.db_url:
            raise ValueError('DATABASE_URL не установлен в переменных окружения')
    
    def _get_db_connection(self):
        """Получить соединение с БД"""
        return psycopg2.connect(self.db_url)
    
    def sync_order_to_yclients(self, order_data: Dict[str, Any]) -> Dict[str, Any]:
        """Синхронизировать заказ в yClients"""
        conn = None
        try:
            conn = self._get_db_connection()
            cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
            
            order_uid = order_data.get('order_uid')
            company_id = int(os.environ.get('YCLIENTS_COMPANY_ID', 0))
            
            # Проверяем, существует ли уже связь
            cur.execute("""
                SELECT * FROM t_p78209571_electric_service_aut.yclients_records
                WHERE order_uid = %s AND yclients_company_id = %s
            """, (order_uid, company_id))
            
            existing_record = cur.fetchone()
            
            # Получаем или создаем клиента в yClients
            client = self.api.get_or_create_client(
                name=order_data.get('customer_name', 'Не указано'),
                phone=order_data.get('customer_phone', ''),
                email=order_data.get('customer_email')
            )
            
            if not client or 'id' not in client:
                raise Exception('Не удалось создать или найти клиента в yClients')
            
            client_id = client['id']
            
            # Получаем маппинг услуг (упрощенная версия - берем первую услугу)
            service_id = None
            staff_id = None
            
            # Если есть привязка мастера, получаем его ID в yClients
            if order_data.get('assigned_to'):
                staff_mapping = self._get_staff_mapping(cur, order_data['assigned_to'], company_id)
                if staff_mapping:
                    staff_id = staff_mapping['yclients_staff_id']
            
            # Создаем запись в yClients
            yclients_record_data = self.mapper.map_order_to_yclients_record(
                order_data=order_data,
                client_id=client_id,
                service_id=service_id,
                staff_id=staff_id
            )
            
            if existing_record and existing_record.get('yclients_record_id'):
                # Обновляем существующую запись
                record_id = existing_record['yclients_record_id']
                yclients_record = self.api.update_record(
                    record_id=record_id,
                    staff_id=staff_id,
                    datetime=yclients_record_data.get('datetime'),
                    status=yclients_record_data.get('attendance'),
                    comment=yclients_record_data.get('comment')
                )
            else:
                # Создаем новую запись
                yclients_record = self.api.create_record(**yclients_record_data)
            
            if not yclients_record or 'id' not in yclients_record:
                raise Exception('Не удалось создать запись в yClients')
            
            record_id = yclients_record['id']
            
            # Сохраняем связь в БД
            if existing_record:
                cur.execute("""
                    UPDATE t_p78209571_electric_service_aut.yclients_records
                    SET yclients_record_id = %s,
                        yclients_client_id = %s,
                        sync_status = 'synced',
                        last_synced_at = NOW(),
                        last_error = NULL,
                        updated_at = NOW()
                    WHERE id = %s
                """, (record_id, client_id, existing_record['id']))
            else:
                cur.execute("""
                    INSERT INTO t_p78209571_electric_service_aut.yclients_records
                    (order_id, order_uid, yclients_record_id, yclients_client_id, 
                     yclients_company_id, sync_status, last_synced_at, created_at, updated_at)
                    VALUES (
                        (SELECT id FROM t_p78209571_electric_service_aut.orders WHERE order_uid = %s LIMIT 1),
                        %s, %s, %s, %s, 'synced', NOW(), NOW(), NOW()
                    )
                """, (order_uid, order_uid, record_id, client_id, company_id))
            
            # Обновляем заказ в основной таблице
            cur.execute("""
                UPDATE t_p78209571_electric_service_aut.orders
                SET yclients_record_id = %s,
                    yclients_client_id = %s,
                    yclients_sync_status = 'synced',
                    yclients_last_sync_at = NOW()
                WHERE order_uid = %s
            """, (record_id, client_id, order_uid))
            
            # Сохраняем в историю синхронизации
            cur.execute("""
                INSERT INTO t_p78209571_electric_service_aut.yclients_sync_history
                (order_id, order_uid, yclients_record_id, sync_type, sync_direction,
                 sync_status, request_data, response_data, created_at)
                VALUES (
                    (SELECT id FROM t_p78209571_electric_service_aut.orders WHERE order_uid = %s LIMIT 1),
                    %s, %s, 'create', 'site_to_yclients', 'success',
                    %s, %s, NOW()
                )
            """, (
                order_uid,
                order_uid,
                record_id,
                json.dumps(order_data),
                json.dumps(yclients_record)
            ))
            
            conn.commit()
            cur.close()
            
            return {
                'success': True,
                'yclients_record_id': record_id,
                'yclients_client_id': client_id,
                'sync_status': 'synced'
            }
            
        except Exception as e:
            if conn:
                conn.rollback()
            
            # Сохраняем ошибку в историю
            try:
                cur.execute("""
                    INSERT INTO t_p78209571_electric_service_aut.yclients_sync_history
                    (order_id, order_uid, sync_type, sync_direction, sync_status,
                     error_message, request_data, created_at)
                    VALUES (
                        (SELECT id FROM t_p78209571_electric_service_aut.orders 
                         WHERE order_uid = %s LIMIT 1),
                        %s, 'create', 'site_to_yclients', 'error',
                        %s, %s, NOW()
                    )
                """, (
                    order_data.get('order_uid'),
                    order_data.get('order_uid'),
                    str(e),
                    json.dumps(order_data)
                ))
                if conn:
                    conn.commit()
            except:
                pass
            
            raise Exception(f'Ошибка синхронизации заказа с yClients: {str(e)}')
        finally:
            if conn:
                conn.close()
    
    def sync_from_yclients_webhook(self, webhook_data: Dict[str, Any]) -> Dict[str, Any]:
        """Синхронизировать данные из webhook yClients"""
        conn = None
        try:
            conn = self._get_db_connection()
            cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
            
            record_id = webhook_data.get('record_id') or webhook_data.get('id')
            if not record_id:
                return {'success': False, 'error': 'record_id не найден в webhook данных'}
            
            # Получаем запись из yClients
            yclients_record = self.api.get_record(record_id)
            
            if not yclients_record:
                return {'success': False, 'error': 'Запись не найдена в yClients'}
            
            # Ищем связь в БД
            cur.execute("""
                SELECT * FROM t_p78209571_electric_service_aut.yclients_records
                WHERE yclients_record_id = %s
            """, (record_id,))
            
            db_record = cur.fetchone()
            
            if not db_record:
                # Если связи нет, создаем новый заказ на сайте из записи yClients
                order_data = self.mapper.map_yclients_record_to_order(yclients_record)
                
                # Сохраняем заказ в БД (упрощенная версия)
                cur.execute("""
                    INSERT INTO t_p78209571_electric_service_aut.orders
                    (order_uid, customer_name, customer_phone, customer_email,
                     address, scheduled_date, scheduled_time, items, total_price,
                     status, yclients_record_id, yclients_client_id,
                     yclients_sync_status, created_at, updated_at)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'synced', NOW(), NOW())
                    RETURNING id
                """, (
                    order_data['order_uid'],
                    order_data['customer_name'],
                    order_data['customer_phone'],
                    order_data['customer_email'],
                    order_data['address'],
                    order_data['scheduled_date'],
                    order_data['scheduled_time'],
                    json.dumps(order_data['items']),
                    order_data['total_price'],
                    order_data['status'],
                    record_id,
                    yclients_record.get('client', {}).get('id')
                ))
                
                order_db_id = cur.fetchone()[0]
                
                # Создаем связь
                company_id = int(os.environ.get('YCLIENTS_COMPANY_ID', 0))
                cur.execute("""
                    INSERT INTO t_p78209571_electric_service_aut.yclients_records
                    (order_id, order_uid, yclients_record_id, yclients_client_id,
                     yclients_company_id, sync_status, last_synced_at, created_at, updated_at)
                    VALUES (%s, %s, %s, %s, %s, 'synced', NOW(), NOW(), NOW())
                """, (
                    order_db_id,
                    order_data['order_uid'],
                    record_id,
                    yclients_record.get('client', {}).get('id'),
                    company_id
                ))
            else:
                # Обновляем существующий заказ
                order_data = self.mapper.map_yclients_record_to_order(
                    yclients_record,
                    db_record['order_uid']
                )
                
                # Обновляем статус и другие поля
                cur.execute("""
                    UPDATE t_p78209571_electric_service_aut.orders
                    SET status = %s,
                        scheduled_date = %s,
                        scheduled_time = %s,
                        assigned_to = %s,
                        assigned_to_name = %s,
                        yclients_sync_status = 'synced',
                        yclients_last_sync_at = NOW(),
                        updated_at = NOW()
                    WHERE order_uid = %s
                """, (
                    order_data['status'],
                    order_data['scheduled_date'],
                    order_data['scheduled_time'],
                    order_data.get('assigned_to'),
                    order_data.get('assigned_to_name'),
                    db_record['order_uid']
                ))
            
            # Сохраняем в историю
            cur.execute("""
                INSERT INTO t_p78209571_electric_service_aut.yclients_sync_history
                (order_id, order_uid, yclients_record_id, sync_type, sync_direction,
                 sync_status, request_data, response_data, created_at)
                VALUES (
                    (SELECT id FROM t_p78209571_electric_service_aut.orders 
                     WHERE order_uid = %s LIMIT 1),
                    %s, %s, 'webhook', 'yclients_to_site', 'success',
                    %s, %s, NOW()
                )
            """, (
                db_record['order_uid'] if db_record else order_data['order_uid'],
                db_record['order_uid'] if db_record else order_data['order_uid'],
                record_id,
                json.dumps(webhook_data),
                json.dumps(yclients_record)
            ))
            
            conn.commit()
            cur.close()
            
            return {
                'success': True,
                'order_uid': db_record['order_uid'] if db_record else order_data['order_uid']
            }
            
        except Exception as e:
            if conn:
                conn.rollback()
            
            # Сохраняем ошибку в историю
            try:
                cur.execute("""
                    INSERT INTO t_p78209571_electric_service_aut.yclients_sync_history
                    (order_uid, sync_type, sync_direction, sync_status,
                     error_message, request_data, created_at)
                    VALUES (%s, 'webhook', 'yclients_to_site', 'error',
                            %s, %s, NOW())
                """, (
                    webhook_data.get('order_uid', 'unknown'),
                    str(e),
                    json.dumps(webhook_data)
                ))
                if conn:
                    conn.commit()
            except:
                pass
            
            raise Exception(f'Ошибка обработки webhook от yClients: {str(e)}')
        finally:
            if conn:
                conn.close()
    
    def _get_staff_mapping(self, cur, staff_id: str, company_id: int) -> Optional[Dict[str, Any]]:
        """Получить маппинг мастера из БД"""
        cur.execute("""
            SELECT * FROM t_p78209571_electric_service_aut.staff_yclients_mapping
            WHERE staff_id = %s AND yclients_company_id = %s AND is_active = true
        """, (staff_id, company_id))
        return cur.fetchone()
    
    def _get_service_mapping(self, cur, service_name: str, company_id: int) -> Optional[Dict[str, Any]]:
        """Получить маппинг услуги из БД"""
        cur.execute("""
            SELECT * FROM t_p78209571_electric_service_aut.service_yclients_mapping
            WHERE service_name = %s AND yclients_company_id = %s AND is_active = true
        """, (service_name, company_id))
        return cur.fetchone()

