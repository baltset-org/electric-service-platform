#!/bin/bash

# Быстрое обновление фронтенда на FastPanel
# Использовать когда нужно обновить только фронтенд без бэкенда

set -e

echo "🚀 Быстрое обновление фронтенда на electro39.ru..."

GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

SERVER_IP="176.98.178.109"
SERVER_USER="electro39_ru_usr"
SITE_DIR="/var/www/electro39_ru_usr/data/www/electro39.ru"

echo -e "${BLUE}📦 Сборка фронтенда...${NC}"
npm run build

echo -e "${BLUE}📤 Загрузка файлов...${NC}"
rsync -avz --delete dist/ ${SERVER_USER}@${SERVER_IP}:${SITE_DIR}/public_html/

echo -e "${GREEN}✅ Фронтенд обновлен!${NC}"
echo "🌐 Проверьте: https://electro39.ru"
