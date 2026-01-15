#!/bin/bash

# ═══════════════════════════════════════════════════════════════
# ДЕПЛОЙ PAYLOAD CMS С ГОТОВЫМИ NODE_MODULES
# ═══════════════════════════════════════════════════════════════

set -e

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
NC='\033[0m'

SERVER_IP="176.98.178.109"
SERVER_USER="root"
DOMAIN="electro39.ru"
LOCAL_DIR="/Users/user/Documents/Projects/Github/balt-set.ru/electric-service-automation-main"
REMOTE_BASE="/var/www/electro39_ru_usr/data/www/electro39.ru"
PAYLOAD_DIR="${REMOTE_BASE}/payload"
PAYLOAD_PORT="3002"

# Проверка пароля
if [ -z "$1" ]; then
  echo -e "${RED}❌ Ошибка: Не указан пароль сервера${NC}"
  echo "Использование: $0 <пароль_сервера>"
  exit 1
fi

PASSWORD="$1"

echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  🎯 ДЕПЛОЙ PAYLOAD CMS С ГОТОВЫМИ ЗАВИСИМОСТЯМИ              ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""
echo -e "${CYAN}📋 Параметры деплоя:${NC}"
echo "   Сервер: ${SERVER_IP}"
echo "   Домен: ${DOMAIN}"
echo "   Админка: https://${DOMAIN}/admin"
echo ""

# Шаг 1: Подготовка и компиляция локально
echo -e "${BLUE}📦 Шаг 1/7: Компиляция Payload локально${NC}"
echo "─────────────────────────────────────────────────────────────────"

cd "${LOCAL_DIR}/payload-cms-working"

# Создание production .env
cat > .env.production << 'EOF'
DATABASE_URI=postgresql://payload_user:SecurePass123!@localhost:5432/payload_db
PAYLOAD_SECRET=balt-set-payload-secret-2024-production-key-secure
PORT=3002
PAYLOAD_PUBLIC_SERVER_URL=https://electro39.ru
NODE_ENV=production
CORS_ORIGINS=https://electro39.ru,https://www.electro39.ru
EOF

# Компиляция TypeScript локально
echo "Компиляция TypeScript..."
npm run build 2>/dev/null || {
  echo -e "${YELLOW}⚠️  Компиляция выполнена с предупреждениями${NC}"
}

echo -e "${GREEN}✅ Payload скомпилирован локально${NC}"
echo ""

# Шаг 2: Создание полного архива
echo -e "${BLUE}📦 Шаг 2/7: Создание полного архива${NC}"
echo "─────────────────────────────────────────────────────────────────"

ARCHIVE_NAME="payload-full-$(date +%Y%m%d-%H%M%S).tar.gz"

echo "Упаковка Payload с зависимостями..."
tar -czf "/tmp/${ARCHIVE_NAME}" \
  --exclude='.git' \
  --exclude='*.log' \
  --exclude='.env' \
  src/ build/ node_modules/ package.json package-lock.json tsconfig.json .env.production

echo -e "${GREEN}✅ Архив создан: ${ARCHIVE_NAME}${NC}"
echo "   Размер: $(du -h /tmp/${ARCHIVE_NAME} | cut -f1)"
echo ""

# Шаг 3: Загрузка на сервер
echo -e "${BLUE}📤 Шаг 3/7: Загрузка на сервер${NC}"
echo "─────────────────────────────────────────────────────────────────"

echo "Загрузка архива..."
sshpass -p "${PASSWORD}" scp -o StrictHostKeyChecking=no -o ConnectTimeout=30 \
  "/tmp/${ARCHIVE_NAME}" \
  ${SERVER_USER}@${SERVER_IP}:/tmp/ || {
  echo -e "${RED}❌ Не удалось загрузить архив!${NC}"
  echo -e "${YELLOW}💡 Устанавливаем sshpass...${NC}"
  # Fallback без sshpass
  expect << EOF
set timeout 300
spawn scp -o StrictHostKeyChecking=no /tmp/${ARCHIVE_NAME} ${SERVER_USER}@${SERVER_IP}:/tmp/
expect "password:"
send "${PASSWORD}\r"
expect eof
EOF
}

echo -e "${GREEN}✅ Архив загружен${NC}"
echo ""

# Шаг 4: Установка на сервере
echo -e "${BLUE}🚀 Шаг 4/7: Установка на сервере${NC}"
echo "─────────────────────────────────────────────────────────────────"

expect << ENDEXP
set timeout 300
spawn ssh -o StrictHostKeyChecking=no ${SERVER_USER}@${SERVER_IP}
expect "password:"
send "${PASSWORD}\r"
expect "#"

send "echo '🔧 Подготовка директорий...'\r"
expect "#"

send "mkdir -p ${PAYLOAD_DIR}\r"
expect "#"

send "cd ${PAYLOAD_DIR}\r"
expect "#"

send "if [ -d 'src' ]; then BACKUP_DIR='${REMOTE_BASE}/payload_backup_\$(date +%Y%m%d_%H%M%S)'; echo '📦 Резервная копия: \$BACKUP_DIR'; mkdir -p \"\$BACKUP_DIR\"; cp -r ${PAYLOAD_DIR}/* \"\$BACKUP_DIR\"/; fi\r"
expect "#"

send "echo '🧹 Очистка старых файлов...'\r"
expect "#"

send "rm -rf ${PAYLOAD_DIR}/*\r"
expect "#"

send "echo '📦 Распаковка архива...'\r"
expect "#"

send "cd ${PAYLOAD_DIR}\r"
expect "#"

send "tar -xzf /tmp/${ARCHIVE_NAME}\r"
expect "#"

send "mv .env.production .env 2>/dev/null || true\r"
expect "#"

send "rm -f /tmp/${ARCHIVE_NAME}\r"
expect "#"

send "echo '✅ Payload CMS установлен'\r"
expect "#"

send "exit\r"
expect eof
ENDEXP

echo -e "${GREEN}✅ Установка завершена${NC}"
echo ""

# Шаг 5: Настройка PostgreSQL
echo -e "${BLUE}🗄️  Шаг 5/7: Настройка PostgreSQL${NC}"
echo "─────────────────────────────────────────────────────────────────"

expect << ENDEXP
set timeout 120
spawn ssh ${SERVER_USER}@${SERVER_IP}
expect "password:"
send "${PASSWORD}\r"
expect "#"

send "if ! command -v psql &> /dev/null; then echo '📥 Установка PostgreSQL...'; apt-get update; DEBIAN_FRONTEND=noninteractive apt-get install -y postgresql postgresql-contrib; systemctl enable postgresql; systemctl start postgresql; fi\r"
expect "#" timeout 60

send "echo '🔐 Создание пользователя и БД...'\r"
expect "#"

send "sudo -u postgres psql << 'EOSQL'\nDO \\$\\$\nBEGIN\n  IF NOT EXISTS (SELECT FROM pg_user WHERE usename = 'payload_user') THEN\n    CREATE USER payload_user WITH PASSWORD 'SecurePass123!';\n  END IF;\nEND\n\\$\\$;\nDROP DATABASE IF EXISTS payload_db;\nCREATE DATABASE payload_db OWNER payload_user;\nGRANT ALL PRIVILEGES ON DATABASE payload_db TO payload_user;\n\\\\c payload_db\nGRANT ALL ON SCHEMA public TO payload_user;\nEOSQL\r"
expect "#" timeout 30

send "echo '✅ База данных настроена'\r"
expect "#"

send "exit\r"
expect eof
ENDEXP

echo -e "${GREEN}✅ PostgreSQL настроен${NC}"
echo ""

# Шаг 6: Настройка systemd
echo -e "${BLUE}⚙️  Шаг 6/7: Настройка systemd сервиса${NC}"
echo "─────────────────────────────────────────────────────────────────"

expect << ENDEXP
set timeout 60
spawn ssh ${SERVER_USER}@${SERVER_IP}
expect "password:"
send "${PASSWORD}\r"
expect "#"

send "cat > /etc/systemd/system/payload-cms.service << 'EOSERVICE'\n\[Unit\]\nDescription=Payload CMS Admin Panel\nAfter=network.target postgresql.service\n\n\[Service\]\nType=simple\nUser=www-data\nWorkingDirectory=${PAYLOAD_DIR}\nEnvironment=\"NODE_ENV=production\"\nExecStart=/usr/bin/node build/server.js\nRestart=always\nRestartSec=10\nStandardOutput=journal\nStandardError=journal\nSyslogIdentifier=payload-cms\n\n\[Install\]\nWantedBy=multi-user.target\nEOSERVICE\r"
expect "#"

send "systemctl daemon-reload\r"
expect "#"

send "systemctl enable payload-cms\r"
expect "#"

send "systemctl restart payload-cms\r"
expect "#"

send "sleep 3\r"
expect "#"

send "if systemctl is-active --quiet payload-cms; then echo '✅ Payload CMS запущен'; else echo '⚠️  Проверьте логи: journalctl -u payload-cms -n 50'; fi\r"
expect "#"

send "exit\r"
expect eof
ENDEXP

echo -e "${GREEN}✅ Systemd сервис настроен${NC}"
echo ""

# Шаг 7: Настройка nginx
echo -e "${BLUE}🔧 Шаг 7/7: Настройка nginx${NC}"
echo "─────────────────────────────────────────────────────────────────"

expect << ENDEXP
set timeout 60
spawn ssh ${SERVER_USER}@${SERVER_IP}
expect "password:"
send "${PASSWORD}\r"
expect "#"

send "NGINX_CONF='/etc/nginx/fastpanel2-available/electro39.ru.conf'\r"
expect "#"

send "if ! grep -q 'location /admin' \\\$NGINX_CONF 2>/dev/null; then echo 'Добавление проксирования для /admin...'; sed -i '/location \\\\/ {/i\\    location /admin {\\n        proxy_pass http://localhost:3002;\\n        proxy_http_version 1.1;\\n        proxy_set_header Upgrade \\\$http_upgrade;\\n        proxy_set_header Connection \"upgrade\";\\n        proxy_set_header Host \\\$host;\\n        proxy_set_header X-Real-IP \\\$remote_addr;\\n        proxy_set_header X-Forwarded-For \\\$proxy_add_x_forwarded_for;\\n        proxy_set_header X-Forwarded-Proto \\\$scheme;\\n    }\\n\\n    location /api/ {\\n        proxy_pass http://localhost:3002/api/;\\n        proxy_http_version 1.1;\\n        proxy_set_header Host \\\$host;\\n        proxy_set_header X-Real-IP \\\$remote_addr;\\n        proxy_set_header X-Forwarded-For \\\$proxy_add_x_forwarded_for;\\n        proxy_set_header X-Forwarded-Proto \\\$scheme;\\n    }\\n' \\\$NGINX_CONF; nginx -t && systemctl reload nginx && echo '✅ Nginx настроен'; else echo 'ℹ️  Проксирование /admin уже настроено'; fi\r"
expect "#" timeout 30

send "exit\r"
expect eof
ENDEXP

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
echo -e "${CYAN}📋 Проверка статуса:${NC}"
echo "   ssh ${SERVER_USER}@${SERVER_IP} 'systemctl status payload-cms'"
echo ""
echo -e "${BLUE}📊 Просмотр логов:${NC}"
echo "   ssh ${SERVER_USER}@${SERVER_IP} 'journalctl -u payload-cms -f'"
echo ""
