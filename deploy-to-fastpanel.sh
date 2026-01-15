#!/bin/bash

# Скрипт автоматического деплоя на FastPanel
# Домен: electro39.ru
# Сервер: 176.98.178.109

set -e

echo "🚀 Начинаем деплой на electro39.ru..."

# Цвета для вывода
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m'

# Конфигурация
SERVER_IP="176.98.178.109"
SERVER_USER="electro39_ru_usr"
SITE_DIR="/var/www/electro39_ru_usr/data/www/electro39.ru"
DOMAIN="electro39.ru"

echo -e "${BLUE}📦 Шаг 1: Сборка фронтенда...${NC}"
npm run build

if [ ! -d "dist" ]; then
    echo -e "${RED}❌ Ошибка: директория dist не создана${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Фронтенд успешно собран${NC}"

echo -e "${BLUE}📤 Шаг 2: Загрузка файлов на сервер...${NC}"

# Создаем временную директорию для бэкапа
BACKUP_DIR="backup_$(date +%Y%m%d_%H%M%S)"

ssh ${SERVER_USER}@${SERVER_IP} "
    cd ${SITE_DIR}
    
    # Создаем бэкап текущей версии
    if [ -d 'public_html' ]; then
        echo 'Создаем бэкап...'
        mkdir -p backups
        cp -r public_html backups/${BACKUP_DIR}
        echo 'Бэкап создан: backups/${BACKUP_DIR}'
    fi
    
    # Создаем директорию для фронтенда если её нет
    mkdir -p public_html
"

# Загружаем собранные файлы
echo "Загружаем файлы фронтенда..."
rsync -avz --delete \
    --exclude 'node_modules' \
    --exclude '.git' \
    --exclude '.env' \
    dist/ ${SERVER_USER}@${SERVER_IP}:${SITE_DIR}/public_html/

echo -e "${GREEN}✅ Файлы фронтенда загружены${NC}"

echo -e "${BLUE}📤 Шаг 3: Настройка Payload CMS...${NC}"

# Загружаем файлы Payload CMS
ssh ${SERVER_USER}@${SERVER_IP} "
    cd ${SITE_DIR}
    mkdir -p payload-cms
"

# Копируем необходимые файлы Payload
rsync -avz \
    --exclude 'node_modules' \
    --exclude '.git' \
    --exclude 'dist' \
    payload-cms-working/ ${SERVER_USER}@${SERVER_IP}:${SITE_DIR}/payload-cms/

echo -e "${GREEN}✅ Файлы Payload CMS загружены${NC}"

echo -e "${BLUE}⚙️  Шаг 4: Установка зависимостей на сервере...${NC}"

ssh ${SERVER_USER}@${SERVER_IP} "
    cd ${SITE_DIR}/payload-cms
    
    # Проверяем наличие Node.js
    if ! command -v node &> /dev/null; then
        echo '❌ Node.js не установлен на сервере!'
        exit 1
    fi
    
    echo 'Версия Node.js:'
    node --version
    
    # Устанавливаем зависимости
    echo 'Устанавливаем зависимости...'
    npm install --production
    
    # Создаем файл .env если его нет
    if [ ! -f '.env' ]; then
        echo 'Создаем .env файл...'
        cat > .env << 'EOF'
PAYLOAD_SECRET=ваш-секретный-ключ-замените-это
DATABASE_URI=mongodb://localhost:27017/payload
PORT=3002
PAYLOAD_PUBLIC_SERVER_URL=https://electro39.ru
EOF
    fi
"

echo -e "${GREEN}✅ Зависимости установлены${NC}"

echo -e "${BLUE}🔧 Шаг 5: Настройка PM2...${NC}"

# Создаем конфигурацию PM2
cat > ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: 'payload-cms',
    script: 'dist/server.js',
    cwd: '/var/www/electro39_ru_usr/data/www/electro39.ru/payload-cms',
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'production',
      PORT: 3002
    },
    error_file: './logs/error.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    autorestart: true,
    max_restarts: 10,
    min_uptime: '10s',
    max_memory_restart: '500M'
  }]
}
EOF

# Загружаем конфигурацию PM2
scp ecosystem.config.js ${SERVER_USER}@${SERVER_IP}:${SITE_DIR}/payload-cms/

ssh ${SERVER_USER}@${SERVER_IP} "
    cd ${SITE_DIR}/payload-cms
    
    # Создаем директорию для логов
    mkdir -p logs
    
    # Проверяем наличие PM2
    if ! command -v pm2 &> /dev/null; then
        echo 'Устанавливаем PM2...'
        npm install -g pm2
    fi
    
    # Останавливаем старый процесс если он есть
    pm2 delete payload-cms 2>/dev/null || true
    
    # Запускаем Payload CMS через PM2
    pm2 start ecosystem.config.js
    
    # Сохраняем конфигурацию PM2
    pm2 save
    
    # Настраиваем автозапуск PM2
    pm2 startup || true
    
    echo 'Статус PM2:'
    pm2 status
"

echo -e "${GREEN}✅ PM2 настроен и запущен${NC}"

echo -e "${BLUE}🌐 Шаг 6: Настройка Nginx...${NC}"

# Создаем конфигурацию Nginx для FastPanel
cat > nginx.conf << 'EOF'
# Конфигурация для electro39.ru
# Вставьте этот код в настройки сайта в FastPanel

location /api {
    proxy_pass http://localhost:3002;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_cache_bypass $http_upgrade;
    client_max_body_size 50M;
}

location /admin {
    proxy_pass http://localhost:3002;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_cache_bypass $http_upgrade;
}

location / {
    try_files $uri $uri/ /index.html;
}
EOF

echo -e "${BLUE}📋 Конфигурация Nginx сохранена в файл nginx.conf${NC}"
echo -e "${BLUE}Добавьте её в FastPanel по адресу: https://176.98.178.109:8888/vhosts/5${NC}"

echo ""
echo -e "${GREEN}✅ Деплой завершен успешно!${NC}"
echo ""
echo -e "${BLUE}📊 Информация о развертывании:${NC}"
echo -e "🌐 Сайт: https://${DOMAIN}"
echo -e "🔧 Админка Payload: https://${DOMAIN}/admin"
echo -e "📡 API: https://${DOMAIN}/api"
echo ""
echo -e "${BLUE}📝 Следующие шаги:${NC}"
echo "1. Откройте FastPanel: https://176.98.178.109:8888/vhosts/5"
echo "2. Добавьте конфигурацию Nginx из файла nginx.conf"
echo "3. Перезапустите Nginx в FastPanel"
echo "4. Проверьте работу сайта: https://${DOMAIN}"
echo ""
echo -e "${BLUE}🔍 Полезные команды для проверки:${NC}"
echo "ssh ${SERVER_USER}@${SERVER_IP}"
echo "pm2 status"
echo "pm2 logs payload-cms"
echo ""
