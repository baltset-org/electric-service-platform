#!/bin/bash

# ═══════════════════════════════════════════════════════════════
# ДЕПЛОЙ НА ELECTRO39.RU (FASTPANEL)
# ═══════════════════════════════════════════════════════════════
# Сервер: 176.98.178.109
# Домен: electro39.ru
# Панель: FastPanel
# Путь: /var/www/electro39_ru_usr/data/www/electro39.ru/public_html
# ═══════════════════════════════════════════════════════════════

set -e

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

# ВАЖНО! Путь для FastPanel отличается от обычного Nginx
REMOTE_BASE="/var/www/electro39_ru_usr/data/www/electro39.ru"
REMOTE_DIR="${REMOTE_BASE}/public_html"

echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  ДЕПЛОЙ НА ELECTRO39.RU (FASTPANEL)                           ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""
echo -e "${BLUE}📋 Информация о деплое:${NC}"
echo "   Сервер: ${SERVER_IP}"
echo "   Домен: ${DOMAIN}"
echo "   Путь: ${REMOTE_DIR}"
echo ""

# Шаг 1: Сборка проекта
echo -e "${BLUE}📦 Шаг 1/4: Сборка проекта${NC}"
echo "─────────────────────────────────────────────────────────────────"

cd "${LOCAL_DIR}"

# Проверка наличия node_modules
if [ ! -d "node_modules" ]; then
    echo "Установка зависимостей..."
    npm install
fi

# Очистка старой сборки
echo "Очистка старой сборки..."
rm -rf dist

# Production сборка
echo "Сборка production версии..."
npm run build

# Проверка сборки
if [ ! -d "dist" ]; then
    echo -e "${RED}❌ Ошибка: папка dist не создана!${NC}"
    exit 1
fi

# Проверка index.html
if [ ! -f "dist/index.html" ]; then
    echo -e "${RED}❌ Ошибка: файл dist/index.html не найден!${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Проект успешно собран${NC}"
echo ""

# Шаг 2: Создание архива
echo -e "${BLUE}📦 Шаг 2/4: Создание архива${NC}"
echo "─────────────────────────────────────────────────────────────────"

ARCHIVE_NAME="electro39-$(date +%Y%m%d-%H%M%S).tar.gz"

cd dist
tar -czf "../${ARCHIVE_NAME}" .
cd ..

echo -e "${GREEN}✅ Архив создан: ${ARCHIVE_NAME}${NC}"
echo "   Размер: $(du -h ${ARCHIVE_NAME} | cut -f1)"
echo ""

# Шаг 3: Загрузка на сервер
echo -e "${BLUE}📤 Шаг 3/4: Загрузка на сервер${NC}"
echo "─────────────────────────────────────────────────────────────────"

# Добавление хоста в known_hosts
echo "Подготовка SSH соединения..."
ssh-keyscan -H ${SERVER_IP} >> ~/.ssh/known_hosts 2>/dev/null || true

# Загрузка архива
echo "Загрузка архива на сервер..."
scp -o StrictHostKeyChecking=no -o ConnectTimeout=30 \
    "${ARCHIVE_NAME}" \
    ${SERVER_USER}@${SERVER_IP}:/tmp/ || {
    echo -e "${RED}❌ Не удалось загрузить архив!${NC}"
    echo -e "${YELLOW}💡 Проверьте SSH доступ к серверу${NC}"
    exit 1
}

echo -e "${GREEN}✅ Архив загружен на сервер${NC}"
echo ""

# Шаг 4: Установка на сервере
echo -e "${BLUE}🚀 Шаг 4/4: Установка на сервере${NC}"
echo "─────────────────────────────────────────────────────────────────"

ssh -o StrictHostKeyChecking=no -o ConnectTimeout=30 \
    ${SERVER_USER}@${SERVER_IP} << ENDSSH || {
    echo -e "${RED}❌ Ошибка при выполнении команд на сервере${NC}"
    exit 1
}

set -e

echo "🔧 Подготовка директорий..."

# Создание базовой директории если её нет
mkdir -p ${REMOTE_BASE}
mkdir -p ${REMOTE_DIR}

# Создание резервной копии
TIMESTAMP=\$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="${REMOTE_BASE}/backup_\${TIMESTAMP}"

if [ -d "${REMOTE_DIR}" ] && [ "\$(ls -A ${REMOTE_DIR})" ]; then
    echo "📦 Создание резервной копии..."
    mkdir -p "\${BACKUP_DIR}"
    cp -r ${REMOTE_DIR}/* "\${BACKUP_DIR}/" 2>/dev/null || true
    echo "✅ Резервная копия: \${BACKUP_DIR}"
fi

# Очистка целевой директории
echo "🧹 Очистка целевой директории..."
rm -rf ${REMOTE_DIR}/*

# Распаковка архива
echo "📦 Распаковка архива..."
cd /tmp
tar -xzf ${ARCHIVE_NAME}

# Проверка распаковки
if [ ! -f "index.html" ]; then
    echo "❌ Ошибка: index.html не найден после распаковки!"
    exit 1
fi

# Перемещение файлов
echo "📂 Перемещение файлов..."
mv * ${REMOTE_DIR}/ 2>/dev/null || true
mv .* ${REMOTE_DIR}/ 2>/dev/null || true

# Удаление архива
rm -f /tmp/${ARCHIVE_NAME}

# Установка прав доступа
echo "🔐 Установка прав доступа..."
chown -R www-data:www-data ${REMOTE_DIR}
chmod -R 755 ${REMOTE_DIR}
find ${REMOTE_DIR} -type f -exec chmod 644 {} \;

# Проверка установки
echo ""
echo "📋 Проверка установленных файлов:"
ls -lh ${REMOTE_DIR}/ | head -15

# Проверка index.html
if [ -f "${REMOTE_DIR}/index.html" ]; then
    echo ""
    echo "✅ index.html найден"
    echo "   Размер: \$(du -h ${REMOTE_DIR}/index.html | cut -f1)"
    echo "   Первые строки:"
    head -5 ${REMOTE_DIR}/index.html
else
    echo "❌ ОШИБКА: index.html НЕ НАЙДЕН!"
    exit 1
fi

echo ""
echo "✅ Файлы успешно установлены"

ENDSSH

# Удаление локального архива
rm -f "${ARCHIVE_NAME}"

echo ""
echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║  ✅ ДЕПЛОЙ ЗАВЕРШЁН УСПЕШНО!                                  ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""
echo -e "${GREEN}🌐 Сайт доступен по адресу:${NC}"
echo "   http://electro39.ru"
echo "   http://www.electro39.ru"
echo ""
echo -e "${BLUE}📋 Информация:${NC}"
echo "   IP: ${SERVER_IP}"
echo "   Путь: ${REMOTE_DIR}"
echo "   Панель: FastPanel (http://${SERVER_IP}:8888)"
echo ""
echo -e "${YELLOW}🔍 Проверка:${NC}"
echo "   curl http://electro39.ru"
echo ""
