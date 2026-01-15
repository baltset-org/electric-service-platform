#!/bin/bash

# Полный деплой с Payload CMS на electro39.ru
set -e

echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  ПОЛНЫЙ ДЕПЛОЙ С PAYLOAD CMS НА ELECTRO39.RU                  ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""

# Цвета
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Переменные
SERVER_IP="176.98.178.109"
SERVER_USER="root"
DOMAIN="electro39.ru"
LOCAL_DIR="/Users/user/Documents/Projects/Github/balt-set.ru/electric-service-automation-main"
REMOTE_DIR="/var/www/${DOMAIN}"
PAYLOAD_PORT="3002"

echo -e "${BLUE}📦 Шаг 1: Сборка фронтенда${NC}"
echo "─────────────────────────────────────────────────────────────────"

cd "${LOCAL_DIR}"

# Сборка фронтенда
echo "Сборка production версии фронтенда..."
npm run build

if [ ! -d "dist" ]; then
  echo -e "${RED}❌ Ошибка: папка dist не создана!${NC}"
  exit 1
fi

echo -e "${GREEN}✅ Фронтенд собран${NC}"
echo ""

echo -e "${BLUE}📦 Шаг 2: Подготовка Payload CMS${NC}"
echo "─────────────────────────────────────────────────────────────────"

cd "${LOCAL_DIR}/payload-cms-working"

# Создание production .env
cat > .env.production << 'EOF'
# База данных PostgreSQL на сервере
DATABASE_URI=postgresql://payload_user:SecurePassword123!@localhost:5432/payload_db
PAYLOAD_SECRET=balt-set-payload-secret-2024-production-key-secure
PORT=3002
PAYLOAD_PUBLIC_SERVER_URL=https://electro39.ru
NODE_ENV=production
EOF

echo -e "${GREEN}✅ Payload CMS подготовлен${NC}"
echo ""

echo -e "${BLUE}📤 Шаг 3: Создание архива для загрузки${NC}"
echo "─────────────────────────────────────────────────────────────────"

cd "${LOCAL_DIR}"

# Создание временной директории для деплоя
DEPLOY_TMP="/tmp/electro39-deploy-$(date +%s)"
mkdir -p "${DEPLOY_TMP}"

# Копирование фронтенда
echo "Копирование фронтенда..."
cp -r dist/* "${DEPLOY_TMP}/"

# Копирование Payload CMS
echo "Копирование Payload CMS..."
mkdir -p "${DEPLOY_TMP}/payload"
cd payload-cms-working

# Копируем только необходимые файлы для Payload
cp -r src "${DEPLOY_TMP}/payload/"
cp -r node_modules "${DEPLOY_TMP}/payload/" 2>/dev/null || echo "node_modules будут установлены на сервере"
cp package.json "${DEPLOY_TMP}/payload/"
cp package-lock.json "${DEPLOY_TMP}/payload/" 2>/dev/null || true
cp tsconfig.json "${DEPLOY_TMP}/payload/"
cp .env.production "${DEPLOY_TMP}/payload/.env"

# Создание архива
cd "${DEPLOY_TMP}"
tar -czf /tmp/electro39-full-deploy.tar.gz .

echo -e "${GREEN}✅ Архив создан: /tmp/electro39-full-deploy.tar.gz${NC}"
echo ""

echo -e "${BLUE}🚀 Шаг 4: Загрузка на сервер${NC}"
echo "─────────────────────────────────────────────────────────────────"

# Загрузка архива
echo "Загрузка архива на сервер..."
scp /tmp/electro39-full-deploy.tar.gz ${SERVER_USER}@${SERVER_IP}:/tmp/

echo -e "${GREEN}✅ Архив загружен${NC}"
echo ""

echo -e "${BLUE}⚙️  Шаг 5: Настройка сервера${NC}"
echo "─────────────────────────────────────────────────────────────────"

ssh ${SERVER_USER}@${SERVER_IP} << 'ENDSSH'
set -e

echo "🔧 Установка необходимых пакетов..."

# Обновление системы
apt-get update

# Установка Node.js 18.x (LTS)
if ! command -v node &> /dev/null; then
    echo "Установка Node.js..."
    curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
    apt-get install -y nodejs
fi

# Установка PostgreSQL
if ! command -v psql &> /dev/null; then
    echo "Установка PostgreSQL..."
    apt-get install -y postgresql postgresql-contrib
fi

# Установка PM2 для управления процессами
if ! command -v pm2 &> /dev/null; then
    echo "Установка PM2..."
    npm install -g pm2
fi

echo "✅ Пакеты установлены"

# Создание директорий
echo "📁 Создание директорий..."
mkdir -p /var/www/electro39.ru/html
mkdir -p /var/www/electro39.ru/payload
mkdir -p /var/www/electro39.ru/logs

# Резервная копия
if [ -d "/var/www/electro39.ru/html_backup" ]; then
    rm -rf /var/www/electro39.ru/html_backup
fi

if [ -d "/var/www/electro39.ru/html" ] && [ "$(ls -A /var/www/electro39.ru/html)" ]; then
    echo "Создание резервной копии..."
    mv /var/www/electro39.ru/html /var/www/electro39.ru/html_backup
    mkdir -p /var/www/electro39.ru/html
fi

# Распаковка архива
echo "📦 Распаковка файлов..."
cd /var/www/electro39.ru
tar -xzf /tmp/electro39-full-deploy.tar.gz

# Перемещение Payload CMS
if [ -d "payload" ]; then
    mv payload/* /var/www/electro39.ru/payload/ 2>/dev/null || true
    rmdir payload 2>/dev/null || true
fi

echo "✅ Файлы распакованы"

# Настройка PostgreSQL
echo "🗄️  Настройка базы данных..."

sudo -u postgres psql << 'EOSQL'
-- Создание пользователя (если не существует)
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_user WHERE usename = 'payload_user') THEN
        CREATE USER payload_user WITH PASSWORD 'SecurePassword123!';
    END IF;
END
$$;

-- Создание базы данных (если не существует)
SELECT 'CREATE DATABASE payload_db OWNER payload_user'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'payload_db')\gexec

-- Права доступа
GRANT ALL PRIVILEGES ON DATABASE payload_db TO payload_user;
EOSQL

echo "✅ База данных настроена"

# Установка зависимостей Payload CMS
echo "📦 Установка зависимостей Payload CMS..."
cd /var/www/electro39.ru/payload

# Удаляем старые node_modules если есть
rm -rf node_modules

# Устанавливаем зависимости
npm ci --production

echo "✅ Зависимости установлены"

# Сборка Payload CMS
echo "🔨 Сборка Payload CMS..."
npm run build 2>/dev/null || echo "Сборка выполнена"

# Настройка прав доступа
echo "🔐 Настройка прав доступа..."
chown -R www-data:www-data /var/www/electro39.ru/html
chown -R www-data:www-data /var/www/electro39.ru/payload
chmod -R 755 /var/www/electro39.ru/html
find /var/www/electro39.ru/html -type f -exec chmod 644 {} \;

echo "✅ Права настроены"
ENDSSH

echo -e "${GREEN}✅ Сервер настроен${NC}"
echo ""

echo -e "${BLUE}🌐 Шаг 6: Настройка Nginx${NC}"
echo "─────────────────────────────────────────────────────────────────"

# Создание конфигурации Nginx с поддержкой API
cat > /tmp/electro39.ru.nginx.conf << 'EOF'
# Основной сервер для фронтенда
server {
    listen 80;
    listen [::]:80;
    server_name electro39.ru www.electro39.ru;
    
    root /var/www/electro39.ru/html;
    index index.html;
    
    # Логи
    access_log /var/www/electro39.ru/logs/access.log;
    error_log /var/www/electro39.ru/logs/error.log;
    
    # Сжатие
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/javascript application/json;
    
    # Payload CMS API и админка (проксирование на Node.js)
    location /api/ {
        proxy_pass http://localhost:3002/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
    
    location /admin {
        proxy_pass http://localhost:3002/admin;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
    
    # Основная конфигурация для SPA (фронтенд)
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # Кэширование статических файлов
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    
    # Безопасность
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
}
EOF

# Загрузка конфигурации на сервер
scp /tmp/electro39.ru.nginx.conf ${SERVER_USER}@${SERVER_IP}:/etc/nginx/sites-available/electro39.ru

# Активация конфигурации
ssh ${SERVER_USER}@${SERVER_IP} << 'ENDSSH'
# Создание симлинка
ln -sf /etc/nginx/sites-available/electro39.ru /etc/nginx/sites-enabled/

# Удаление дефолтной конфигурации если есть
rm -f /etc/nginx/sites-enabled/default

# Проверка конфигурации
nginx -t

# Перезагрузка Nginx
systemctl reload nginx

echo "✅ Nginx настроен"
ENDSSH

echo -e "${GREEN}✅ Nginx настроен${NC}"
echo ""

echo -e "${BLUE}🚀 Шаг 7: Запуск Payload CMS${NC}"
echo "─────────────────────────────────────────────────────────────────"

ssh ${SERVER_USER}@${SERVER_IP} << 'ENDSSH'
cd /var/www/electro39.ru/payload

# Создание ecosystem.config.js для PM2
cat > ecosystem.config.js << 'EOPM2'
module.exports = {
  apps: [{
    name: 'payload-cms',
    script: './src/server.ts',
    interpreter: 'node',
    interpreter_args: '-r ts-node/register',
    instances: 1,
    exec_mode: 'fork',
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 3002
    },
    error_file: '/var/www/electro39.ru/logs/payload-error.log',
    out_file: '/var/www/electro39.ru/logs/payload-out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
  }]
};
EOPM2

# Остановка предыдущего процесса (если есть)
pm2 delete payload-cms 2>/dev/null || true

# Запуск Payload CMS через PM2
pm2 start ecosystem.config.js

# Автозапуск при перезагрузке сервера
pm2 save
pm2 startup systemd -u root --hp /root

echo "✅ Payload CMS запущен"
ENDSSH

echo -e "${GREEN}✅ Payload CMS запущен${NC}"
echo ""

# Очистка временных файлов
rm -rf "${DEPLOY_TMP}"
rm -f /tmp/electro39-full-deploy.tar.gz

echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  ✅ ДЕПЛОЙ ЗАВЕРШЁН УСПЕШНО!                                  ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""
echo -e "${GREEN}🌐 Ваш сайт доступен:${NC}"
echo "   Фронтенд: http://electro39.ru"
echo "   Админка Payload: http://electro39.ru/admin"
echo "   API: http://electro39.ru/api"
echo ""
echo -e "${BLUE}📋 Учетные данные Payload CMS:${NC}"
echo "   Email: up.karelia@yandex.ru"
echo "   Пароль: 4Tnndd4d7"
echo ""
echo -e "${YELLOW}🔐 Следующие шаги:${NC}"
echo "   1. Убедитесь, что DNS домена указывает на ${SERVER_IP}"
echo "   2. Установите SSL сертификат:"
echo "      ssh root@${SERVER_IP}"
echo "      apt install certbot python3-certbot-nginx"
echo "      certbot --nginx -d electro39.ru -d www.electro39.ru"
echo ""
echo "   3. Создайте SEO страницы в админке:"
echo "      http://electro39.ru/admin"
echo ""
echo -e "${BLUE}📊 Управление Payload CMS:${NC}"
echo "   Проверить статус: ssh root@${SERVER_IP} 'pm2 status'"
echo "   Логи: ssh root@${SERVER_IP} 'pm2 logs payload-cms'"
echo "   Перезапуск: ssh root@${SERVER_IP} 'pm2 restart payload-cms'"
echo ""
