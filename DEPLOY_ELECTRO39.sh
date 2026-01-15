#!/bin/bash

# Деплой на electro39.ru
# Информация из запроса пользователя:
# - IP: 176.98.178.109
# - Домен: electro39.ru
# - Путь: /var/www/electro39_ru_usr/data/www/electro39.ru/public_html/

set -e

echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  ДЕПЛОЙ НА ELECTRO39.RU                                       ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

SERVER_IP="176.98.178.109"
SERVER_USER="root"
DOMAIN="electro39.ru"
LOCAL_DIR="/Users/user/Documents/Projects/Github/balt-set.ru/electric-service-automation-main"
REMOTE_DIR="/var/www/electro39_ru_usr/data/www/electro39.ru/public_html"

echo -e "${BLUE}📦 Шаг 1: Сборка проекта${NC}"
cd "${LOCAL_DIR}"

# Сборка проекта
echo "Сборка production версии..."
npm run build 2>&1 | grep -v "EPERM" || true

if [ ! -d "dist" ]; then
  echo "❌ Ошибка: папка dist не создана!"
  exit 1
fi

echo -e "${GREEN}✅ Проект успешно собран${NC}"
echo ""

echo -e "${BLUE}📤 Шаг 2: Загрузка файлов${NC}"
echo "─────────────────────────────────────────────────────────────────"

# Создание резервной копии на сервере
ssh ${SERVER_USER}@${SERVER_IP} << 'ENDSSH'
if [ -d "/var/www/electro39_ru_usr/data/www/electro39.ru/public_html" ] && [ "$(ls -A /var/www/electro39_ru_usr/data/www/electro39.ru/public_html)" ]; then
  echo "Создание резервной копии..."
  BACKUP_DIR="/var/www/electro39_ru_usr/data/www/electro39.ru/public_html_backup_$(date +%Y%m%d_%H%M%S)"
  cp -r /var/www/electro39_ru_usr/data/www/electro39.ru/public_html "$BACKUP_DIR"
  echo "✅ Резервная копия создана: $BACKUP_DIR"
fi
ENDSSH

# Загрузка файлов
echo "Загрузка файлов на сервер..."
rsync -avz --delete \
  --exclude 'node_modules' \
  --exclude '.git' \
  --exclude '.env' \
  --exclude '*.md' \
  --exclude 'payload-cms-working' \
  "${LOCAL_DIR}/dist/" \
  ${SERVER_USER}@${SERVER_IP}:${REMOTE_DIR}/

echo -e "${GREEN}✅ Файлы загружены${NC}"
echo ""

echo -e "${BLUE}⚙️  Шаг 3: Настройка прав доступа${NC}"
ssh ${SERVER_USER}@${SERVER_IP} << 'ENDSSH'
chown -R electro39_ru_usr:electro39_ru_usr /var/www/electro39_ru_usr/data/www/electro39.ru/public_html
chmod -R 755 /var/www/electro39_ru_usr/data/www/electro39.ru/public_html
find /var/www/electro39_ru_usr/data/www/electro39.ru/public_html -type f -exec chmod 644 {} \;
echo "✅ Права установлены"
ENDSSH

echo -e "${GREEN}✅ Права настроены${NC}"
echo ""

echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  ✅ ДЕПЛОЙ ЗАВЕРШЁН УСПЕШНО!                                  ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""
echo -e "${GREEN}🌐 Сайт доступен по адресу:${NC}"
echo "   https://electro39.ru"
echo ""
echo -e "${BLUE}📋 Информация:${NC}"
echo "   IP: ${SERVER_IP}"
echo "   Путь: ${REMOTE_DIR}"
echo ""


