#!/bin/bash

# Скрипт для настройки nginx для проксирования API запросов
# Запускается на сервере после деплоя

set -e

echo "🔧 Настройка nginx для API проксирования..."

# Путь к конфигурации сайта
NGINX_CONFIG="/etc/nginx/sites-available/electro39.ru"
BACKUP_CONFIG="${NGINX_CONFIG}.backup.$(date +%Y%m%d_%H%M%S)"

# Проверяем существование конфигурации
if [ ! -f "$NGINX_CONFIG" ]; then
    echo "❌ Файл конфигурации не найден: $NGINX_CONFIG"
    echo "Создайте конфигурацию сайта сначала"
    exit 1
fi

# Создаем резервную копию
echo "📋 Создание резервной копии конфигурации..."
cp "$NGINX_CONFIG" "$BACKUP_CONFIG"

# Запрашиваем ID функции yclients
echo ""
echo "Введите ID функции yclients из poehali.dev:"
echo "Например: abc123def-4567-8901-2345-678901234567"
read -p "YCLIENTS_FUNCTION_ID: " YCLIENTS_FUNCTION_ID

if [ -z "$YCLIENTS_FUNCTION_ID" ]; then
    echo "❌ ID функции не может быть пустым"
    exit 1
fi

# Создаем блок конфигурации API
API_CONFIG=$(cat <<EOF

# ========== API PROXY CONFIGURATION ==========
# Добавлено автоматически $(date)

location /api/ {
    # CORS заголовки
    add_header 'Access-Control-Allow-Origin' '*' always;
    add_header 'Access-Control-Allow-Methods' 'GET, POST, PUT, DELETE, OPTIONS' always;
    add_header 'Access-Control-Allow-Headers' 'Content-Type, Authorization, X-YClients-Signature' always;
    
    if (\$request_method = 'OPTIONS') {
        return 204;
    }
    
    # Проксирование на yClients API
    location ~ ^/api/yclients {
        proxy_pass https://functions.poehali.dev/${YCLIENTS_FUNCTION_ID};
        proxy_set_header Host functions.poehali.dev;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_ssl_verify off;
    }
    
    # Проксирование на Email API
    location ~ ^/api/send-email {
        proxy_pass https://functions.poehali.dev/844c657d-c59c-4e46-a6dc-f58689204e01;
        proxy_set_header Host functions.poehali.dev;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_ssl_verify off;
    }
    
    # Проксирование на Orders API
    location ~ ^/api/orders {
        proxy_pass https://functions.poehali.dev/011a42c8-fcaa-413f-b611-d66cb669ba4e;
        proxy_set_header Host functions.poehali.dev;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_ssl_verify off;
    }
    
    # Проксирование на Planfix API
    location ~ ^/api/planfix {
        proxy_pass https://functions.poehali.dev/fa59900f-ff39-40ef-99de-7d268159765e;
        proxy_set_header Host functions.poehali.dev;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_ssl_verify off;
    }
    
    # Проксирование на Telegram Auth
    location ~ ^/api/telegram-auth {
        proxy_pass https://functions.poehali.dev/bf3448cf-216e-4b95-882c-e2d877a5c34d;
        proxy_set_header Host functions.poehali.dev;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_ssl_verify off;
    }
    
    # Общий fallback для других API запросов
    proxy_pass https://functions.poehali.dev/011a42c8-fcaa-413f-b611-d66cb669ba4e;
    proxy_set_header Host functions.poehali.dev;
    proxy_set_header X-Real-IP \$remote_addr;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
    proxy_ssl_verify off;
}
# ========== END API PROXY CONFIGURATION ==========

EOF
)

# Проверяем, не добавлена ли уже конфигурация
if grep -q "API PROXY CONFIGURATION" "$NGINX_CONFIG"; then
    echo "⚠️  Конфигурация API уже существует. Обновляем..."
    # Удаляем старую конфигурацию
    sed -i '/========== API PROXY CONFIGURATION ==========/,/========== END API PROXY CONFIGURATION ==========/d' "$NGINX_CONFIG"
fi

# Добавляем конфигурацию перед закрывающей скобкой server блока
if grep -q "^}" "$NGINX_CONFIG"; then
    # Вставляем перед последней закрывающей скобкой
    sed -i '$i\
'"$API_CONFIG" "$NGINX_CONFIG"
else
    # Добавляем в конец файла
    echo "$API_CONFIG" >> "$NGINX_CONFIG"
fi

# Проверяем конфигурацию
echo "🔍 Проверка конфигурации nginx..."
if nginx -t; then
    echo "✅ Конфигурация валидна"
    echo "🔄 Перезагрузка nginx..."
    systemctl reload nginx
    echo "✅ Nginx перезагружен"
    echo ""
    echo "✅ Настройка завершена!"
    echo "📋 Резервная копия сохранена: $BACKUP_CONFIG"
else
    echo "❌ Ошибка в конфигурации nginx"
    echo "📋 Восстанавливаем из резервной копии..."
    cp "$BACKUP_CONFIG" "$NGINX_CONFIG"
    exit 1
fi



