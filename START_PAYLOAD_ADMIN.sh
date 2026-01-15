#!/bin/bash

# Мастер-скрипт для запуска PayloadCMS Admin Panel
# Автономная настройка с Supabase PostgreSQL

echo "╔════════════════════════════════════════════════════════╗"
echo "║   🚀 PayloadCMS Admin Panel для БАЛТ-СЕТ             ║"
echo "║   📊 База данных: Supabase PostgreSQL                 ║"
echo "╚════════════════════════════════════════════════════════╝"
echo ""

# Переход в директорию payload-cms
cd "$(dirname "$0")/payload-cms"

# Проверка наличия Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js не найден!"
    echo "📥 Установите Node.js 18+ с https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js: $(node -v)"
echo ""

# Проверка файла .env
if [ ! -f .env ]; then
    echo "⚙️  Создаю файл конфигурации .env..."
    cat > .env << 'EOF'
# Supabase PostgreSQL Database
DATABASE_URL=postgresql://postgres.uidcfmtlgdrtvylrttih:4Tnndd4d7@aws-1-eu-west-1.pooler.supabase.com:5432/postgres

# Payload Secret (для JWT токенов)
PAYLOAD_SECRET=balt-set-payload-secret-2024-secure-key-change-in-production

# Server Configuration
PORT=3002
PAYLOAD_PUBLIC_SERVER_URL=http://localhost:3002

# CORS - разрешаем запросы с фронтенда
CORS_ORIGINS=http://localhost:5173,http://localhost:3000,https://baltset.ru,https://www.baltset.ru

# Node Environment
NODE_ENV=development
EOF
    echo "✅ Конфигурация создана"
    echo ""
fi

# Проверка зависимостей
if [ ! -d "node_modules" ]; then
    echo "📦 Устанавливаю зависимости (это может занять несколько минут)..."
    npm install
    if [ $? -ne 0 ]; then
        echo "❌ Ошибка установки зависимостей"
        exit 1
    fi
    echo "✅ Зависимости установлены"
    echo ""
fi

# Тест подключения к базе данных
echo "🔍 Проверка подключения к Supabase..."
if command -v node &> /dev/null && [ -f "test-db.mjs" ]; then
    npm run test:db
    if [ $? -ne 0 ]; then
        echo "⚠️  Не удалось подключиться к базе данных"
        echo "   Продолжаю запуск, миграции выполнятся автоматически..."
    fi
    echo ""
fi

# Создание необходимых директорий
mkdir -p media migrations

echo "╔════════════════════════════════════════════════════════╗"
echo "║   🎯 ЗАПУСК СЕРВЕРА                                   ║"
echo "╚════════════════════════════════════════════════════════╝"
echo ""
echo "📍 URL админки: http://localhost:3002/admin"
echo ""
echo "🔐 Первый вход:"
echo "   Email:    admin@baltset.ru"
echo "   Password: admin123"
echo ""
echo "📝 Важно:"
echo "   • После первого входа создайте своего администратора"
echo "   • Измените PAYLOAD_SECRET в .env для продакшна"
echo "   • Удалите тестовый аккаунт после настройки"
echo ""
echo "🛑 Для остановки: Ctrl+C"
echo ""
echo "════════════════════════════════════════════════════════"
echo ""

# Запуск сервера
npm run dev
