"""
FastAPI сервер для backend функций email и YClients
Запуск: uvicorn server:app --host 0.0.0.0 --port 8000
"""

import os
import sys
import json
from pathlib import Path
from datetime import datetime
from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

# Добавляем пути к модулям
sys.path.insert(0, str(Path(__file__).parent / "send-email"))
sys.path.insert(0, str(Path(__file__).parent / "yclients"))

# Загружаем .env файлы
from dotenv import load_dotenv
load_dotenv(Path(__file__).parent / "send-email" / ".env")
load_dotenv(Path(__file__).parent / "yclients" / ".env")

app = FastAPI(title="Electric Service Backend API")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Импортируем handlers
try:
    from send_email_index import handler as email_handler
except:
    # Если не удалось импортировать, используем прямой импорт
    import importlib.util
    spec = importlib.util.spec_from_file_location("email_module", Path(__file__).parent / "send-email" / "index.py")
    email_module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(email_module)
    email_handler = email_module.handler

try:
    from yclients_index import handler as yclients_handler
except:
    import importlib.util
    spec = importlib.util.spec_from_file_location("yclients_module", Path(__file__).parent / "yclients" / "index.py")
    yclients_module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(yclients_module)
    yclients_handler = yclients_module.handler


@app.get("/")
async def root():
    return {"status": "ok", "message": "Electric Service Backend API"}


@app.post("/api/send-email")
@app.options("/api/send-email")
async def send_email(request: Request):
    """Email отправка через Yandex SMTP"""
    method = request.method

    if method == 'OPTIONS':
        return Response(
            content='',
            status_code=200,
            headers={
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'POST, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type',
            }
        )

    body = await request.body()

    # Парсим данные заявки
    try:
        order_data = json.loads(body.decode('utf-8') if body else '{}')
    except:
        order_data = {}

    # Формируем HTML письмо из данных заявки
    name = order_data.get('name', 'Не указано')
    phone = order_data.get('phone', 'Не указан')
    email_addr = order_data.get('email', '')
    services = order_data.get('services', [])
    total_price = order_data.get('totalPrice', 0)
    order_datetime = order_data.get('datetime', 'Не указано')
    comment = order_data.get('comment', '')
    address = order_data.get('address', 'Не указан')

    # HTML шаблон письма
    html_content = f"""
    <html>
    <head>
        <style>
            body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
            .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
            .header {{ background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 10px 10px 0 0; }}
            .content {{ background: #f9f9f9; padding: 20px; border-radius: 0 0 10px 10px; }}
            .field {{ margin: 10px 0; }}
            .label {{ font-weight: bold; color: #667eea; }}
            .services {{ background: white; padding: 15px; border-radius: 5px; margin: 15px 0; }}
            .total {{ font-size: 18px; font-weight: bold; color: #764ba2; margin-top: 15px; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h2>🔌 Новая заявка с сайта electro39.ru</h2>
            </div>
            <div class="content">
                <div class="field">
                    <span class="label">👤 Клиент:</span> {name}
                </div>
                <div class="field">
                    <span class="label">📱 Телефон:</span> {phone}
                </div>
                {f'<div class="field"><span class="label">📧 Email:</span> {email_addr}</div>' if email_addr else ''}
                <div class="field">
                    <span class="label">📍 Адрес:</span> {address}
                </div>
                <div class="field">
                    <span class="label">📅 Дата и время:</span> {order_datetime}
                </div>

                <div class="services">
                    <div class="label">🔧 Услуги:</div>
                    <ul>
                        {''.join([f'<li>{service}</li>' for service in services])}
                    </ul>
                </div>

                {f'<div class="field"><span class="label">💬 Комментарий:</span> {comment}</div>' if comment else ''}

                <div class="total">
                    💰 Итого: {total_price} ₽
                </div>
            </div>
        </div>
    </body>
    </html>
    """

    # Формируем запрос для email handler
    email_event = {
        'httpMethod': 'POST',
        'body': json.dumps({
            'to': os.environ.get('YANDEX_SMTP_USER', 'electro.me@yandex.ru'),
            'subject': f'Новая заявка от {name} - {total_price} ₽',
            'html': html_content
        }),
        'headers': dict(request.headers)
    }

    # Отправляем email
    email_result = email_handler(email_event, None)

    # Если email успешно отправлен, создаём заявку в YClients
    yclients_result = {'success': False}
    if email_result.get('statusCode') == 200:
        try:
            # Проверяем, не является ли выбранная дата воскресеньем
            # Парсим дату из order_datetime (формат может быть "2026-01-15 14:00" или "15.01.2026 14:00")
            is_sunday = False
            try:
                # Пытаемся распарсить дату
                if order_datetime:
                    # Убираем время, оставляем только дату
                    date_part = order_datetime.split()[0] if ' ' in order_datetime else order_datetime

                    # Пробуем разные форматы
                    for date_format in ['%Y-%m-%d', '%d.%m.%Y', '%Y/%m/%d']:
                        try:
                            parsed_date = datetime.strptime(date_part, date_format)
                            # Воскресенье = 6 (weekday возвращает 0=пн, 6=вс)
                            is_sunday = parsed_date.weekday() == 6
                            break
                        except:
                            continue
            except Exception as e:
                print(f"Не удалось проверить день недели для даты {order_datetime}: {e}")

            # Если воскресенье, добавляем примечание в комментарий и пропускаем YClients
            if is_sunday:
                print(f"⚠️ Заявка на воскресенье ({order_datetime}) - YClients недоступен, запись будет обработана в понедельник")
                yclients_result = {
                    'success': False,
                    'message': 'YClients недоступен по воскресеньям, заявка сохранена в email',
                    'statusCode': 200
                }
            else:
                # Подготавливаем данные для YClients
                yclients_event = {
                    'httpMethod': 'POST',
                    'body': json.dumps({
                        'order_uid': f"ORDER-{datetime.now().strftime('%Y%m%d-%H%M%S')}",
                        'client_name': name,
                        'client_phone': phone.replace('+', '').replace(' ', '').replace('-', '').replace('(', '').replace(')', ''),
                        'services': services,
                        'datetime': order_datetime,
                        'comment': comment or f'Заявка с сайта electro39.ru',
                        'price': total_price,
                        'address': address  # Добавляем адрес отдельным полем
                    }),
                    'queryStringParameters': {},
                    'headers': dict(request.headers)
                }

                yclients_result = yclients_handler(yclients_event, None)
                print(f"YClients sync result: {yclients_result.get('statusCode', 'unknown')}")
        except Exception as e:
            print(f"Ошибка синхронизации с YClients: {e}")

    # Возвращаем результат email (главный результат)
    response_data = json.loads(email_result.get('body', '{}'))
    if yclients_result.get('statusCode') == 200:
        response_data['yclients_synced'] = True

    return Response(
        content=json.dumps(response_data),
        status_code=email_result.get('statusCode', 200),
        headers=email_result.get('headers', {})
    )


@app.post("/api/leads")
@app.options("/api/leads")
async def save_lead(request: Request):
    """Сохранение лидов (Exit Intent popup, формы и т.д.)"""
    method = request.method

    if method == 'OPTIONS':
        return Response(
            content='',
            status_code=200,
            headers={
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'POST, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type',
            }
        )

    try:
        body = await request.body()
        lead_data = json.loads(body.decode('utf-8') if body else '{}')

        phone = lead_data.get('phone', 'Не указан')
        source = lead_data.get('source', 'unknown')
        timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')

        # HTML письмо для лида
        html_content = f"""
        <html>
        <head>
            <style>
                body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
                .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
                .header {{ background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 20px; border-radius: 10px 10px 0 0; }}
                .content {{ background: #f9f9f9; padding: 20px; border-radius: 0 0 10px 10px; }}
                .field {{ margin: 10px 0; }}
                .label {{ font-weight: bold; color: #f5576c; }}
                .source {{ background: white; padding: 10px; border-radius: 5px; margin: 10px 0; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h2>🎯 Новый лид с сайта electro39.ru</h2>
                </div>
                <div class="content">
                    <div class="field">
                        <span class="label">📱 Телефон:</span> {phone}
                    </div>
                    <div class="source">
                        <span class="label">📍 Источник:</span> {source}
                    </div>
                    <div class="field">
                        <span class="label">⏰ Время:</span> {timestamp}
                    </div>
                </div>
            </div>
        </body>
        </html>
        """

        # Отправляем email администратору
        email_event = {
            'httpMethod': 'POST',
            'body': json.dumps({
                'to': os.environ.get('YANDEX_SMTP_USER', 'electro.me@yandex.ru'),
                'subject': f'Новый лид: {phone} (источник: {source})',
                'html': html_content
            }),
            'headers': dict(request.headers)
        }

        email_result = email_handler(email_event, None)

        # Логируем в файл (опционально)
        logs_dir = Path(__file__).parent / "logs"
        logs_dir.mkdir(exist_ok=True)
        log_file = logs_dir / "leads.log"

        with open(log_file, 'a', encoding='utf-8') as f:
            f.write(f"{timestamp} | {source} | {phone}\n")

        return Response(
            content=json.dumps({
                'success': True,
                'message': 'Lead saved successfully',
                'email_sent': email_result.get('statusCode') == 200
            }),
            status_code=200,
            headers={'Content-Type': 'application/json'}
        )

    except Exception as e:
        print(f"Ошибка сохранения лида: {e}")
        return Response(
            content=json.dumps({
                'success': False,
                'error': str(e)
            }),
            status_code=500,
            headers={'Content-Type': 'application/json'}
        )


@app.post("/api/yclients")
@app.get("/api/yclients")
@app.options("/api/yclients")
async def yclients(request: Request):
    """YClients API интеграция"""
    method = request.method
    body = await request.body()
    query_params = dict(request.query_params)

    event = {
        'httpMethod': method,
        'body': body.decode('utf-8') if body else '{}',
        'queryStringParameters': query_params,
        'headers': dict(request.headers)
    }

    result = yclients_handler(event, None)

    return Response(
        content=result.get('body', ''),
        status_code=result.get('statusCode', 200),
        headers=result.get('headers', {})
    )


if __name__ == "__main__":
    print("🚀 Запуск Electric Service Backend API...")
    print("📧 Email endpoint: http://localhost:8000/api/send-email")
    print("📋 YClients endpoint: http://localhost:8000/api/yclients")
    print("")
    print("📝 Переменные окружения:")
    print(f"   YANDEX_SMTP_USER: {os.environ.get('YANDEX_SMTP_USER', 'не установлен')}")
    print(f"   YCLIENTS_COMPANY_ID: {os.environ.get('YCLIENTS_COMPANY_ID', 'не установлен')}")
    print("")

    uvicorn.run(app, host="0.0.0.0", port=8000)
