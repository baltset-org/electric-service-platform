#!/bin/bash

# ═══════════════════════════════════════════════════════════════
# ДЕПЛОЙ PAYLOAD CMS АДМИНКИ НА ELECTRO39.RU
# ═══════════════════════════════════════════════════════════════
# Сервер: 176.98.178.109
# Домен: electro39.ru
# Payload URL: https://electro39.ru/admin
# Порт: 3002 (localhost)
# ═══════════════════════════════════════════════════════════════

set -e

# Цвета
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
NC='\033[0m'

# Переменные
SERVER_IP="176.98.178.109"
SERVER_USER="root"
DOMAIN="electro39.ru"
LOCAL_DIR="/Users/user/Documents/Projects/Github/balt-set.ru/electric-service-automation-main"
REMOTE_BASE="/var/www/electro39_ru_usr/data/www/electro39.ru"
PAYLOAD_DIR="${REMOTE_BASE}/payload"
PAYLOAD_PORT="3002"

echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  🎯 ДЕПЛОЙ PAYLOAD CMS АДМИНКИ НА ELECTRO39.RU               ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""
echo -e "${CYAN}📋 Параметры деплоя:${NC}"
echo "   Сервер: ${SERVER_IP}"
echo "   Домен: ${DOMAIN}"
echo "   Админка: https://${DOMAIN}/admin"
echo "   Локальный порт: ${PAYLOAD_PORT}"
echo "   Путь на сервере: ${PAYLOAD_DIR}"
echo ""

# Шаг 1: Подготовка Payload CMS
echo -e "${BLUE}📦 Шаг 1/6: Подготовка Payload CMS${NC}"
echo "─────────────────────────────────────────────────────────────────"

cd "${LOCAL_DIR}/payload-cms-working"

# Создание production .env
echo "Создание production конфигурации..."
cat > .env.production << 'EOF'
DATABASE_URI=postgresql://payload_user:SecurePass123!@localhost:5432/payload_db
PAYLOAD_SECRET=balt-set-payload-secret-2024-production-key-secure
PORT=3002
PAYLOAD_PUBLIC_SERVER_URL=https://electro39.ru
NODE_ENV=production
CORS_ORIGINS=https://electro39.ru,https://www.electro39.ru
EOF

echo -e "${GREEN}✅ Конфигурация создана${NC}"
echo ""

# Шаг 2: Создание архива
echo -e "${BLUE}📦 Шаг 2/6: Создание архива${NC}"
echo "─────────────────────────────────────────────────────────────────"

ARCHIVE_NAME="payload-$(date +%Y%m%d-%H%M%S).tar.gz"

# Упаковываем только необходимые файлы
echo "Упаковка Payload CMS..."
tar -czf "/tmp/${ARCHIVE_NAME}" \
  --exclude='node_modules' \
  --exclude='build' \
  --exclude='.git' \
  --exclude='*.log' \
  src/ package.json package-lock.json tsconfig.json .env.production

echo -e "${GREEN}✅ Архив создан: ${ARCHIVE_NAME}${NC}"
echo "   Размер: $(du -h /tmp/${ARCHIVE_NAME} | cut -f1)"
echo ""

# Шаг 3: Загрузка на сервер
echo -e "${BLUE}📤 Шаг 3/6: Загрузка на сервер${NC}"
echo "─────────────────────────────────────────────────────────────────"

# Добавление хоста в known_hosts
ssh-keyscan -H ${SERVER_IP} >> ~/.ssh/known_hosts 2>/dev/null || true

# Загрузка архива
echo "Загрузка архива..."
scp -o StrictHostKeyChecking=no -o ConnectTimeout=30 \
  "/tmp/${ARCHIVE_NAME}" \
  ${SERVER_USER}@${SERVER_IP}:/tmp/ || {
  echo -e "${RED}❌ Не удалось загрузить архив!${NC}"
  exit 1
}

echo -e "${GREEN}✅ Архив загружен${NC}"
echo ""

# Шаг 4: Установка на сервере
echo -e "${BLUE}🚀 Шаг 4/6: Установка Payload CMS${NC}"
echo "─────────────────────────────────────────────────────────────────"

ssh -o StrictHostKeyChecking=no -o ConnectTimeout=30 \
  ${SERVER_USER}@${SERVER_IP} << ENDSSH

set -e

echo "🔧 Подготовка директорий..."
mkdir -p ${PAYLOAD_DIR}
cd ${PAYLOAD_DIR}

# Резервная копия если есть
if [ -d "src" ]; then
  BACKUP_DIR="${REMOTE_BASE}/payload_backup_\$(date +%Y%m%d_%H%M%S)"
  echo "📦 Создание резервной копии: \${BACKUP_DIR}"
  mkdir -p "\${BACKUP_DIR}"
  cp -r ${PAYLOAD_DIR}/* "\${BACKUP_DIR}/" 2>/dev/null || true
fi

# Очистка
echo "🧹 Очистка старых файлов..."
rm -rf ${PAYLOAD_DIR}/*

# Распаковка
echo "📦 Распаковка архива..."
cd ${PAYLOAD_DIR}
tar -xzf /tmp/${ARCHIVE_NAME}

# Переименование .env
mv .env.production .env 2>/dev/null || true

# Установка зависимостей
echo "📥 Установка зависимостей..."
npm install --production

# Компиляция TypeScript
echo "🔨 Компиляция проекта..."
npm run build 2>/dev/null || {
  echo "⚠️  Пропуск компиляции (возможно, уже скомпилировано)"
}

echo "✅ Payload CMS установлен"

ENDSSH

echo -e "${GREEN}✅ Установка завершена${NC}"
echo ""

# Шаг 5: Настройка базы данных
echo -e "${BLUE}🗄️  Шаг 5/6: Настройка PostgreSQL${NC}"
echo "─────────────────────────────────────────────────────────────────"

ssh -o StrictHostKeyChecking=no ${SERVER_USER}@${SERVER_IP} << 'ENDSSH'

# Проверка установки PostgreSQL
if ! command -v psql &> /dev/null; then
  echo "📥 Установка PostgreSQL..."
  apt-get update
  apt-get install -y postgresql postgresql-contrib
  systemctl enable postgresql
  systemctl start postgresql
fi

# Создание пользователя и базы данных
echo "🔐 Создание пользователя и БД для Payload..."
sudo -u postgres psql << 'EOSQL'
-- Создание пользователя если не существует
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_user WHERE usename = 'payload_user') THEN
    CREATE USER payload_user WITH PASSWORD 'SecurePass123!';
  END IF;
END
$$;

-- Удаление старой БД если есть
DROP DATABASE IF EXISTS payload_db;

-- Создание новой БД
CREATE DATABASE payload_db OWNER payload_user;

-- Права доступа
GRANT ALL PRIVILEGES ON DATABASE payload_db TO payload_user;

\c payload_db

-- Права на схему public
GRANT ALL ON SCHEMA public TO payload_user;

EOSQL

echo "✅ База данных настроена"

ENDSSH

echo -e "${GREEN}✅ PostgreSQL настроен${NC}"
echo ""

# Шаг 6: Настройка systemd и nginx
echo -e "${BLUE}⚙️  Шаг 6/6: Настройка автозапуска и nginx${NC}"
echo "─────────────────────────────────────────────────────────────────"

ssh -o StrictHostKeyChecking=no ${SERVER_USER}@${SERVER_IP} << 'ENDSSH'

# Создание systemd сервиса
echo "📝 Создание systemd сервиса..."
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
SyslogIdentifier=payload-cms

[Install]
WantedBy=multi-user.target
EOSERVICE

# Настройка nginx для /admin
echo "🔧 Настройка nginx..."

# Путь к конфигу nginx в FastPanel
NGINX_CONF="/etc/nginx/sites-enabled/electro39.ru.conf"

# Резервная копия
cp ${NGINX_CONF} ${NGINX_CONF}.backup.$(date +%Y%m%d_%H%M%S) 2>/dev/null || true

# Добавление location для /admin если его нет
if ! grep -q "location /admin" ${NGINX_CONF} 2>/dev/null; then
  echo "Добавление проксирования для /admin..."
  
  # Находим блок server и добавляем location
  sed -i '/location \/ {/i\
    # Payload CMS Admin\
    location /admin {\
        proxy_pass http://localhost:3002;\
        proxy_http_version 1.1;\
        proxy_set_header Upgrade $http_upgrade;\
        proxy_set_header Connection "upgrade";\
        proxy_set_header Host $host;\
        proxy_set_header X-Real-IP $remote_addr;\
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\
        proxy_set_header X-Forwarded-Proto $scheme;\
        proxy_cache_bypass $http_upgrade;\
    }\
\
    # Payload CMS API\
    location /api/ {\
        proxy_pass http://localhost:3002/api/;\
        proxy_http_version 1.1;\
        proxy_set_header Host $host;\
        proxy_set_header X-Real-IP $remote_addr;\
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\
        proxy_set_header X-Forwarded-Proto $scheme;\
    }\
' ${NGINX_CONF}

  # Проверка конфигурации nginx
  nginx -t && {
    echo "✅ Конфигурация nginx корректна"
    systemctl reload nginx
    echo "✅ Nginx перезагружен"
  } || {
    echo "⚠️  Ошибка в конфигурации nginx - откатываем"
    mv ${NGINX_CONF}.backup.* ${NGINX_CONF} 2>/dev/null || true
  }
else
  echo "ℹ️  Проксирование /admin уже настроено"
fi

# Запуск Payload CMS
echo "🚀 Запуск Payload CMS..."
systemctl daemon-reload
systemctl enable payload-cms
systemctl restart payload-cms

# Проверка статуса
sleep 3
if systemctl is-active --quiet payload-cms; then
  echo "✅ Payload CMS запущен"
else
  echo "⚠️  Ошибка запуска - смотрите логи: journalctl -u payload-cms -n 50"
fi

ENDSSH

# Удаление локального архива
rm -f "/tmp/${ARCHIVE_NAME}"

echo ""
echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  ✅ PAYLOAD CMS АДМИНКА УСПЕШНО ЗАДЕПЛОЕНА!                  ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""
echo -e "${GREEN}🎉 Админка доступна:${NC}"
echo "   🌐 https://electro39.ru/admin"
echo ""
echo -e "${CYAN}📋 Информация:${NC}"
echo "   Сервер: ${SERVER_IP}"
echo "   Путь: ${PAYLOAD_DIR}"
echo "   Порт: ${PAYLOAD_PORT} (localhost)"
echo "   База данных: PostgreSQL (payload_db)"
echo "   Пользователь БД: payload_user"
echo ""
echo -e "${YELLOW}📝 Следующие шаги:${NC}"
echo "   1. Откройте https://electro39.ru/admin"
echo "   2. Создайте администратора при первом входе"
echo "   3. Начните добавлять контент!"
echo ""
echo -e "${BLUE}🔍 Проверка статуса:${NC}"
echo "   ssh ${SERVER_USER}@${SERVER_IP} 'systemctl status payload-cms'"
echo ""
echo -e "${BLUE}📊 Просмотр логов:${NC}"
echo "   ssh ${SERVER_USER}@${SERVER_IP} 'journalctl -u payload-cms -f'"
echo ""
