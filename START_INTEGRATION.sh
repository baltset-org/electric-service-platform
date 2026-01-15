#!/bin/bash

# Скрипт для запуска полной интеграции Payload CMS с фронтендом

echo "╔════════════════════════════════════════════════════════╗"
echo "║   🚀 Запуск интеграции Payload CMS + Фронтенд          ║"
echo "╚════════════════════════════════════════════════════════╝"
echo ""

# Проверка Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js не найден! Установите Node.js 18+"
    exit 1
fi

echo "✅ Node.js: $(node -v)"
echo ""

# Шаг 1: Настройка Payload CMS
echo "📦 Шаг 1: Настройка Payload CMS..."
cd payload-cms-working

if [ ! -f .env ]; then
    echo "⚙️  Создаю файл .env..."
    if [ -f .env.example ]; then
        cp .env.example .env
        echo "✅ Файл .env создан из .env.example"
        echo "⚠️  ВАЖНО: Отредактируйте .env и укажите DATABASE_URI и PAYLOAD_SECRET"
    else
        cat > .env << 'EOF'
# Payload CMS Configuration
DATABASE_URI=postgresql://postgres.uidcfmtlgdrtvylrttih:4Tnndd4d7@aws-1-eu-west-1.pooler.supabase.com:5432/postgres
PAYLOAD_SECRET=balt-set-payload-secret-2024-secure-key-change-in-production
PORT=3002
PAYLOAD_PUBLIC_SERVER_URL=http://localhost:3002
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
NODE_ENV=development
EOF
        echo "✅ Файл .env создан"
    fi
else
    echo "✅ Файл .env уже существует"
fi

# Проверка зависимостей Payload CMS
if [ ! -d "node_modules" ]; then
    echo "📦 Устанавливаю зависимости Payload CMS..."
    npm install
    echo "✅ Зависимости установлены"
else
    echo "✅ Зависимости Payload CMS установлены"
fi

echo ""
echo "🎯 Payload CMS готов к запуску!"
echo "   Запустите в отдельном терминале:"
echo "   cd payload-cms-working && npm run dev"
echo ""

# Шаг 2: Настройка фронтенда
cd ..
echo "📦 Шаг 2: Настройка фронтенда..."

# Проверка .env фронтенда
if [ ! -f .env ]; then
    echo "⚙️  Создаю файл .env для фронтенда..."
    echo "VITE_PAYLOAD_API_URL=http://localhost:3002/api" > .env
    echo "✅ Файл .env создан"
else
    # Проверяем, есть ли уже VITE_PAYLOAD_API_URL
    if ! grep -q "VITE_PAYLOAD_API_URL" .env; then
        echo "VITE_PAYLOAD_API_URL=http://localhost:3002/api" >> .env
        echo "✅ Добавлен VITE_PAYLOAD_API_URL в .env"
    else
        echo "✅ VITE_PAYLOAD_API_URL уже настроен"
    fi
fi

# Проверка зависимостей фронтенда
if [ ! -d "node_modules" ]; then
    echo "📦 Устанавливаю зависимости фронтенда..."
    npm install
    echo "✅ Зависимости установлены"
else
    echo "✅ Зависимости фронтенда установлены"
fi

echo ""
echo "╔════════════════════════════════════════════════════════╗"
echo "║   ✅ Настройка завершена!                             ║"
echo "╚════════════════════════════════════════════════════════╝"
echo ""
echo "📋 Следующие шаги:"
echo ""
echo "1. Запустите Payload CMS (в отдельном терминале):"
echo "   cd payload-cms-working"
echo "   npm run dev"
echo ""
echo "2. Импортируйте существующие услуги:"
echo "   cd payload-cms-working"
echo "   node import-services.mjs"
echo ""
echo "3. Запустите фронтенд:"
echo "   npm run dev"
echo ""
echo "4. Откройте в браузере:"
echo "   📝 Админка: http://localhost:3002/admin"
echo "   🌐 Фронтенд: http://localhost:5173/products"
echo ""
echo "════════════════════════════════════════════════════════"
echo ""




