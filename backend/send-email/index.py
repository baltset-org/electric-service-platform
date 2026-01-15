'''
Business: Отправка email уведомлений через Yandex SMTP
Args: event с body содержащим to, subject, html
Returns: Статус отправки письма
Version: 1.1
'''

import json
import smtplib
import os
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Dict, Any


def handler(event: Dict[str, Any], context: Any) -> Dict[str, Any]:
    method: str = event.get('httpMethod', 'POST')
    
    # Handle CORS
    if method == 'OPTIONS':
        return {
            'statusCode': 200,
            'headers': {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'POST, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Access-Control-Max-Age': '86400'
            },
            'body': ''
        }
    
    if method != 'POST':
        return {
            'statusCode': 405,
            'headers': {'Content-Type': 'application/json'},
            'body': json.dumps({'error': 'Method not allowed'})
        }
    
    # Parse request
    body_data = json.loads(event.get('body', '{}'))

    # Проверяем, какой формат данных пришел
    # Новый формат: данные заявки (name, phone, services, etc.)
    # Старый формат: готовое письмо (to, subject, html)

    if 'name' in body_data and 'services' in body_data:
        # Новый формат - данные заявки
        name = body_data.get('name', '')
        phone = body_data.get('phone', '')
        email = body_data.get('email', '')
        services = body_data.get('services', [])
        total_price = body_data.get('totalPrice', 0)
        datetime = body_data.get('datetime', '')
        address = body_data.get('address', '')
        comment = body_data.get('comment', '')

        print(f"Получена заявка от {name}, телефон: {phone}")

        # Формируем HTML письмо
        services_html = '<br>'.join([f'• {service}' for service in services])

        html_content = f'''
        <html>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
            <h2 style="color: #2563eb;">Новая заявка с сайта БАЛТСЕТЬ</h2>

            <div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <h3 style="margin-top: 0; color: #1f2937;">Контактная информация</h3>
                <p><strong>Имя:</strong> {name}</p>
                <p><strong>Телефон:</strong> <a href="tel:{phone}">{phone}</a></p>
                {f'<p><strong>Email:</strong> <a href="mailto:{email}">{email}</a></p>' if email else ''}
                <p><strong>Дата и время:</strong> {datetime}</p>
                <p><strong>Адрес:</strong> {address}</p>
            </div>

            <div style="background-color: #eff6ff; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <h3 style="margin-top: 0; color: #1f2937;">Услуги</h3>
                <div style="margin: 10px 0;">
                    {services_html}
                </div>
                <p style="font-size: 18px; font-weight: bold; color: #059669; margin-top: 15px;">
                    ИТОГО: {total_price} ₽
                </p>
            </div>

            {f'<div style="background-color: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0;"><h3 style="margin-top: 0; color: #92400e;">Комментарий</h3><p>{comment}</p></div>' if comment else ''}

            <hr style="border: none; border-top: 2px solid #e5e7eb; margin: 30px 0;">

            <p style="color: #6b7280; font-size: 12px;">
                Письмо отправлено автоматически с сайта electro39.ru<br>
                Дата отправки: {datetime}
            </p>
        </body>
        </html>
        '''

        to_email = 'electro.me@yandex.ru'
        subject = f'Новая заявка от {name} ({phone})'

    else:
        # Старый формат - готовое письмо
        to_email = body_data.get('to', '')
        subject = body_data.get('subject', 'Уведомление')
        html_content = body_data.get('html', '')

        print(f"Получен запрос на отправку email: to={to_email}, subject={subject}")

    # Общая проверка для обоих форматов
    if not to_email or not html_content:
        return {
            'statusCode': 400,
            'headers': {'Content-Type': 'application/json'},
            'body': json.dumps({'error': 'Missing required fields: to, html or name, services'})
        }
    
    # Get credentials from env
    smtp_user = os.environ.get('YANDEX_SMTP_USER', '').strip()
    smtp_password = os.environ.get('YANDEX_SMTP_PASSWORD', '').strip().replace(' ', '')
    
    print(f"SMTP user: {smtp_user}")
    print(f"Password length: {len(smtp_password)}")
    print(f"Password first 4 chars: {smtp_password[:4] if len(smtp_password) >= 4 else 'too short'}")
    
    if not smtp_user or not smtp_password:
        return {
            'statusCode': 500,
            'headers': {'Content-Type': 'application/json'},
            'body': json.dumps({'error': 'SMTP credentials not configured'})
        }
    
    # Create message
    msg = MIMEMultipart('alternative')
    msg['Subject'] = subject
    msg['From'] = smtp_user
    msg['To'] = to_email
    
    html_part = MIMEText(html_content, 'html', 'utf-8')
    msg.attach(html_part)
    
    # Send email
    try:
        print(f"Подключение к SMTP серверу через порт 587...")
        server = smtplib.SMTP('smtp.yandex.ru', 587)
        server.starttls()
        print(f"Авторизация для {smtp_user}...")
        server.login(smtp_user, smtp_password)
        print(f"Отправка письма на {to_email}...")
        server.send_message(msg)
        server.quit()
        
        print(f"Письмо успешно отправлено на {to_email}")
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({'success': True, 'message': 'Email sent'})
        }
    except Exception as e:
        print(f"Ошибка отправки email: {str(e)}")
        return {
            'statusCode': 500,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({'error': f'Failed to send email: {str(e)}'})
        }