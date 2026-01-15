#!/bin/bash

# Скрипт для настройки и запуска Payload CMS с Supabase PostgreSQL

set -e

echo "╔════════════════════════════════════════════════════════╗"
echo "║   🚀 Настройка Payload CMS с Supabase PostgreSQL      ║"
echo "╚════════════════════════════════════════════════════════╝"
echo ""

# Переход в директорию payload-cms
cd "$(dirname "$0")/payload-cms"

# Проверка Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js не найден! Установите Node.js 18+"
    exit 1
fi

echo "✅ Node.js: $(node -v)"
echo ""

# Создание .env файла с правильной строкой подключения
echo "⚙️  Настройка переменных окружения..."
cat > .env << 'ENVEOF'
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
ENVEOF

echo "✅ Файл .env создан"
echo ""

# Проверка зависимостей
if [ ! -d "node_modules" ]; then
    echo "📦 Установка зависимостей (это может занять несколько минут)..."
    npm install
    echo "✅ Зависимости установлены"
    echo ""
fi

# Создание необходимых директорий
mkdir -p media migrations

# Тест подключения к базе данных
echo "🔍 Проверка подключения к Supabase PostgreSQL..."
if [ -f "test-db.mjs" ]; then
    node test-db.mjs || echo "⚠️  Предупреждение: не удалось подключиться к БД (продолжаю...)"
    echo ""
fi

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




