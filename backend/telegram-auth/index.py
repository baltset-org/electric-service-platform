"""
Telegram Bot для аутентификации через отправку номера телефона
API: 8440709303:AAHnPcx_m5fDj7yrAxhZ-lFvlSTQJu7GHEc
"""

import os
import json
import hmac
import hashlib
import time
from typing import Optional
from fastapi import FastAPI, Request, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import httpx

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

TELEGRAM_BOT_TOKEN = "8440709303:AAHnPcx_m5fDj7yrAxhZ-lFvlSTQJu7GHEc"
TELEGRAM_API_URL = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}"
SUPABASE_URL = os.getenv("SUPABASE_URL", "https://uidcfmtlgdrtvylrttih.supabase.co")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVpZGNmbXRsZ2RydHZ5bHJ0dGhoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NjQyNDQxNCwiZXhwIjoyMDgyMDAwNDE0fQ.DURKWgXnwt7zFxWNGZtv6R-jexLdqbB8q449D06iAZU")

class TelegramAuthRequest(BaseModel):
    phone_number: str
    telegram_id: Optional[int] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    username: Optional[str] = None

class TelegramAuthResponse(BaseModel):
    success: bool
    user: Optional[dict] = None
    token: Optional[str] = None
    message: Optional[str] = None

async def get_or_create_user(phone: str, telegram_id: Optional[int] = None, name: Optional[str] = None):
    """Получить или создать пользователя в Supabase"""
    async with httpx.AsyncClient() as client:
        # Нормализуем номер телефона
        normalized_phone = phone.replace('+', '').replace(' ', '').replace('-', '').replace('(', '').replace(')', '')
        if normalized_phone.startswith('8'):
            normalized_phone = '7' + normalized_phone[1:]
        
        # Ищем пользователя по телефону (используем GET для поиска)
        response = await client.get(
            f"{SUPABASE_URL}/rest/v1/users",
            headers={
                "apikey": SUPABASE_SERVICE_KEY,
                "Authorization": f"Bearer {SUPABASE_SERVICE_KEY}",
                "Content-Type": "application/json",
                "Prefer": "return=representation"
            },
            params={"phone": f"eq.{normalized_phone}", "select": "*"}
        )
        
        # Если пользователь не найден, создаём нового
        if response.status_code == 404 or (response.status_code == 200 and len(response.json()) == 0):
            user_data = {
                "phone": normalized_phone,
                "name": name or "Пользователь",
                "role": "client",
                "telegram_id": telegram_id,
                "created_at": time.strftime("%Y-%m-%dT%H:%M:%S+00:00")
            }
            
            create_response = await client.post(
                f"{SUPABASE_URL}/rest/v1/users",
                headers={
                    "apikey": SUPABASE_SERVICE_KEY,
                    "Authorization": f"Bearer {SUPABASE_SERVICE_KEY}",
                    "Content-Type": "application/json",
                    "Prefer": "return=representation"
                },
                json=user_data
            )
            
            if create_response.status_code in [200, 201]:
                return create_response.json()[0] if isinstance(create_response.json(), list) else create_response.json()
        
        # Возвращаем существующего пользователя
        if response.status_code == 200:
            users = response.json()
            if len(users) > 0:
                return users[0]
        
        return None

@app.post("/telegram-auth", response_model=TelegramAuthResponse)
async def telegram_auth(request: TelegramAuthRequest):
    """Аутентификация через Telegram номер телефона"""
    try:
        user = await get_or_create_user(
            phone=request.phone_number,
            telegram_id=request.telegram_id,
            name=f"{request.first_name or ''} {request.last_name or ''}".strip() or None
        )
        
        if user:
            return TelegramAuthResponse(
                success=True,
                user={
                    "id": user.get("id"),
                    "phone": user.get("phone"),
                    "name": user.get("name"),
                    "role": user.get("role", "client"),
                    "telegram_id": user.get("telegram_id")
                },
                message="Аутентификация успешна"
            )
        else:
            return TelegramAuthResponse(
                success=False,
                message="Не удалось создать или найти пользователя"
            )
    except Exception as e:
        return TelegramAuthResponse(
            success=False,
            message=f"Ошибка: {str(e)}"
        )

@app.get("/")
async def root():
    return {"status": "ok", "service": "telegram-auth"}
