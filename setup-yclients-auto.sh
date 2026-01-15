#!/bin/bash

# ============================================================================
# АВТОМАТИЧЕСКАЯ НАСТРОЙКА ИНТЕГРАЦИИ YCLIENTS
# ============================================================================
# Этот скрипт автоматически настраивает интеграцию с yClients
# Вам нужно будет только создать приложение в yClients и добавить токены

set -e

echo "════════════════════════════════════════════════════════════════"
echo "  🔧 АВТОМАТИЧЕСКАЯ НАСТРОЙКА ИНТЕГРАЦИИ YCLIENTS"
echo "════════════════════════════════════════════════════════════════"
echo ""

# Цвета для вывода
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Проверка переменных окружения
check_env_vars() {
    echo "📋 Проверка переменных окружения..."
    
    if [ -f .env ]; then
        source .env
        echo "✅ Файл .env найден"
    else
        echo -e "${YELLOW}⚠️  Файл .env не найден, создаю шаблон...${NC}"
        cat > .env.example << 'EOF'
# YClients API
YCLIENTS_PARTNER_TOKEN=your_partner_token_here
YCLIENTS_USER_TOKEN=your_user_token_here
YCLIENTS_COMPANY_ID=your_company_id_here
YCLIENTS_API_URL=https://api.yclients.com/api/v1

# Database
DATABASE_URL=postgresql://user:password@host:port/database
EOF
        echo -e "${YELLOW}📝 Создан файл .env.example - скопируйте его в .env и заполните${NC}"
    fi
    
    if [ -z "$YCLIENTS_PARTNER_TOKEN" ] || [ "$YCLIENTS_PARTNER_TOKEN" = "your_partner_token_here" ]; then
        echo -e "${RED}❌ YCLIENTS_PARTNER_TOKEN не установлен в .env${NC}"
        echo ""
        echo "📝 ВАМ НУЖНО СДЕЛАТЬ ВРУЧНУЮ:"
        echo "1. Создайте приложение в yClients: https://developers.yclients.com/"
        echo "2. Получите Partner Token"
        echo "3. Добавьте в .env: YCLIENTS_PARTNER_TOKEN=ваш_токен"
        exit 1
    fi
    
    if [ -z "$YCLIENTS_COMPANY_ID" ] || [ "$YCLIENTS_COMPANY_ID" = "your_company_id_here" ]; then
        echo -e "${RED}❌ YCLIENTS_COMPANY_ID не установлен в .env${NC}"
        echo ""
        echo "📝 ВАМ НУЖНО СДЕЛАТЬ ВРУЧНУЮ:"
        echo "1. Найдите ID филиала в yClients"
        echo "2. Добавьте в .env: YCLIENTS_COMPANY_ID=ваш_id"
        exit 1
    fi
    
    echo -e "${GREEN}✅ Переменные окружения настроены${NC}"
}

# Установка зависимостей backend
install_backend_deps() {
    echo ""
    echo "📦 Установка зависимостей backend..."
    
    if [ -f "backend/yclients/requirements.txt" ]; then
        pip install -r backend/yclients/requirements.txt
        echo -e "${GREEN}✅ Зависимости установлены${NC}"
    else
        echo -e "${YELLOW}⚠️  requirements.txt не найден, создаю...${NC}"
        cat > backend/yclients/requirements.txt << 'EOF'
requests>=2.31.0
psycopg2-binary>=2.9.0
pydantic>=2.0.0
python-dateutil>=2.8.0
EOF
        pip install -r backend/yclients/requirements.txt
        echo -e "${GREEN}✅ Зависимости установлены${NC}"
    fi
}

# Применение миграции БД
apply_migration() {
    echo ""
    echo "🗄️  Применение миграции БД..."
    
    if [ -f "db_migrations/V0005__yclients_integration.sql" ]; then
        echo "✅ Миграция найдена: V0005__yclients_integration.sql"
        echo ""
        echo -e "${YELLOW}📝 ВАМ НУЖНО ПРИМЕНИТЬ МИГРАЦИЮ ВРУЧНУЮ:${NC}"
        echo ""
        echo "Вариант 1: Через Supabase SQL Editor"
        echo "  1. Откройте Supabase Dashboard"
        echo "  2. Перейдите в SQL Editor"
        echo "  3. Скопируйте содержимое db_migrations/V0005__yclients_integration.sql"
        echo "  4. Вставьте и выполните"
        echo ""
        echo "Вариант 2: Через psql"
        echo "  psql \$DATABASE_URL < db_migrations/V0005__yclients_integration.sql"
        echo ""
        
        # Пытаемся автоматически применить миграцию если DATABASE_URL установлен
        if [ ! -z "$DATABASE_URL" ] && command -v psql &> /dev/null; then
            read -p "Применить миграцию автоматически? (y/n) " -n 1 -r
            echo
            if [[ $REPLY =~ ^[Yy]$ ]]; then
                echo "Применяю миграцию..."
                psql "$DATABASE_URL" < db_migrations/V0005__yclients_integration.sql
                echo -e "${GREEN}✅ Миграция применена${NC}"
            fi
        fi
    else
        echo -e "${RED}❌ Миграция не найдена${NC}"
        exit 1
    fi
}

# Проверка структуры файлов
check_structure() {
    echo ""
    echo "📁 Проверка структуры файлов..."
    
    required_files=(
        "backend/yclients/index.py"
        "backend/yclients/yclients_api.py"
        "backend/yclients/yclients_mapping.py"
        "backend/yclients/yclients_sync.py"
        "src/lib/yclientsApi.ts"
    )
    
    missing_files=()
    for file in "${required_files[@]}"; do
        if [ ! -f "$file" ]; then
            missing_files+=("$file")
        fi
    done
    
    if [ ${#missing_files[@]} -eq 0 ]; then
        echo -e "${GREEN}✅ Все файлы на месте${NC}"
    else
        echo -e "${RED}❌ Отсутствуют файлы:${NC}"
        for file in "${missing_files[@]}"; do
            echo "  - $file"
        done
        exit 1
    fi
}

# Тест подключения к API
test_api_connection() {
    echo ""
    echo "🔌 Тест подключения к yClients API..."
    
    if [ -z "$YCLIENTS_PARTNER_TOKEN" ] || [ -z "$YCLIENTS_COMPANY_ID" ]; then
        echo -e "${YELLOW}⚠️  Пропускаю тест - токены не установлены${NC}"
        return
    fi
    
    python3 << EOF
import os
import requests
import sys

partner_token = os.environ.get('YCLIENTS_PARTNER_TOKEN')
company_id = os.environ.get('YCLIENTS_COMPANY_ID')
api_url = os.environ.get('YCLIENTS_API_URL', 'https://api.yclients.com/api/v1')

if not partner_token or not company_id:
    print("❌ Токены не установлены")
    sys.exit(1)

headers = {
    'Authorization': f'Bearer {partner_token}',
    'Accept': 'application/vnd.yclients.v2+json'
}

try:
    # Тест получения списка услуг
    url = f"{api_url}/company/{company_id}/services"
    response = requests.get(url, headers=headers, timeout=10)
    
    if response.status_code == 200:
        services = response.json().get('data', [])
        print(f"✅ Подключение успешно! Найдено услуг: {len(services)}")
    else:
        print(f"❌ Ошибка подключения: {response.status_code}")
        print(f"Ответ: {response.text}")
        sys.exit(1)
except Exception as e:
    print(f"❌ Ошибка: {str(e)}")
    sys.exit(1)
EOF
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ API подключение работает${NC}"
    else
        echo -e "${RED}❌ Ошибка подключения к API${NC}"
        echo "Проверьте токены в .env файле"
    fi
}

# Создание инструкции
create_instructions() {
    echo ""
    echo "📝 Создание инструкции..."
    
    cat > YCLIENTS_SETUP_DONE.md << 'EOF'
# ✅ Интеграция yClients настроена!

## 🎯 Что дальше?

### 1. Создайте приложение в yClients (ОБЯЗАТЕЛЬНО!)

**ВАЖНО:** Это единственное, что нужно сделать вручную!

1. Перейдите: https://developers.yclients.com/
2. Зарегистрируйтесь или войдите
3. Нажмите "Создать приложение"
4. **ОБЯЗАТЕЛЬНО выберите тип: "Непубличное"** ⚠️
5. В настройках приложения:
   - Webhook URL: `https://ваш-домен.ru/api/yclients/webhook`
   - Скопируйте **Partner Token**
   - Найдите **Company ID** (ID филиала)

### 2. Добавьте токены в .env

Откройте `.env` и добавьте:

```env
YCLIENTS_PARTNER_TOKEN=ваш_партнер_токен_из_маркетплейса
YCLIENTS_COMPANY_ID=ваш_id_филиала
YCLIENTS_API_URL=https://api.yclients.com/api/v1
DATABASE_URL=ваша_строка_подключения_к_бд
```

### 3. Примените миграцию БД

Выполните SQL миграцию в Supabase:

```sql
-- Скопируйте содержимое файла:
-- db_migrations/V0005__yclients_integration.sql
-- В Supabase SQL Editor и выполните
```

### 4. Подключите приложение к филиалу

1. В маркетплейсе yClients скопируйте ссылку на ваше приложение
2. Перейдите по ссылке
3. Нажмите "Подключить" для нужного филиала

### 5. Готово! ✅

Теперь при создании заказа на сайте он автоматически синхронизируется с yClients!

## 🧪 Проверка работы

Создайте тестовую заявку на сайте и проверьте в yClients - должна появиться запись.

## 📚 Документация

- [YCLIENTS_INTEGRATION_README.md](./YCLIENTS_INTEGRATION_README.md) - полная документация
- [YCLIENTS_QUICK_START.md](./YCLIENTS_QUICK_START.md) - быстрый старт
- [YCLIENTS_INTEGRATION_CHECKLIST.md](./YCLIENTS_INTEGRATION_CHECKLIST.md) - чеклист
EOF

    echo -e "${GREEN}✅ Инструкция создана: YCLIENTS_SETUP_DONE.md${NC}"
}

# Главная функция
main() {
    check_structure
    check_env_vars
    install_backend_deps
    apply_migration
    test_api_connection
    create_instructions
    
    echo ""
    echo "════════════════════════════════════════════════════════════════"
    echo -e "${GREEN}  ✅ АВТОМАТИЧЕСКАЯ НАСТРОЙКА ЗАВЕРШЕНА!${NC}"
    echo "════════════════════════════════════════════════════════════════"
    echo ""
    echo "📝 СЛЕДУЮЩИЕ ШАГИ:"
    echo ""
    echo "1. Создайте приложение в yClients (см. YCLIENTS_SETUP_DONE.md)"
    echo "2. Добавьте токены в .env файл"
    echo "3. Примените миграцию БД в Supabase"
    echo "4. Подключите приложение к филиалу"
    echo ""
    echo "📚 Документация:"
    echo "   - YCLIENTS_SETUP_DONE.md - что делать дальше"
    echo "   - YCLIENTS_INTEGRATION_README.md - полная документация"
    echo ""
}

# Запуск
main





