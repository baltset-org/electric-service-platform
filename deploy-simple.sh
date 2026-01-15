#!/bin/bash

# Простой деплой с использованием scp (с запросом пароля)
# Домен: electro39.ru

set -e

echo "🚀 Начинаем деплой на electro39.ru..."

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

SERVER="electro39_ru_usr@176.98.178.109"
SITE_DIR="/var/www/electro39_ru_usr/data/www/electro39.ru"

# Проверяем что dist существует
if [ ! -d "dist" ]; then
    echo -e "${YELLOW}⚠️  Директория dist не найдена. Запускаем сборку...${NC}"
    npm run build
fi

echo -e "${BLUE}📤 Загружаем фронтенд на сервер...${NC}"
echo -e "${YELLOW}💡 Вам нужно будет ввести пароль от сервера${NC}"

# Создаем архив для быстрой загрузки
echo "Создаем архив..."
tar -czf dist.tar.gz -C dist .

# Загружаем архив
echo "Загружаем файлы (введите пароль)..."
scp dist.tar.gz ${SERVER}:${SITE_DIR}/

# Распаковываем на сервере
echo "Распаковываем файлы на сервере..."
ssh ${SERVER} "cd ${SITE_DIR} && \
    mkdir -p public_html && \
    rm -rf public_html/* && \
    tar -xzf dist.tar.gz -C public_html/ && \
    rm dist.tar.gz && \
    chmod -R 755 public_html && \
    echo '✅ Фронтенд установлен в public_html/'"

# Удаляем локальный архив
rm dist.tar.gz

echo ""
echo -e "${GREEN}✅ Фронтенд успешно загружен!${NC}"
echo ""
echo -e "${BLUE}🌐 Проверьте сайт: https://electro39.ru${NC}"
echo ""
echo -e "${YELLOW}📝 Следующие шаги в FastPanel:${NC}"
echo "1. Откройте: https://176.98.178.109:8888/vhosts/5"
echo "2. Найдите поле 'Рабочая поддиректория'"
echo "3. Укажите значение: public_html"
echo "4. Нажмите 'Сохранить'"
echo "5. Перейдите на вкладку 'Редиректы'"
echo "6. Добавьте редирект для SPA: /(.*) -> /index.html"
echo ""
