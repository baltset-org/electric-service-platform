#!/bin/bash

# Деплой на electro39.ru
# Информация о сервере:
# - IP: 176.98.178.109
# - Домен: electro39.ru
# - SSH: root@176.98.178.109
# - FastPanel: http://176.98.178.109:8888

set -e

echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  ДЕПЛОЙ НА ELECTRO39.RU                                       ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""

# Цвета для вывода
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Переменные
SERVER_IP="176.98.178.109"
SERVER_USER="root"
DOMAIN="electro39.ru"
LOCAL_DIR="/Users/user/Documents/Projects/Github/balt-set.ru/electric-service-automation-main"
REMOTE_DIR="/var/www/${DOMAIN}/html"

echo -e "${BLUE}📦 Шаг 1: Сборка проекта${NC}"
echo "─────────────────────────────────────────────────────────────────"

cd "${LOCAL_DIR}"

# Установка зависимостей (если нужно)
if [ ! -d "node_modules" ]; then
  echo "Установка зависимостей..."
  npm install
fi

# Сборка проекта
echo "Сборка production версии..."
npm run build

if [ ! -d "dist" ]; then
  echo "❌ Ошибка: папка dist не создана!"
  exit 1
fi

echo -e "${GREEN}✅ Проект успешно собран${NC}"
echo ""

echo -e "${BLUE}📤 Шаг 2: Подключение к серверу${NC}"
echo "─────────────────────────────────────────────────────────────────"
echo "Сервер: ${SERVER_IP}"
echo "Домен: ${DOMAIN}"
echo ""

# Создание директории на сервере (если не существует)
echo "Создание директорий на сервере..."
ssh ${SERVER_USER}@${SERVER_IP} << 'ENDSSH'
# Создание директории для сайта
mkdir -p /var/www/electro39.ru/html
mkdir -p /var/www/electro39.ru/logs

# Создание резервной копии (если существует)
if [ -d "/var/www/electro39.ru/html_backup" ]; then
  rm -rf /var/www/electro39.ru/html_backup
fi

if [ -d "/var/www/electro39.ru/html" ] && [ "$(ls -A /var/www/electro39.ru/html)" ]; then
  echo "Создание резервной копии..."
  mv /var/www/electro39.ru/html /var/www/electro39.ru/html_backup
  mkdir -p /var/www/electro39.ru/html
fi

echo "✅ Директории подготовлены"
ENDSSH

echo -e "${GREEN}✅ Сервер подготовлен${NC}"
echo ""

echo -e "${BLUE}🚀 Шаг 3: Загрузка файлов${NC}"
echo "─────────────────────────────────────────────────────────────────"

# Загрузка файлов на сервер
echo "Загрузка файлов..."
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

echo -e "${BLUE}⚙️  Шаг 4: Настройка прав доступа${NC}"
echo "─────────────────────────────────────────────────────────────────"

ssh ${SERVER_USER}@${SERVER_IP} << 'ENDSSH'
# Установка правильных прав
chown -R www-data:www-data /var/www/electro39.ru/html
chmod -R 755 /var/www/electro39.ru/html
find /var/www/electro39.ru/html -type f -exec chmod 644 {} \;

echo "✅ Права установлены"
ENDSSH

echo -e "${GREEN}✅ Права настроены${NC}"
echo ""

echo -e "${BLUE}🌐 Шаг 5: Настройка Nginx${NC}"
echo "─────────────────────────────────────────────────────────────────"

# Создание конфигурации Nginx
cat > /tmp/electro39.ru.conf << 'EOF'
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
    
    # Основная конфигурация для SPA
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
scp /tmp/electro39.ru.conf ${SERVER_USER}@${SERVER_IP}:/etc/nginx/sites-available/electro39.ru

# Активация конфигурации
ssh ${SERVER_USER}@${SERVER_IP} << 'ENDSSH'
# Создание симлинка
ln -sf /etc/nginx/sites-available/electro39.ru /etc/nginx/sites-enabled/

# Проверка конфигурации Nginx
nginx -t

# Перезагрузка Nginx
systemctl reload nginx

echo "✅ Nginx настроен и перезагружен"
ENDSSH

echo -e "${GREEN}✅ Nginx настроен${NC}"
echo ""

echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  ✅ ДЕПЛОЙ ЗАВЕРШЁН УСПЕШНО!                                  ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""
echo -e "${GREEN}🌐 Сайт доступен по адресу:${NC}"
echo "   http://electro39.ru"
echo "   http://www.electro39.ru"
echo ""
echo -e "${BLUE}📋 Информация о сервере:${NC}"
echo "   IP: ${SERVER_IP}"
echo "   SSH: ${SERVER_USER}@${SERVER_IP}"
echo "   Путь: ${REMOTE_DIR}"
echo ""
echo -e "${YELLOW}🔐 Следующие шаги:${NC}"
echo "   1. Убедитесь, что DNS домена electro39.ru указывает на ${SERVER_IP}"
echo "   2. Установите SSL сертификат (Let's Encrypt)"
echo "   3. Настройте переменные окружения для production"
echo ""
