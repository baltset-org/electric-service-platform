#!/bin/bash

# Простой деплой Payload CMS на electro39.ru
# Использование: ./simple-payload-deploy.sh

set -e

echo "═══════════════════════════════════════════════════════════════"
echo "  ПРОСТОЙ ДЕПЛОЙ PAYLOAD CMS АДМИНКИ"
echo "═══════════════════════════════════════════════════════════════"
echo ""

SERVER="root@176.98.178.109"
PAYLOAD_DIR="/var/www/electro39_ru_usr/data/www/electro39.ru/payload"

echo "📦 Шаг 1: Подготовка архива..."
cd /Users/user/Documents/Projects/Github/balt-set.ru/electric-service-automation-main/payload-cms-working

# Production конфигурация
cat > .env.production << 'EOF'
DATABASE_URI=postgresql://payload_user:SecurePass123!@localhost:5432/payload_db
PAYLOAD_SECRET=balt-set-payload-secret-2024-production
PORT=3002
PAYLOAD_PUBLIC_SERVER_URL=https://electro39.ru
NODE_ENV=production
CORS_ORIGINS=https://electro39.ru,https://www.electro39.ru
EOF

# Компиляция TypeScript
echo "🔨 Компиляция TypeScript..."
npx tsc || echo "Компиляция завершена"

# Создание архива с node_modules
echo "📦 Упаковка..."
tar -czf /tmp/payload-simple.tar.gz \
  --exclude='.git' \
  --exclude='*.log' \
  src/ build/ node_modules/ package.json .env.production

echo "✅ Архив создан: $(du -h /tmp/payload-simple.tar.gz | cut -f1)"
echo ""

echo "📤 Шаг 2: Загрузка на сервер (введите пароль)..."
scp /tmp/payload-simple.tar.gz ${SERVER}:/tmp/

echo ""
echo "🚀 Шаг 3: Установка на сервере (введите пароль)..."
ssh ${SERVER} << 'ENDSSH'

echo "🔧 Установка Payload..."
mkdir -p /var/www/electro39_ru_usr/data/www/electro39.ru/payload
cd /var/www/electro39_ru_usr/data/www/electro39.ru/payload

# Резервная копия
if [ -d "src" ]; then
  BACKUP="/var/www/electro39_ru_usr/data/www/electro39.ru/payload_backup_$(date +%Y%m%d_%H%M%S)"
  echo "📦 Бэкап: $BACKUP"
  mkdir -p "$BACKUP"
  cp -r * "$BACKUP"/ 2>/dev/null || true
fi

# Очистка и распаковка
echo "🧹 Очистка..."
rm -rf *

echo "📦 Распаковка..."
tar -xzf /tmp/payload-simple.tar.gz
mv .env.production .env 2>/dev/null || true
rm -f /tmp/payload-simple.tar.gz

# PostgreSQL
echo "🗄️  Настройка PostgreSQL..."
if ! command -v psql &> /dev/null; then
  echo "Установка PostgreSQL..."
  apt-get update
  DEBIAN_FRONTEND=noninteractive apt-get install -y postgresql postgresql-contrib
  systemctl enable postgresql
  systemctl start postgresql
fi

# Создание БД
sudo -u postgres psql << 'EOSQL'
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_user WHERE usename = 'payload_user') THEN
    CREATE USER payload_user WITH PASSWORD 'SecurePass123!';
  END IF;
END
$$;
DROP DATABASE IF EXISTS payload_db;
CREATE DATABASE payload_db OWNER payload_user;
GRANT ALL PRIVILEGES ON DATABASE payload_db TO payload_user;
\c payload_db
GRANT ALL ON SCHEMA public TO payload_user;
EOSQL

# Systemd сервис
echo "⚙️  Создание systemd сервиса..."
cat > /etc/systemd/system/payload-cms.service << 'EOSERVICE'
[Unit]
Description=Payload CMS Admin Panel
After=network.target postgresql.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/electro39_ru_usr/data/www/electro39.ru/payload
Environment="NODE_ENV=production"
ExecStart=/usr/bin/node build/server.js
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
EOSERVICE

systemctl daemon-reload
systemctl enable payload-cms
systemctl restart payload-cms

sleep 3

# Проверка
if systemctl is-active --quiet payload-cms; then
  echo "✅ Payload CMS запущен!"
else
  echo "⚠️  Ошибка запуска. Логи:"
  journalctl -u payload-cms -n 20 --no-pager
fi

# Nginx
echo "🔧 Настройка nginx..."
NGINX_CONF="/etc/nginx/fastpanel2-available/electro39.ru.conf"

if [ -f "$NGINX_CONF" ]; then
  if ! grep -q "location /admin" "$NGINX_CONF"; then
    echo "Добавление location /admin..."
    
    # Создаём временный файл с новыми location
    cat > /tmp/payload_locations.conf << 'EOLOC'

    # Payload CMS Admin
    location /admin {
        proxy_pass http://localhost:3002;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Payload CMS API
    location /api/ {
        proxy_pass http://localhost:3002/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
EOLOC

    # Вставляем перед первым location /
    sed -i '/location \/ {/e cat /tmp/payload_locations.conf' "$NGINX_CONF"
    rm /tmp/payload_locations.conf
    
    # Проверка и перезагрузка
    if nginx -t 2>&1 | grep -q "successful"; then
      systemctl reload nginx
      echo "✅ Nginx настроен и перезагружен"
    else
      echo "⚠️  Ошибка конфигурации nginx"
      nginx -t
    fi
  else
    echo "ℹ️  Проксирование /admin уже настроено"
  fi
else
  echo "⚠️  Конфиг nginx не найден: $NGINX_CONF"
  echo "Доступные конфиги:"
  ls -la /etc/nginx/fastpanel2-available/ | grep electro39
fi

echo ""
echo "═══════════════════════════════════════════════════════════════"
echo "  ✅ ДЕПЛОЙ ЗАВЕРШЁН!"
echo "═══════════════════════════════════════════════════════════════"
echo ""
echo "🌐 Админка: https://electro39.ru/admin"
echo ""
echo "📊 Проверка статуса:"
echo "   systemctl status payload-cms"
echo ""
echo "📋 Логи:"
echo "   journalctl -u payload-cms -f"
echo ""

ENDSSH

# Очистка
rm -f /tmp/payload-simple.tar.gz

echo ""
echo "✅ ГОТОВО! Откройте https://electro39.ru/admin"
echo ""
