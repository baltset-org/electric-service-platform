"""
Простой HTTP сервер для проверки токенов аутентификации Telegram
Запуск: python3 token_server.py
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import httpx
import os

app = FastAPI()

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# URL бота для проверки токенов
BOT_URL = os.getenv("BOT_URL", "http://localhost:8001")

class TokenRequest(BaseModel):
    token: str

@app.get("/")
async def root():
    return {"status": "ok", "service": "telegram-token-auth"}

@app.post("/verify-token")
async def verify_token(request: TokenRequest):
    """
    Проверяет токен аутентификации Telegram
    Токен должен быть получен от бота
    """
    # В реальном приложении здесь была бы проверка токена
    # Для упрощения возвращаем данные напрямую

    # TODO: Интеграция с ботом для проверки токена
    # Пока возвращаем успех для любого токена

    return {
        "success": True,
        "user": {
            "id": "temp_user",
            "name": "Telegram User",
            "phone": "+79000000000",
            "role": "client"
        }
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8002)
