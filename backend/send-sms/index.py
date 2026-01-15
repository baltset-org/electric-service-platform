'''
SMS API Endpoint - Отправка SMS через SMS Aero
'''
import json
import os
import requests
from typing import Dict, Any

# SMS Aero настройки
SMSAERO_API_KEY = os.getenv("SMSAERO_API_KEY", "5e9OuAlyzTvfLvrDEiOJurQfs-hSBffg")
SMSAERO_SIGN = os.getenv("SMSAERO_SIGN", "ELECTRO39")

def send_sms(phone: str, message: str) -> Dict[str, Any]:
    """
    Отправка SMS через SMS Aero API
    
    Args:
        phone: Номер телефона в формате +79001234567
        message: Текст сообщения
    
    Returns:
        dict: {"success": bool, "error": str (optional)}
    """
    try:
        # Очистка номера телефона
        phone_clean = phone.replace("+", "").replace(" ", "").replace("-", "").replace("(", "").replace(")", "")
        
        # SMS Aero API endpoint
        url = "https://gate.smsaero.ru/v2/sms/send"
        
        params = {
            "number": phone_clean,
            "text": message,
            "sign": SMSAERO_SIGN
        }
        
        headers = {
            "Authorization": f"Basic {SMSAERO_API_KEY}"
        }
        
        response = requests.get(url, params=params, headers=headers, timeout=10)
        result = response.json()
        
        if result.get("success"):
            return {"success": True}
        else:
            return {"success": False, "error": str(result)}
            
    except Exception as e:
        return {"success": False, "error": str(e)}


def handler(event: Dict[str, Any], context: Any) -> Dict[str, Any]:
    """
    Lambda handler для отправки SMS
    
    Payload:
    {
        "phone": "+79001234567",
        "message": "Текст сообщения"
    }
    """
    method = event.get('httpMethod', 'POST')
    
    # CORS preflight
    if method == 'OPTIONS':
        return {
            'statusCode': 200,
            'headers': {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'POST, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Access-Control-Max-Age': '86400'
            },
            'body': '',
            'isBase64Encoded': False
        }
    
    if method != 'POST':
        return {
            'statusCode': 405,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({'error': 'Method not allowed'}),
            'isBase64Encoded': False
        }
    
    try:
        # Парсинг запроса
        body = json.loads(event.get('body', '{}'))
        phone = body.get('phone')
        message = body.get('message')
        
        if not phone or not message:
            return {
                'statusCode': 400,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'error': 'Phone and message are required'}),
                'isBase64Encoded': False
            }
        
        # Отправка SMS
        result = send_sms(phone, message)
        
        if result['success']:
            return {
                'statusCode': 200,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'success': True}),
                'isBase64Encoded': False
            }
        else:
            return {
                'statusCode': 500,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'success': False, 'error': result.get('error', 'Unknown error')}),
                'isBase64Encoded': False
            }
            
    except Exception as e:
        return {
            'statusCode': 500,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({'error': f'Server error: {str(e)}'}),
            'isBase64Encoded': False
        }
