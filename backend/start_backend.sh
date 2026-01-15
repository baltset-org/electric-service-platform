#!/bin/bash

# Скрипт для запуска backend сервера
# Дата: 12 января 2026

echo "🚀 Запуск Electric Service Backend API..."

# Переходим в директорию backend
cd "$(dirname "$0")"

# Загружаем переменные окружения
if [ -f "send-email/.env" ]; then
    export $(cat send-email/.env | xargs)
    echo "✅ Загружены переменные из send-email/.env"
fi

if [ -f "yclients/.env" ]; then
    export $(cat yclients/.env | xargs)
    echo "✅ Загружены переменные из yclients/.env"
fi

# Проверяем наличие Python и pip
if ! command -v python3 &> /dev/null; then
    echo "❌ Python3 не установлен"
    exit 1
fi

# Устанавливаем зависимости если нужно
if [ ! -d "venv" ]; then
    echo "📦 Создание виртуального окружения..."
    python3 -m venv venv
fi

echo "📦 Активация виртуального окружения..."
source venv/bin/activate

echo "📦 Установка зависимостей..."
pip install -r requirements.txt

echo ""
echo "🚀 Запуск сервера..."
echo "📧 Email endpoint: http://localhost:8000/api/send-email"
echo "📋 YClients endpoint: http://localhost:8000/api/yclients"
echo ""

# Запускаем сервер
python3 server.py
