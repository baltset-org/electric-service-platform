#!/bin/bash

# Полностью автоматический деплой на electro39.ru через FastPanel
set -e

echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  АВТОМАТИЧЕСКИЙ ДЕПЛОЙ НА ELECTRO39.RU                        ║"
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
SERVER_PASS="pneDRE2K?Tz1k-"
DOMAIN="electro39.ru"
LOCAL_DIR="/Users/user/Documents/Projects/Github/balt-set.ru/electric-service-automation-main"

echo -e "${BLUE}📦 Шаг 1: Сборка фронтенда${NC}"
echo "─────────────────────────────────────────────────────────────────"

cd "${LOCAL_DIR}"
npm run build

echo -e "${GREEN}✅ Фронтенд собран${NC}"
echo ""

echo -e "${BLUE}📦 Шаг 2: Подготовка Payload CMS${NC}"
echo "─────────────────────────────────────────────────────────────────"

cd "${LOCAL_DIR}/payload-cms-working"

cat > .env.production << 'EOF'
DATABASE_URI=postgresql://payload_user:SecurePass123!@localhost:5432/payload_db
PAYLOAD_SECRET=balt-set-payload-secret-2024-production
PORT=3002
PAYLOAD_PUBLIC_SERVER_URL=https://electro39.ru
NODE_ENV=production
EOF

echo -e "${GREEN}✅ Payload подготовлен${NC}"
echo ""

echo -e "${BLUE}🌐 Шаг 3: Настройка сервера и создание структуры${NC}"
echo "─────────────────────────────────────────────────────────────────"

# Используем sshpass для автоматической аутентификации
if ! command -v sshpass &> /dev/null; then
    echo "Установка sshpass..."
    brew install hudochenkov/sshpass/sshpass 2>/dev/null || {
        echo -e "${YELLOW}⚠️  sshpass не установлен. Используем expect...${NC}"
        USE_EXPECT=1
    }
fi

# Создаём expect скрипт для автоматизации SSH
cat > /tmp/deploy_script.exp << 'EXPEOF'
#!/usr/bin/expect -f

set timeout -1
set server_ip "176.98.178.109"
set server_user "root"
set server_pass "pneDRE2K?Tz1k-"

# Подключение к серверу
spawn ssh -o StrictHostKeyChecking=no $server_user@$server_ip

# Обработка запроса пароля
expect {
    "password:" {
        send "$server_pass\r"
        exp_continue
    }
    "# " {
        # Выполняем команды на сервере
        send "set -e\r"
        
        # Установка необходимых пакетов
        send "echo 'Установка пакетов...'\r"
        send "apt-get update -qq\r"
        expect "# "
        
        # Установка Node.js
        send "if ! command -v node &> /dev/null; then curl -fsSL https://deb.nodesource.com/setup_18.x | bash - && apt-get install -y nodejs; fi\r"
        expect "# "
        
        # Установка PostgreSQL
        send "if ! command -v psql &> /dev/null; then apt-get install -y postgresql postgresql-contrib; fi\r"
        expect "# "
        
        # Установка PM2
        send "npm install -g pm2 2>/dev/null || true\r"
        expect "# "
        
        # Создание директорий
        send "mkdir -p /var/www/electro39.ru/html\r"
        send "mkdir -p /var/www/electro39.ru/payload\r"
        send "mkdir -p /var/www/electro39.ru/logs\r"
        expect "# "
        
        # Настройка PostgreSQL
        send "sudo -u postgres psql -c \"CREATE USER IF NOT EXISTS payload_user WITH PASSWORD 'SecurePass123!';\" 2>/dev/null || true\r"
        expect "# "
        send "sudo -u postgres psql -c \"CREATE DATABASE payload_db OWNER payload_user;\" 2>/dev/null || true\r"
        expect "# "
        send "sudo -u postgres psql -c \"GRANT ALL PRIVILEGES ON DATABASE payload_db TO payload_user;\" 2>/dev/null || true\r"
        expect "# "
        
        send "echo 'Сервер настроен'\r"
        send "exit\r"
    }
}

expect eof
EXPEOF

chmod +x /tmp/deploy_script.exp
/tmp/deploy_script.exp

echo -e "${GREEN}✅ Сервер настроен${NC}"
echo ""

echo -e "${BLUE}🚀 Шаг 4: Загрузка файлов${NC}"
echo "─────────────────────────────────────────────────────────────────"

# Создаём expect скрипт для rsync с паролем
cat > /tmp/rsync_frontend.exp << 'EXPEOF'
#!/usr/bin/expect -f

set timeout -1
set server_pass "pneDRE2K?Tz1k-"

spawn rsync -avz --delete \
    --exclude node_modules \
    --exclude .git \
    /Users/user/Documents/Projects/Github/balt-set.ru/electric-service-automation-main/dist/ \
    root@176.98.178.109:/var/www/electro39.ru/html/

expect {
    "password:" {
        send "$server_pass\r"
        exp_continue
    }
    eof
}
EXPEOF

chmod +x /tmp/rsync_frontend.exp
/tmp/rsync_frontend.exp

echo "Загрузка Payload CMS..."

cat > /tmp/rsync_payload.exp << 'EXPEOF'
#!/usr/bin/expect -f

set timeout -1
set server_pass "pneDRE2K?Tz1k-"

spawn rsync -avz --delete \
    --exclude node_modules \
    --exclude .git \
    /Users/user/Documents/Projects/Github/balt-set.ru/electric-service-automation-main/payload-cms-working/ \
    root@176.98.178.109:/var/www/electro39.ru/payload/

expect {
    "password:" {
        send "$server_pass\r"
        exp_continue
    }
    eof
}
EXPEOF

chmod +x /tmp/rsync_payload.exp
/tmp/rsync_payload.exp

echo -e "${GREEN}✅ Файлы загружены${NC}"
echo ""

echo -e "${BLUE}⚙️  Шаг 5: Установка зависимостей и запуск Payload${NC}"
echo "─────────────────────────────────────────────────────────────────"

cat > /tmp/setup_payload.exp << 'EXPEOF'
#!/usr/bin/expect -f

set timeout -1
set server_pass "pneDRE2K?Tz1k-"

spawn ssh -o StrictHostKeyChecking=no root@176.98.178.109

expect {
    "password:" {
        send "$server_pass\r"
        expect "# "
        
        # Установка зависимостей Payload
        send "cd /var/www/electro39.ru/payload\r"
        expect "# "
        send "npm ci --production\r"
        expect "# "
        
        # Сборка Payload
        send "npm run build 2>/dev/null || true\r"
        expect "# "
        
        # Создание PM2 конфига
        send "cat > ecosystem.config.js << 'EOPM2'\nmodule.exports = {\n  apps: [{\n    name: 'payload-electro39',\n    script: './src/server.ts',\n    interpreter: 'node',\n    interpreter_args: '-r ts-node/register',\n    instances: 1,\n    exec_mode: 'fork',\n    autorestart: true,\n    watch: false,\n    max_memory_restart: '1G',\n    env: {\n      NODE_ENV: 'production',\n      PORT: 3002\n    },\n    error_file: '/var/www/electro39.ru/logs/payload-error.log',\n    out_file: '/var/www/electro39.ru/logs/payload-out.log'\n  }]\n};\nEOPM2\n\r"
        expect "# "
        
        # Запуск PM2
        send "pm2 delete payload-electro39 2>/dev/null || true\r"
        expect "# "
        send "pm2 start ecosystem.config.js\r"
        expect "# "
        send "pm2 save\r"
        expect "# "
        send "pm2 startup systemd -u root --hp /root 2>/dev/null || true\r"
        expect "# "
        
        # Настройка прав
        send "chown -R www-data:www-data /var/www/electro39.ru/html\r"
        send "chown -R www-data:www-data /var/www/electro39.ru/payload\r"
        expect "# "
        
        send "exit\r"
    }
}

expect eof
EXPEOF

chmod +x /tmp/setup_payload.exp
/tmp/setup_payload.exp

echo -e "${GREEN}✅ Payload CMS установлен и запущен${NC}"
echo ""

echo -e "${BLUE}🌐 Шаг 6: Настройка Nginx${NC}"
echo "─────────────────────────────────────────────────────────────────"

cat > /tmp/setup_nginx.exp << 'EXPEOF'
#!/usr/bin/expect -f

set timeout -1
set server_pass "pneDRE2K?Tz1k-"

spawn ssh -o StrictHostKeyChecking=no root@176.98.178.109

expect {
    "password:" {
        send "$server_pass\r"
        expect "# "
        
        # Создание конфигурации Nginx
        send "cat > /etc/nginx/sites-available/electro39.ru << 'EOFNGINX'\nserver {\n    listen 80;\n    listen \[::]:80;\n    server_name electro39.ru www.electro39.ru;\n    \n    root /var/www/electro39.ru/html;\n    index index.html;\n    \n    access_log /var/www/electro39.ru/logs/access.log;\n    error_log /var/www/electro39.ru/logs/error.log;\n    \n    gzip on;\n    gzip_vary on;\n    gzip_min_length 1024;\n    gzip_types text/plain text/css text/xml text/javascript application/javascript application/json;\n    \n    location /api/ {\n        proxy_pass http://localhost:3002/api/;\n        proxy_http_version 1.1;\n        proxy_set_header Upgrade \$http_upgrade;\n        proxy_set_header Connection 'upgrade';\n        proxy_set_header Host \$host;\n        proxy_set_header X-Real-IP \$remote_addr;\n        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;\n        proxy_set_header X-Forwarded-Proto \$scheme;\n    }\n    \n    location /admin {\n        proxy_pass http://localhost:3002/admin;\n        proxy_http_version 1.1;\n        proxy_set_header Upgrade \$http_upgrade;\n        proxy_set_header Connection 'upgrade';\n        proxy_set_header Host \$host;\n        proxy_set_header X-Real-IP \$remote_addr;\n        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;\n        proxy_set_header X-Forwarded-Proto \$scheme;\n    }\n    \n    location / {\n        try_files \$uri \$uri/ /index.html;\n    }\n    \n    location ~* \\.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2|ttf|eot)\$ {\n        expires 1y;\n        add_header Cache-Control \"public, immutable\";\n    }\n}\nEOFNGINX\n\r"
        expect "# "
        
        # Активация конфига
        send "ln -sf /etc/nginx/sites-available/electro39.ru /etc/nginx/sites-enabled/\r"
        expect "# "
        send "rm -f /etc/nginx/sites-enabled/default\r"
        expect "# "
        send "nginx -t\r"
        expect "# "
        send "systemctl reload nginx\r"
        expect "# "
        
        send "exit\r"
    }
}

expect eof
EXPEOF

chmod +x /tmp/setup_nginx.exp
/tmp/setup_nginx.exp

echo -e "${GREEN}✅ Nginx настроен${NC}"
echo ""

# Очистка временных файлов
rm -f /tmp/deploy_script.exp /tmp/rsync_*.exp /tmp/setup_*.exp

echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  ✅ ДЕПЛОЙ ЗАВЕРШЁН УСПЕШНО!                                  ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""
echo -e "${GREEN}🌐 Ваш сайт доступен:${NC}"
echo "   Фронтенд: http://electro39.ru"
echo "   Админка: http://electro39.ru/admin"
echo "   API: http://electro39.ru/api"
echo ""
echo -e "${BLUE}🔐 Учётные данные Payload CMS:${NC}"
echo "   Email: up.karelia@yandex.ru"
echo "   Пароль: 4Tnndd4d7"
echo ""
echo -e "${YELLOW}📝 Для установки SSL:${NC}"
echo "   ssh root@${SERVER_IP}"
echo "   apt install certbot python3-certbot-nginx"
echo "   certbot --nginx -d electro39.ru -d www.electro39.ru"
echo ""
echo -e "${BLUE}📊 Управление:${NC}"
echo "   pm2 status"
echo "   pm2 logs payload-electro39"
echo "   pm2 restart payload-electro39"
echo ""
