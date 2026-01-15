#!/bin/bash

# Скрипт для проверки настройки системы синхронизации

echo "🔍 Проверка настройки системы..."
echo ""

# Проверка директории
if [ ! -d "payload-cms-working" ]; then
  echo "❌ Директория payload-cms-working не найдена!"
  exit 1
fi

cd payload-cms-working

# Проверка зависимостей
echo "1. Проверка зависимостей..."
if [ ! -d "node_modules" ]; then
  echo "   ⚠️  node_modules не найдены"
  echo "   💡 Запустите: npm install"
else
  echo "   ✅ Зависимости установлены"
fi

# Проверка файлов синхронизации
echo ""
echo "2. Проверка файлов синхронизации..."
if [ -f "src/utils/supabaseSync.ts" ]; then
  echo "   ✅ supabaseSync.ts найден"
else
  echo "   ❌ supabaseSync.ts не найден"
fi

if [ -f "src/utils/blogSync.ts" ]; then
  echo "   ✅ blogSync.ts найден"
else
  echo "   ❌ blogSync.ts не найден"
fi

# Проверка SQL скриптов
echo ""
echo "3. Проверка SQL скриптов..."
if [ -f "create_supabase_seo_tables.sql" ]; then
  echo "   ✅ create_supabase_seo_tables.sql найден"
else
  echo "   ❌ create_supabase_seo_tables.sql не найден"
fi

if [ -f "create_supabase_blog_tables.sql" ]; then
  echo "   ✅ create_supabase_blog_tables.sql найден"
else
  echo "   ❌ create_supabase_blog_tables.sql не найден"
fi

# Проверка конфигурации Payload
echo ""
echo "4. Проверка конфигурации Payload..."
if grep -q "blog-categories" src/payload.config.ts; then
  echo "   ✅ Коллекция blog-categories найдена"
else
  echo "   ❌ Коллекция blog-categories не найдена"
fi

if grep -q "blog-posts" src/payload.config.ts; then
  echo "   ✅ Коллекция blog-posts найдена"
else
  echo "   ❌ Коллекция blog-posts не найдена"
fi

if grep -q "seo-pages" src/payload.config.ts; then
  echo "   ✅ Коллекция seo-pages найдена"
else
  echo "   ❌ Коллекция seo-pages не найдена"
fi

# Проверка переменных окружения
echo ""
echo "5. Проверка переменных окружения..."
if [ -f ".env" ]; then
  echo "   ✅ Файл .env найден"
  if grep -q "SUPABASE_URL" .env; then
    echo "   ✅ SUPABASE_URL настроен"
  else
    echo "   ⚠️  SUPABASE_URL не найден в .env"
  fi
else
  echo "   ⚠️  Файл .env не найден"
  echo "   💡 Создайте .env с переменными окружения"
fi

echo ""
echo "✅ Проверка завершена!"
echo ""
echo "📝 Следующие шаги:"
echo "   1. Установите зависимости: npm install"
echo "   2. Выполните SQL скрипты в Supabase SQL Editor"
echo "   3. Проверьте синхронизацию: npm run test:sync"
echo "   4. Запустите Payload CMS: npm run dev"
echo ""


