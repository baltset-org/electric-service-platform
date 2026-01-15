#!/bin/bash

# 🚀 Скрипт запуска всей системы (Dev окружение)

echo "╔══════════════════════════════════════════════════════════════╗"
echo "║         Запуск системы электромонтажа Electro39             ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""

cd "$(dirname "$0")"

# Проверка зависимостей
echo "📦 Проверка зависимостей..."

# Node.js зависимости
if [ ! -d "node_modules" ]; then
    echo "⚠️  node_modules не найдены. Установка зависимостей..."
    npm install
fi

# Python зависимости
if ! python3 -c "import telegram" 2>/dev/null; then
    echo "⚠️  python-telegram-bot не установлен. Установка..."
    pip3 install python-telegram-bot httpx --quiet
fi

echo "✅ Зависимости готовы"
echo ""

# Запуск Telegram бота
echo "🤖 Запуск Telegram бота..."
if pgrep -f "telegram_webapp_bot.py" > /dev/null; then
    echo "✅ Telegram бот уже запущен"
else
    python3 telegram_webapp_bot.py > /tmp/telegram_bot.log 2>&1 &
    TELEGRAM_PID=$!
    sleep 2
    if ps -p $TELEGRAM_PID > /dev/null; then
        echo "✅ Telegram бот запущен (PID: $TELEGRAM_PID)"
        echo "   Username: @baltset_bot"
        echo "   Логи: /tmp/telegram_bot.log"
    else
        echo "❌ Ошибка запуска Telegram бота"
        echo "   Проверьте логи: /tmp/telegram_bot.log"
    fi
fi
echo ""

# Запуск Dev сервера
echo "🌐 Запуск Dev сервера (Frontend)..."
echo "   URL: http://localhost:5173/"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ Система запущена!"
echo ""
echo "Dev сервер:    http://localhost:5173/"
echo "Telegram бот:  https://t.me/baltset_bot"
echo ""
echo "Для остановки нажмите Ctrl+C"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Запуск Vite dev сервера
npm run dev
