#!/usr/bin/env python3
"""
HTTP API для проверки токенов аутентификации Telegram
Работает вместе с telegram_webapp_bot.py
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import time
import sys
import os

# Импортируем хранилище токенов из бота
# В production используйте Redis или другое общее хранилище
try:
    from telegram_webapp_bot import auth_tokens
except:
    # Если не можем импортировать, создаем собственное хранилище
    auth_tokens = {}

app = Flask(__name__)
CORS(app)

@app.route('/')
def root():
    return jsonify({"status": "ok", "service": "telegram-token-api"})

@app.route('/api/verify-token', methods=['POST'])
def verify_token():
    """Проверяет токен и возвращает данные пользователя"""
    data = request.get_json()
    token = data.get('token')

    if not token:
        return jsonify({"success": False, "error": "Token is required"}), 400

    # Проверяем токен в хранилище
    token_data = auth_tokens.get(token)

    if not token_data:
        return jsonify({"success": False, "error": "Invalid or expired token"}), 401

    # Проверяем срок действия
    if token_data["expires_at"] < time.time():
        # Удаляем истёкший токен
        del auth_tokens[token]
        return jsonify({"success": False, "error": "Token expired"}), 401

    # Возвращаем данные пользователя
    user_data = {
        "id": str(token_data["user_id"]),
        "telegram_id": token_data["user_id"],
        "phone": token_data["phone"],
        "name": f"{token_data.get('first_name', '')} {token_data.get('last_name', '')}".strip() or "Пользователь",
        "role": "client"
    }

    # Удаляем токен после использования (одноразовый)
    del auth_tokens[token]

    return jsonify({
        "success": True,
        "user": user_data
    })

@app.route('/api/tokens/count')
def tokens_count():
    """Показывает количество активных токенов (для отладки)"""
    return jsonify({
        "active_tokens": len(auth_tokens),
        "tokens": list(auth_tokens.keys()) if app.debug else []
    })

if __name__ == '__main__':
    print("🔐 Token API server starting...")
    print("   URL: http://localhost:5001")
    print("   Endpoint: POST /api/verify-token")
    app.run(host='0.0.0.0', port=5001, debug=True)
