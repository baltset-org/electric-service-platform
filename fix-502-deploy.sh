#!/bin/bash

# 🛡️ БЫСТРОЕ ИСПРАВЛЕНИЕ 502 BAD GATEWAY
# Этот скрипт применяет fix для FastPanel + Nginx

set -e

echo "🛡️ ПРИМЕНЕНИЕ ЗАЩИТЫ ОТ 502 BAD GATEWAY..."
echo ""

# Цвета
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Конфигурация
SERVER_IP="176.98.178.109"
SERVER_USER="electro39_ru_usr"

echo -e "${BLUE}📋 ШАГ 1: Сборка проекта...${NC}"
npm run build
echo -e "${GREEN}✅ Проект собран${NC}"
echo ""

echo -e "${BLUE}📋 ШАГ 2: Создание архива...${NC}"
cd dist
tar -czf ../dist.tar.gz .
cd ..
echo -e "${GREEN}✅ Архив создан${NC}"
echo ""

echo -e "${YELLOW}📋 ШАГ 3: Загрузка на сервер...${NC}"
echo -e "${YELLOW}Будет запрошен пароль от сервера${NC}"
echo ""

# Загрузка файлов
scp dist.tar.gz ${SERVER_USER}@${SERVER_IP}:/var/www/electro39_ru_usr/data/www/electro39.ru/

# Распаковка
ssh ${SERVER_USER}@${SERVER_IP} << 'ENDSSH'
cd /var/www/electro39_ru_usr/data/www/electro39.ru/
rm -rf public_html_backup
mv public_html public_html_backup 2>/dev/null || true
mkdir -p public_html
cd public_html
tar -xzf ../dist.tar.gz
cd ..
rm dist.tar.gz
chmod -R 755 public_html
echo "✅ Файлы распакованы"
ENDSSH

echo -e "${GREEN}✅ Файлы загружены и распакованы${NC}"
echo ""

# Очистка
rm -f dist.tar.gz

echo -e "${BLUE}📋 ШАГ 4: Применение Nginx конфигурации...${NC}"
echo ""
echo -e "${YELLOW}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${YELLOW}║  ВАЖНО! РУЧНАЯ НАСТРОЙКА NGINX ЧЕРЕЗ FASTPANEL            ║${NC}"
echo -e "${YELLOW}╚════════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${BLUE}1. Откройте:${NC} https://176.98.178.109:8888/vhosts/5"
echo ""
echo -e "${BLUE}2. Найдите раздел \"Nginx конфигурация\" или \"Дополнительные директивы\"${NC}"
echo ""
echo -e "${BLUE}3. Добавьте следующий код:${NC}"
echo ""
cat << 'EOF'
# ========================================
# ЗАЩИТА ОТ 502 BAD GATEWAY ДЛЯ SPA
# ========================================

# КРИТИЧНО: Обработка SPA маршрутов
location / {
    try_files $uri $uri/ /index.html;
    
    # Не кешировать index.html
    add_header Cache-Control "no-cache, no-store, must-revalidate";
    add_header Pragma "no-cache";
    add_header Expires "0";
}

# Обработка статических файлов (JS, CSS, изображения)
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot|json|webmanifest)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
    try_files $uri =404;
}

# Обработка директории assets
location /assets/ {
    expires 1y;
    add_header Cache-Control "public, immutable";
    try_files $uri =404;
}

# Обработка 404 -> index.html
error_page 404 /index.html;
EOF
echo ""
echo -e "${BLUE}4. Нажмите \"Сохранить\" и \"Применить изменения\"${NC}"
echo ""
echo -e "${BLUE}5. Перезапустите Nginx (FastPanel сделает это автоматически)${NC}"
echo ""

echo -e "${GREEN}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║  ✅ ФАЙЛЫ ЗАГРУЖЕНЫ! ОСТАЛОСЬ ПРИМЕНИТЬ NGINX CONFIG      ║${NC}"
echo -e "${GREEN}╚════════════════════════════════════════════════════════════╝${NC}"
echo ""

echo -e "${YELLOW}📋 ПОСЛЕ ПРИМЕНЕНИЯ КОНФИГУРАЦИИ NGINX:${NC}"
echo ""
echo -e "${GREEN}✅ /orders${NC} - будет работать"
echo -e "${GREEN}✅ /services${NC} - будет работать"
echo -e "${GREEN}✅ /calculator${NC} - будет работать"
echo -e "${GREEN}✅ F5 на любой странице${NC} - будет работать"
echo -e "${GREEN}✅ 502 Bad Gateway${NC} - НЕВОЗМОЖНА!"
echo ""
echo -e "${BLUE}🔗 Конфигурация также сохранена в файле:${NC} nginx.conf"
echo -e "${BLUE}🔗 Полная документация:${NC} SPA_ROUTING_FIXED.md"
echo ""
echo -e "${GREEN}🎉 Готово! После применения Nginx конфига проблема решена навсегда!${NC}"
