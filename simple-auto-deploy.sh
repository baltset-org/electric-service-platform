#!/bin/bash

# Простой автоматический деплой
set -e

echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  АВТОМАТИЧЕСКИЙ ДЕПЛОЙ ELECTRO39.RU                           ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""

GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

SERVER="root@176.98.178.109"
LOCAL_DIR="/Users/user/Documents/Projects/Github/balt-set.ru/electric-service-automation-main"

echo -e "${BLUE}📦 Сборка фронтенда${NC}"
cd "${LOCAL_DIR}"
npm run build
echo -e "${GREEN}✅ Собрано${NC}"
echo ""

echo -e "${BLUE}📦 Подготовка Payload${NC}"
cd payload-cms-working
cat > .env.production << 'EOF'
DATABASE_URI=postgresql://payload_user:SecurePass123!@localhost:5432/payload_db
PAYLOAD_SECRET=balt-set-payload-secret-2024
PORT=3002
PAYLOAD_PUBLIC_SERVER_URL=https://electro39.ru
NODE_ENV=production
EOF
echo -e "${GREEN}✅ Готово${NC}"
echo ""

echo -e "${BLUE}🚀 Создание архива${NC}"
cd "${LOCAL_DIR}"
tar -czf /tmp/deploy.tar.gz \
    -C dist . \
    --exclude node_modules \
    --exclude .git
    
tar -czf /tmp/payload.tar.gz \
    -C payload-cms-working . \
    --exclude node_modules \
    --exclude .git
echo -e "${GREEN}✅ Архивы созданы${NC}"
echo ""

echo -e "${BLUE}📤 Загрузка (потребуется пароль: pneDRE2K?Tz1k-)${NC}"
echo "Загрузка фронтенда..."
scp /tmp/deploy.tar.gz ${SERVER}:/tmp/

echo "Загрузка Payload..."
scp /tmp/payload.tar.gz ${SERVER}:/tmp/
echo -e "${GREEN}✅ Файлы загружены${NC}"
echo ""

echo -e "${BLUE}⚙️  Настройка сервера (потребуется пароль)${NC}"

ssh ${SERVER} 'bash -s' << 'ENDSSH'
set -e

# Установка пакетов
apt-get update -qq
command -v node || (curl -fsSL https://deb.nodesource.com/setup_18.x | bash - && apt-get install -y nodejs)
command -v psql || apt-get install -y postgresql postgresql-contrib
npm list -g pm2 || npm install -g pm2

# Создание директорий
mkdir -p /var/www/electro39.ru/{html,payload,logs}

# Распаковка
cd /var/www/electro39.ru/html
tar -xzf /tmp/deploy.tar.gz

cd /var/www/electro39.ru/payload
tar -xzf /tmp/payload.tar.gz

# PostgreSQL
sudo -u postgres psql << 'EOSQL'
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_user WHERE usename = 'payload_user') THEN
    CREATE USER payload_user WITH PASSWORD 'SecurePass123!';
  END IF;
END $$;
SELECT 'CREATE DATABASE payload_db OWNER payload_user'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'payload_db')\gexec
GRANT ALL PRIVILEGES ON DATABASE payload_db TO payload_user;
EOSQL

# Установка зависимостей Payload
cd /var/www/electro39.ru/payload
npm ci --production
npm run build || true

# PM2 конфиг
cat > ecosystem.config.js << 'EOPM2'
module.exports = {
  apps: [{
    name: 'payload-electro39',
    script: './src/server.ts',
    interpreter: 'node',
    interpreter_args: '-r ts-node/register',
    env: { NODE_ENV: 'production', PORT: 3002 }
  }]
};
EOPM2

# Запуск
pm2 delete payload-electro39 || true
pm2 start ecosystem.config.js
pm2 save
pm2 startup systemd -u root --hp /root || true

# Nginx
cat > /etc/nginx/sites-available/electro39.ru << 'EOFNGINX'
server {
    listen 80;
    server_name electro39.ru www.electro39.ru;
    root /var/www/electro39.ru/html;
    index index.html;
    
    location /api/ {
        proxy_pass http://localhost:3002/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    
    location /admin {
        proxy_pass http://localhost:3002/admin;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    
    location / {
        try_files $uri $uri/ /index.html;
    }
}
EOFNGINX

ln -sf /etc/nginx/sites-available/electro39.ru /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

# Права
chown -R www-data:www-data /var/www/electro39.ru

echo "✅ Всё готово!"
ENDSSH

echo ""
echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  ✅ ДЕПЛОЙ ЗАВЕРШЁН!                                          ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""
echo -e "${GREEN}🌐 Сайт: http://electro39.ru${NC}"
echo -e "${GREEN}📝 Админка: http://electro39.ru/admin${NC}"
echo ""
echo "Логин: up.karelia@yandex.ru"
echo "Пароль: 4Tnndd4d7"
echo ""
