#!/bin/bash

# Автономный деплой на electro39.ru через SCP без интерактивных запросов
# Использует SSH ключ если доступен, иначе потребует пароль

set -e

# Переменные
SERVER_IP="176.98.178.109"
SERVER_USER="root"
DOMAIN="electro39.ru"
LOCAL_DIR="/Users/user/Documents/Projects/Github/balt-set.ru/electric-service-automation-main"
REMOTE_DIR="/var/www/${DOMAIN}/html"
ARCHIVE_NAME="dist-latest.tar.gz"

# Цвета
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  АВТОНОМНЫЙ ДЕПЛОЙ НА ELECTRO39.RU                            ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""

cd "${LOCAL_DIR}"

# Проверка наличия архива
if [ ! -f "${ARCHIVE_NAME}" ]; then
    echo -e "${RED}❌ Ошибка: архив ${ARCHIVE_NAME} не найден!${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Архив найден: ${ARCHIVE_NAME}${NC}"
echo ""

# Добавление хоста в known_hosts автоматически
echo -e "${BLUE}🔐 Добавление сервера в known_hosts...${NC}"
ssh-keyscan -H ${SERVER_IP} >> ~/.ssh/known_hosts 2>/dev/null || true

echo -e "${BLUE}📤 Загрузка архива на сервер...${NC}"
# Используем scp с опцией -o StrictHostKeyChecking=no для автоматического принятия ключа
scp -o StrictHostKeyChecking=no -o ConnectTimeout=10 \
    "${ARCHIVE_NAME}" \
    ${SERVER_USER}@${SERVER_IP}:/tmp/ || {
    echo -e "${RED}❌ Не удалось загрузить файл. Проверьте SSH доступ.${NC}"
    echo -e "${YELLOW}💡 Попробуйте вручную: FastPanel File Manager${NC}"
    exit 1
}

echo -e "${GREEN}✅ Архив загружен${NC}"
echo ""

echo -e "${BLUE}🚀 Распаковка и установка на сервере...${NC}"
ssh -o StrictHostKeyChecking=no -o ConnectTimeout=10 \
    ${SERVER_USER}@${SERVER_IP} << 'ENDSSH' || {
    echo -e "${RED}❌ Ошибка при выполнении команд на сервере${NC}"
    exit 1
}

# Создание директорий
mkdir -p /var/www/electro39.ru/html
mkdir -p /var/www/electro39.ru/logs

# Резервная копия
if [ -d "/var/www/electro39.ru/html" ] && [ "$(ls -A /var/www/electro39.ru/html)" ]; then
    BACKUP_DIR="/var/www/electro39.ru/html_backup_$(date +%Y%m%d_%H%M%S)"
    echo "Создание резервной копии в $BACKUP_DIR..."
    cp -r /var/www/electro39.ru/html "$BACKUP_DIR"
fi

# Очистка целевой директории
rm -rf /var/www/electro39.ru/html/*

# Распаковка
cd /tmp
tar -xzf dist-latest.tar.gz

# Перемещение файлов
mv dist/* /var/www/electro39.ru/html/ 2>/dev/null || true
rm -rf dist
rm -f dist-latest.tar.gz

# Права доступа
chown -R www-data:www-data /var/www/electro39.ru/html
chmod -R 755 /var/www/electro39.ru/html
find /var/www/electro39.ru/html -type f -exec chmod 644 {} \;

echo "✅ Файлы установлены"
ls -lh /var/www/electro39.ru/html/ | head -10

ENDSSH

echo ""
echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  ✅ ДЕПЛОЙ ЗАВЕРШЁН УСПЕШНО!                                  ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""
echo -e "${GREEN}🌐 Сайт доступен:${NC}"
echo "   http://176.98.178.109:7777/electro39.ru"
echo "   http://electro39.ru"
echo ""
