'''
Business: Интеграция с yClients API для синхронизации заявок
Args: event - dict с httpMethod, body, queryStringParameters
      context - object с request_id
Returns: HTTP response с результатом операции

Режимы работы:
1. POST / - синхронизация заказа в yClients (отправка)
2. POST /?webhook=true - получение обновлений из yClients (webhook)
3. GET /?availability=true&staff_id=123&date=2024-01-15 - доступность мастера
4. GET /?services=true - список услуг
5. GET /?staff=true - список мастеров

Требования:
1. Создайте приложение в Маркетплейсе yClients (непубличное!)
2. Настройте webhook URL в настройках приложения
3. Добавьте переменные окружения:
   - YCLIENTS_PARTNER_TOKEN
   - YCLIENTS_COMPANY_ID
   - DATABASE_URL
'''

import json
import os
import sys
import requests
import psycopg2
import psycopg2.extras
from typing import Dict, Any, Optional, List
from datetime import datetime

# Добавляем путь к текущей директории для импортов
sys.path.insert(0, os.path.dirname(__file__))

try:
    from yclients_api import YClientsAPI, YClientsConfig
    from yclients_mapping import YClientsMapper
    from yclients_sync import YClientsSyncService
except ImportError:
    # Если импорты не работают, определяем классы прямо здесь
    YClientsAPI = None
    YClientsSyncService = None


def handler(event: Dict[str, Any], context: Any) -> Dict[str, Any]:
    """Главный handler для обработки запросов"""
    method: str = event.get('httpMethod', 'GET')
    query_params = event.get('queryStringParameters', {}) or {}
    is_webhook = query_params.get('webhook') == 'true'
    
    if method == 'OPTIONS':
        return {
            'statusCode': 200,
            'headers': {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-YClients-Signature',
                'Access-Control-Max-Age': '86400'
            },
            'body': '',
            'isBase64Encoded': False
        }
    
    try:
        if is_webhook and method == 'POST':
            return handle_webhook(event, context)
        elif method == 'POST':
            return handle_create_sync(event, context)
        elif method == 'GET':
            return handle_get(event, query_params)
        else:
            return {
                'statusCode': 405,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'error': 'Method not allowed'}),
                'isBase64Encoded': False
            }
    except Exception as e:
        return {
            'statusCode': 500,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({'error': f'Server error: {str(e)}'}),
            'isBase64Encoded': False
        }


def handle_webhook(event: Dict[str, Any], context: Any) -> Dict[str, Any]:
    """Обработка webhook от yClients"""
    try:
        body_data = json.loads(event.get('body', '{}'))
        
        webhook_event = body_data.get('event') or body_data.get('type')
        record_data = body_data.get('record') or body_data.get('data', {})
        
        if not webhook_event or not record_data:
            return {
                'statusCode': 200,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'success': True, 'message': 'Webhook accepted but no action needed'}),
                'isBase64Encoded': False
            }
        
        if YClientsSyncService:
            sync_service = YClientsSyncService()
            result = sync_service.sync_from_yclients_webhook({
                'event': webhook_event,
                'record_id': record_data.get('id'),
                **record_data
            })
        else:
            # Упрощенная обработка без полной синхронизации
            result = {'success': True, 'message': 'Webhook received, sync service not available'}
        
        return {
            'statusCode': 200,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps(result),
            'isBase64Encoded': False
        }
        
    except Exception as e:
        return {
            'statusCode': 500,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({'error': f'Error processing webhook: {str(e)}'}),
            'isBase64Encoded': False
        }


def handle_create_sync(event: Dict[str, Any], context: Any) -> Dict[str, Any]:
    """Создание или синхронизация заказа в yClients"""
    try:
        body_data = json.loads(event.get('body', '{}'))

        # Проверяем тип операции
        operation_type = body_data.get('operation_type')

        # Создание категории
        if operation_type == 'create_category':
            return handle_create_category(body_data)

        # Создание услуги
        if operation_type == 'create_service':
            return handle_create_service(body_data)

        # Синхронизация заказа (по умолчанию)
        if not body_data.get('order_uid'):
            return {
                'statusCode': 400,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'error': 'order_uid is required'}),
                'isBase64Encoded': False
            }

        if YClientsSyncService:
            sync_service = YClientsSyncService()
            result = sync_service.sync_order_to_yclients(body_data)
        else:
            # Упрощенная версия без полной синхронизации
            result = simple_sync_to_yclients(body_data)

        return {
            'statusCode': 200,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps(result),
            'isBase64Encoded': False
        }

    except ValueError as e:
        return {
            'statusCode': 400,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({'error': f'Validation error: {str(e)}'}),
            'isBase64Encoded': False
        }
    except Exception as e:
        return {
            'statusCode': 500,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({'error': f'Error syncing order: {str(e)}'}),
            'isBase64Encoded': False
        }


def handle_create_category(data: Dict[str, Any]) -> Dict[str, Any]:
    """Создание категории в YClients"""
    try:
        if not data.get('title'):
            return {
                'statusCode': 400,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'error': 'title is required'}),
                'isBase64Encoded': False
            }

        if YClientsAPI:
            api = YClientsAPI()
            result = api.create_service_category(
                title=data['title'],
                sex=data.get('sex', 0)
            )
            return {
                'statusCode': 200,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'success': True, 'data': result}),
                'isBase64Encoded': False
            }
        else:
            return {
                'statusCode': 500,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'error': 'YClients API not available'}),
                'isBase64Encoded': False
            }
    except Exception as e:
        return {
            'statusCode': 500,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({'error': f'Error creating category: {str(e)}'}),
            'isBase64Encoded': False
        }


def handle_create_service(data: Dict[str, Any]) -> Dict[str, Any]:
    """Создание услуги в YClients"""
    try:
        if not data.get('title'):
            return {
                'statusCode': 400,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'error': 'title is required'}),
                'isBase64Encoded': False
            }

        if YClientsAPI:
            api = YClientsAPI()
            result = api.create_service(
                title=data['title'],
                category_id=data.get('category_id'),
                price_min=data.get('price_min', 0),
                price_max=data.get('price_max', 0),
                duration=data.get('duration', 60)
            )
            return {
                'statusCode': 200,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'success': True, 'data': result}),
                'isBase64Encoded': False
            }
        else:
            return {
                'statusCode': 500,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'error': 'YClients API not available'}),
                'isBase64Encoded': False
            }
    except Exception as e:
        return {
            'statusCode': 500,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({'error': f'Error creating service: {str(e)}'}),
            'isBase64Encoded': False
        }


def simple_sync_to_yclients(order_data: Dict[str, Any]) -> Dict[str, Any]:
    """Упрощенная синхронизация без полного сервиса"""
    try:
        partner_token = os.environ.get('YCLIENTS_PARTNER_TOKEN')
        company_id = os.environ.get('YCLIENTS_COMPANY_ID')
        api_url = os.environ.get('YCLIENTS_API_URL', 'https://api.yclients.com/api/v1')
        
        if not partner_token or not company_id:
            return {
                'success': False,
                'error': 'YCLIENTS_PARTNER_TOKEN или YCLIENTS_COMPANY_ID не установлены'
            }
        
        # Получаем или создаем клиента
        client_phone = order_data.get('customer_phone', '').replace('+', '').replace(' ', '')
        client_name = order_data.get('customer_name', 'Не указано')
        
        # Поиск клиента
        search_url = f"{api_url}/company/{company_id}/clients/search"
        headers = {
            'Authorization': f'Bearer {partner_token}',
            'Accept': 'application/vnd.yclients.v2+json',
            'Content-Type': 'application/json'
        }
        
        search_response = requests.post(search_url, json={'phone': client_phone}, headers=headers, timeout=10)
        
        if search_response.status_code == 200:
            clients = search_response.json().get('data', [])
            client_id = clients[0]['id'] if clients else None
        else:
            client_id = None
        
        # Создаем клиента если не найден
        if not client_id:
            create_url = f"{api_url}/company/{company_id}/clients"
            create_data = {'name': client_name, 'phone': client_phone}
            create_response = requests.post(create_url, json=create_data, headers=headers, timeout=10)
            
            if create_response.status_code in [200, 201]:
                client_id = create_response.json().get('data', {}).get('id')
            else:
                return {'success': False, 'error': f'Не удалось создать клиента: {create_response.text}'}
        
        # Получаем список мастеров для определения staff_id
        staff_id = None
        if order_data.get('assigned_to'):
            # Если мастер уже назначен, используем его ID
            staff_id = int(order_data['assigned_to']) if str(order_data['assigned_to']).isdigit() else None

        # Если мастер не назначен, получаем первого доступного активного мастера
        if not staff_id:
            staff_url = f"{api_url}/company/{company_id}/staff"
            staff_response = requests.get(staff_url, headers=headers, timeout=10)

            if staff_response.status_code == 200:
                staff_list = staff_response.json().get('data', [])
                # Ищем первого активного мастера
                for staff_member in staff_list:
                    if staff_member.get('fired', 0) == 0:  # Не уволен
                        staff_id = staff_member.get('id')
                        break

        # Если всё ещё нет staff_id, возвращаем ошибку
        if not staff_id:
            return {
                'success': False,
                'error': 'Нет доступных мастеров для записи. Пожалуйста, добавьте мастеров в расписание YClients или назначьте мастера вручную.'
            }

        # Создаем запись
        record_url = f"{api_url}/company/{company_id}/book_record"
        datetime_str = f"{order_data.get('scheduled_date', '')} {order_data.get('scheduled_time', '10:00')}:00"

        record_data = {
            'client_id': client_id,
            'datetime': datetime_str,
            'staff_id': staff_id
        }

        # Добавляем дополнительные поля если есть
        if order_data.get('items') and len(order_data['items']) > 0:
            # Добавляем первую услугу из заказа
            record_data['services'] = [{'id': 0, 'title': order_data['items'][0].get('name', 'Электромонтажные работы')}]

        if order_data.get('client_notes'):
            record_data['comment'] = order_data['client_notes']

        record_response = requests.post(record_url, json=record_data, headers=headers, timeout=10)
        
        if record_response.status_code in [200, 201]:
            record = record_response.json().get('data', {})
            return {
                'success': True,
                'yclients_record_id': record.get('id'),
                'yclients_client_id': client_id
            }
        else:
            return {'success': False, 'error': f'Не удалось создать запись: {record_response.text}'}
            
    except Exception as e:
        return {'success': False, 'error': str(e)}


def handle_get(event: Dict[str, Any], query_params: Dict[str, Any]) -> Dict[str, Any]:
    """Обработка GET запросов"""
    try:
        partner_token = os.environ.get('YCLIENTS_PARTNER_TOKEN')
        company_id = os.environ.get('YCLIENTS_COMPANY_ID')
        api_url = os.environ.get('YCLIENTS_API_URL', 'https://api.yclients.com/api/v1')
        
        if not partner_token or not company_id:
            return {
                'statusCode': 500,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'error': 'YCLIENTS_PARTNER_TOKEN или YCLIENTS_COMPANY_ID не установлены'}),
                'isBase64Encoded': False
            }
        
        headers = {
            'Authorization': f'Bearer {partner_token}',
            'Accept': 'application/vnd.yclients.v2+json',
            'Content-Type': 'application/json'
        }
        
        # Получение списка услуг
        if query_params.get('services') or query_params.get('type') == 'services':
            url = f"{api_url}/company/{company_id}/services"
            response = requests.get(url, headers=headers, timeout=10)
            
            if response.status_code == 200:
                return {
                    'statusCode': 200,
                    'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                    'body': json.dumps({'data': response.json().get('data', [])}),
                    'isBase64Encoded': False
                }
            else:
                return {
                    'statusCode': response.status_code,
                    'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                    'body': json.dumps({'error': response.text}),
                    'isBase64Encoded': False
                }
        
        # Получение списка мастеров
        elif query_params.get('staff') or query_params.get('type') == 'staff':
            url = f"{api_url}/company/{company_id}/staff"
            response = requests.get(url, headers=headers, timeout=10)
            
            if response.status_code == 200:
                return {
                    'statusCode': 200,
                    'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                    'body': json.dumps({'data': response.json().get('data', [])}),
                    'isBase64Encoded': False
                }
            else:
                return {
                    'statusCode': response.status_code,
                    'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                    'body': json.dumps({'error': response.text}),
                    'isBase64Encoded': False
                }
        
        # Получение доступности
        elif query_params.get('availability') or query_params.get('staff_id'):
            staff_id = query_params.get('staff_id')
            date = query_params.get('date')
            
            if not staff_id or not date:
                return {
                    'statusCode': 400,
                    'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                    'body': json.dumps({'error': 'staff_id and date are required'}),
                    'isBase64Encoded': False
                }
            
            url = f"{api_url}/company/{company_id}/staff/{staff_id}/available_sessions"
            params = {'date': date}
            response = requests.get(url, params=params, headers=headers, timeout=10)
            
            if response.status_code == 200:
                return {
                    'statusCode': 200,
                    'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                    'body': json.dumps({'data': response.json().get('data', {})}),
                    'isBase64Encoded': False
                }
            else:
                return {
                    'statusCode': response.status_code,
                    'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                    'body': json.dumps({'error': response.text}),
                    'isBase64Encoded': False
                }
        
        else:
            return {
                'statusCode': 400,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({
                    'error': 'Invalid query parameters',
                    'available_endpoints': [
                        '?services=true',
                        '?staff=true',
                        '?availability=true&staff_id=123&date=2024-01-15'
                    ]
                }),
                'isBase64Encoded': False
            }
            
    except Exception as e:
        return {
            'statusCode': 500,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({'error': f'Error processing request: {str(e)}'}),
            'isBase64Encoded': False
        }





