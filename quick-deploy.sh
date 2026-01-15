#!/bin/bash

# Быстрый деплой на electro39.ru по правилам deploy_final.exp
# Использование: ./quick-deploy.sh

set -e

echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  БЫСТРЫЙ ДЕПЛОЙ НА ELECTRO39.RU                              ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""

# Цвета для вывода
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Переменные (из deploy_final.exp)
SERVER_USER="electro39_ru_usr"
SERVER_IP="176.98.178.109"
SERVER_PASSWORD="gL,ipNuyCcP-8D"
REMOTE_DIR="/var/www/electro39_ru_usr/data/www/electro39.ru"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Проверка наличия необходимых команд
command -v npm >/dev/null 2>&1 || { echo -e "${RED}❌ npm не установлен${NC}" >&2; exit 1; }
command -v expect >/dev/null 2>&1 || { echo -e "${RED}❌ expect не установлен${NC}" >&2; echo "Установите: brew install expect" >&2; exit 1; }

echo -e "${BLUE}📦 Шаг 1: Сборка проекта${NC}"
echo "─────────────────────────────────────────────────────────────────"

cd "${SCRIPT_DIR}"

# Установка зависимостей (если нужно)
if [ ! -d "node_modules" ]; then
  echo "Установка зависимостей..."
  npm install
fi

# Сборка проекта
echo "Сборка production версии..."
npm run build

if [ ! -d "dist" ]; then
  echo -e "${RED}❌ Ошибка: папка dist не создана!${NC}"
  exit 1
fi

echo -e "${GREEN}✅ Проект успешно собран${NC}"
echo ""

echo -e "${BLUE}📦 Шаг 2: Создание архива${NC}"
echo "─────────────────────────────────────────────────────────────────"

# Создание архива
cd dist
tar -czf ../dist.tar.gz .
cd ..

if [ ! -f "dist.tar.gz" ]; then
  echo -e "${RED}❌ Ошибка: архив dist.tar.gz не создан!${NC}"
  exit 1
fi

echo -e "${GREEN}✅ Архив создан${NC}"
echo ""

echo -e "${BLUE}📤 Шаг 3: Загрузка на сервер${NC}"
echo "─────────────────────────────────────────────────────────────────"
echo "Сервер: ${SERVER_IP}"
echo "Пользователь: ${SERVER_USER}"
echo "Путь: ${REMOTE_DIR}"
echo ""

# Создание expect скрипта для загрузки
cat > /tmp/deploy_upload.exp << EOF
#!/usr/bin/expect -f
set timeout 300

spawn scp dist.tar.gz ${SERVER_USER}@${SERVER_IP}:${REMOTE_DIR}/

expect {
    "yes/no" { send "yes\r"; exp_continue }
    "password:" { send "${SERVER_PASSWORD}\r" }
}

expect eof
puts "\n✅ Загружено!"
EOF

chmod +x /tmp/deploy_upload.exp
/tmp/deploy_upload.exp

echo ""

echo -e "${BLUE}⚙️  Шаг 4: Распаковка и настройка${NC}"
echo "─────────────────────────────────────────────────────────────────"

# Создание expect скрипта для распаковки
cat > /tmp/deploy_extract.exp << EOF
#!/usr/bin/expect -f
set timeout 300

spawn ssh ${SERVER_USER}@${SERVER_IP}

expect {
    "yes/no" { send "yes\r"; exp_continue }
    "password:" { send "${SERVER_PASSWORD}\r" }
}

expect "\$ "
send "cd ${REMOTE_DIR}\r"
expect "\$ "
send "mkdir -p public_html\r"
expect "\$ "
send "rm -rf public_html/*\r"
expect "\$ "
send "tar -xzf dist.tar.gz -C public_html/\r"
expect "\$ "
send "rm dist.tar.gz\r"
expect "\$ "
send "chmod -R 755 public_html\r"
expect "\$ "
send "exit\r"

expect eof
puts "\n✅ Деплой завершён!"
EOF

chmod +x /tmp/deploy_extract.exp
/tmp/deploy_extract.exp

# Удаление временных файлов
rm -f /tmp/deploy_upload.exp /tmp/deploy_extract.exp
rm -f dist.tar.gz

echo ""
echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  ✅ ДЕПЛОЙ ЗАВЕРШЁН УСПЕШНО!                                  ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""
echo -e "${GREEN}🌐 Сайт доступен по адресу:${NC}"
echo "   https://electro39.ru"
echo ""
echo -e "${BLUE}📋 Информация о сервере:${NC}"
echo "   IP: ${SERVER_IP}"
echo "   Пользователь: ${SERVER_USER}"
echo "   Путь: ${REMOTE_DIR}/public_html"
echo ""
