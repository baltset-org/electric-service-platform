#!/bin/bash

# УЛУЧШЕННЫЙ ДЕПЛОЙ НА ELECTRO39.RU
# Решает проблему с connection reset

set -e

echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  ДЕПЛОЙ НА ELECTRO39.RU (УЛУЧШЕННАЯ ВЕРСИЯ)                  ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""

# Цвета
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Конфигурация
SERVER_USER="root"
SERVER_IP="176.98.178.109"
SERVER_PASSWORD="gL,ipNuyCcP-8D"
REMOTE_DIR="/var/www/electro39_ru_usr/data/www/electro39.ru"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Проверка наличия expect
if ! command -v expect >/dev/null 2>&1; then
    echo -e "${RED}❌ expect не установлен${NC}"
    echo "Установите: brew install expect"
    exit 1
fi

# Шаг 1: Сборка проекта
echo -e "${BLUE}📦 Шаг 1: Сборка проекта${NC}"
echo "─────────────────────────────────────────────────────────────────"

cd "${SCRIPT_DIR}"

# Проверка node_modules
if [ ! -d "node_modules" ]; then
  echo "Установка зависимостей..."
  npm install
fi

# Сборка
echo "Сборка production версии..."
npm run build

if [ ! -d "dist" ]; then
  echo -e "${RED}❌ Ошибка: папка dist не создана!${NC}"
  exit 1
fi

echo -e "${GREEN}✅ Проект успешно собран${NC}"
echo ""

# Шаг 2: Создание архива
echo -e "${BLUE}📦 Шаг 2: Создание архива${NC}"
echo "─────────────────────────────────────────────────────────────────"

TIMESTAMP=$(date +%Y%m%d-%H%M%S)
ARCHIVE="dist-${TIMESTAMP}.tar.gz"

cd dist
tar -czf "../${ARCHIVE}" .
cd ..

if [ ! -f "${ARCHIVE}" ]; then
  echo -e "${RED}❌ Ошибка: архив не создан!${NC}"
  exit 1
fi

echo -e "${GREEN}✅ Архив создан: ${ARCHIVE}${NC}"
echo ""

# Шаг 3: Проверка подключения к серверу
echo -e "${BLUE}🔍 Шаг 3: Проверка подключения к серверу${NC}"
echo "─────────────────────────────────────────────────────────────────"

cat > /tmp/test_connection.exp << 'TESTEOF'
#!/usr/bin/expect -f
set timeout 20

set SERVER_USER [lindex $argv 0]
set SERVER_IP [lindex $argv 1]
set SERVER_PASSWORD [lindex $argv 2]

spawn ssh -o StrictHostKeyChecking=no -o ConnectTimeout=10 ${SERVER_USER}@${SERVER_IP} "echo 'Connection OK'"

expect {
    "yes/no" { 
        send "yes\r"
        exp_continue
    }
    "password:" { 
        send "${SERVER_PASSWORD}\r"
        exp_continue
    }
    "Connection OK" {
        puts "\n✅ Подключение успешно!"
        exit 0
    }
    "Permission denied" {
        puts "\n❌ Ошибка авторизации!"
        exit 1
    }
    timeout {
        puts "\n❌ Таймаут подключения!"
        exit 1
    }
    eof {
        exit 0
    }
}

expect eof
TESTEOF

chmod +x /tmp/test_connection.exp

if ! /tmp/test_connection.exp "${SERVER_USER}" "${SERVER_IP}" "${SERVER_PASSWORD}"; then
    echo -e "${RED}❌ Не удалось подключиться к серверу${NC}"
    echo ""
    echo -e "${YELLOW}💡 Попробуйте альтернативный способ:${NC}"
    echo "   1. Откройте FastPanel: http://176.98.178.109:8888"
    echo "   2. Логин: electro39_ru_usr"
    echo "   3. Файловый менеджер → загрузите ${ARCHIVE}"
    echo "   4. Terminal → выполните:"
    echo "      cd ${REMOTE_DIR}"
    echo "      mkdir -p public_html"
    echo "      tar -xzf ${ARCHIVE} -C public_html/"
    echo "      chmod -R 755 public_html"
    exit 1
fi

echo ""

# Шаг 4: Загрузка архива
echo -e "${BLUE}📤 Шаг 4: Загрузка архива${NC}"
echo "─────────────────────────────────────────────────────────────────"

cat > /tmp/deploy_upload.exp << 'UPLOADEOF'
#!/usr/bin/expect -f
set timeout 300

set SERVER_USER [lindex $argv 0]
set SERVER_IP [lindex $argv 1]
set SERVER_PASSWORD [lindex $argv 2]
set ARCHIVE [lindex $argv 3]
set REMOTE_DIR [lindex $argv 4]

puts "Загрузка файла ${ARCHIVE}..."

spawn scp -o StrictHostKeyChecking=no -o ConnectTimeout=10 ${ARCHIVE} ${SERVER_USER}@${SERVER_IP}:${REMOTE_DIR}/

expect {
    "yes/no" { 
        send "yes\r"
        exp_continue
    }
    "password:" { 
        send "${SERVER_PASSWORD}\r"
    }
    timeout {
        puts "\n❌ Таймаут при загрузке!"
        exit 1
    }
}

expect {
    "100%" {
        puts "\n✅ Файл загружен успешно!"
        expect eof
        exit 0
    }
    "Permission denied" {
        puts "\n❌ Ошибка доступа!"
        exit 1
    }
    timeout {
        puts "\n❌ Таймаут при загрузке!"
        exit 1
    }
    eof {
        exit 0
    }
}
UPLOADEOF

chmod +x /tmp/deploy_upload.exp

if ! /tmp/deploy_upload.exp "${SERVER_USER}" "${SERVER_IP}" "${SERVER_PASSWORD}" "${ARCHIVE}" "${REMOTE_DIR}"; then
    echo -e "${RED}❌ Ошибка при загрузке${NC}"
    exit 1
fi

echo ""

# Шаг 5: Распаковка на сервере
echo -e "${BLUE}⚙️  Шаг 5: Распаковка и настройка${NC}"
echo "─────────────────────────────────────────────────────────────────"

cat > /tmp/deploy_extract.exp << 'EXTRACTEOF'
#!/usr/bin/expect -f
set timeout 300

set SERVER_USER [lindex $argv 0]
set SERVER_IP [lindex $argv 1]
set SERVER_PASSWORD [lindex $argv 2]
set ARCHIVE [lindex $argv 3]
set REMOTE_DIR [lindex $argv 4]

spawn ssh -o StrictHostKeyChecking=no ${SERVER_USER}@${SERVER_IP}

expect {
    "yes/no" { 
        send "yes\r"
        exp_continue
    }
    "password:" { 
        send "${SERVER_PASSWORD}\r"
    }
}

expect "\$ "
send "cd ${REMOTE_DIR}\r"

expect "\$ "
send "mkdir -p public_html\r"

expect "\$ "
send "rm -rf public_html/*\r"

expect "\$ "
send "tar -xzf ${ARCHIVE} -C public_html/\r"

expect "\$ "
send "rm ${ARCHIVE}\r"

expect "\$ "
send "chmod -R 755 public_html\r"

expect "\$ "
send "ls -lh public_html/ | head -5\r"

expect "\$ "
send "exit\r"

expect eof
puts "\n✅ Распаковка завершена!"
EXTRACTEOF

chmod +x /tmp/deploy_extract.exp

if ! /tmp/deploy_extract.exp "${SERVER_USER}" "${SERVER_IP}" "${SERVER_PASSWORD}" "$(basename ${ARCHIVE})" "${REMOTE_DIR}"; then
    echo -e "${RED}❌ Ошибка при распаковке${NC}"
    exit 1
fi

# Очистка
rm -f /tmp/test_connection.exp /tmp/deploy_upload.exp /tmp/deploy_extract.exp
rm -f "${ARCHIVE}"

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
echo "   Пользователь: ${SERVER_USER}"
echo "   Путь: ${REMOTE_DIR}/public_html"
echo ""
