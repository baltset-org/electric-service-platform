#!/bin/bash

# Цвета для вывода
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}📦 Загружаем архив на сервер...${NC}"

# Используем expect для автоматического ввода пароля
expect << 'EXPECT_SCRIPT'
set timeout 60
spawn scp -o StrictHostKeyChecking=no dist.tar.gz electro39_ru_usr@176.98.178.109:/var/www/electro39_ru_usr/data/www/electro39.ru/
expect "password:"
send "gL,ipNuyCcP-8D\r"
expect eof
EXPECT_SCRIPT

echo -e "${GREEN}✅ Архив загружен${NC}"

echo -e "${BLUE}📂 Распаковываем на сервере...${NC}"

# Распаковка на сервере
expect << 'EXPECT_SCRIPT'
set timeout 60
spawn ssh -o StrictHostKeyChecking=no electro39_ru_usr@176.98.178.109 "cd /var/www/electro39_ru_usr/data/www/electro39.ru && tar -xzf dist.tar.gz && rm dist.tar.gz"
expect "password:"
send "gL,ipNuyCcP-8D\r"
expect eof
EXPECT_SCRIPT

echo -e "${GREEN}✅ Деплой завершен успешно!${NC}"
