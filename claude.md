# 📚 Руководство для работы в Cursor / VS Code
## Проект: electric-service-automation-main (electro39.ru)

---

## 🔑 Ключевые данные проекта

### Supabase
- **URL:** `https://uidcfmtlgdrtvylrttih.supabase.co`
- **Dashboard:** https://supabase.com/dashboard/project/uidcfmtlgdrtvylrttih
- **Anon Key:** `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVpZGNmbXRsZ2RydHZ5bHJ0dGloIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY0MjQ0MTQsImV4cCI6MjA4MjAwMDQxNH0.brxaSQ7gehj3_PgM-TYP-mpA-x6SvvYpHBBH2eRjQWo`
- **Service Role Key:** (используйте из .env файла)

### Сервер (electro39.ru)
- **SSH:** `root@176.98.178.109`
- **Пароль:** `gL,ipNuyCcP-8D`
- **Пользователь:** `electro39_ru_usr`
- **Путь на сервере:** `/var/www/electro39_ru_usr/data/www/electro39.ru/public_html`
- **FastPanel:** http://176.98.178.109:8888
  - Логин: `fastuser`
  - Пароль: `Ds5DyFFXAwkg1kta`

### MySQL
- **Host:** `localhost`
- **User:** `root`
- **Password:** `ooNgei5Aomiexa3r`

### Telegram Bot
- **API Token:** `8440709303:AAHnPcx_m5fDj7yrAxhZ-lFvlSTQJu7GHEc`
- **Bot Username:** Настройка через @BotFather

---

## 📁 Структура проекта

```
electric-service-automation-main/
├── src/
│   ├── pages/
│   │   ├── Products.tsx          # Страница каталога (с админ-режимом)
│   │   ├── Checkout.tsx          # Оформление заказа (2 слайда)
│   │   └── ...
│   ├── components/
│   │   ├── products/
│   │   │   ├── ServiceContainerCard.tsx
│   │   │   ├── AddSubcategoryModal.tsx
│   │   │   └── types.ts
│   │   ├── checkout/
│   │   │   ├── CheckoutContactForm.tsx
│   │   │   ├── CheckoutDateTimeForm.tsx
│   │   │   ├── CheckoutCommentsForm.tsx
│   │   │   └── CheckoutInfoCards.tsx
│   │   └── auth/
│   │       ├── TelegramPhoneAuthButton.tsx
│   │       └── LoginModal.tsx
│   ├── lib/
│   │   └── catalogApi.ts         # API для работы с Supabase каталогом
│   └── ...
├── backend/
│   └── telegram-auth/
│       └── index.py              # Telegram аутентификация
├── supabase_setup_final.sql      # SQL скрипт для настройки БД
├── quick-deploy.sh               # Скрипт деплоя
└── ...
```

---

## 🛠️ Основные функции

### 1. Telegram аутентификация
- **Компонент:** `src/components/auth/TelegramPhoneAuthButton.tsx`
- **Backend:** `backend/telegram-auth/index.py`
- **Функция:** Авторизация через Telegram WebApp с отправкой номера телефона
- **Кнопка:** "Далее" вместо "Войти"

### 2. Админ-режим каталога
- **Страница:** `/products`
- **Функции:**
  - Редактирование категорий и услуг
  - Создание подкатегорий
  - Сохранение изменений в Supabase (глобально для всех пользователей)
  - Кнопка меняется на "Сохранить изменения" при наличии несохранённых изменений

### 3. Оформление заказа (2 слайда)
- **Slide 1:** Имя, телефон, стоимость работ
- **Slide 2:** Адрес, дата/время, комментарии к задаче
- **Навигация:** Свайп влево = назад

### 4. Supabase интеграция
- **Каталог:** `service_containers`, `service_options`, `service_subcategories`
- **Заказы:** `orders` с RLS политиками
- **RLS:** Разделение доступа по ролям (client, executor, admin, electrician)

---

## 🗄️ База данных Supabase

### Таблицы каталога
1. **`service_containers`** - Контейнеры услуг (например, "Электромонтажные работы")
2. **`service_subcategories`** - Подкатегории внутри контейнеров
3. **`service_options`** - Опции/услуги внутри контейнеров/подкатегорий

### Таблица заказов
- **`orders`** - Заказы клиентов
- **RLS:** Клиенты видят свои заказы, админы видят все

### Настройка БД
1. Откройте Supabase Dashboard → SQL Editor
2. Скопируйте содержимое `supabase_setup_final.sql`
3. Вставьте и выполните
4. Проверьте создание таблиц в Table Editor

**Важно:** Если возникает ошибка с ENUM `enum_orders_status`, скрипт автоматически добавит недостающие значения.

---

## 🚀 Деплой

### Быстрый деплой
```bash
cd /Users/user/Documents/Projects/Github/balt-set.ru/electric-service-automation-main
./quick-deploy.sh
```

### Что делает скрипт:
1. Собирает проект (`npm run build`)
2. Создаёт архив `dist.tar.gz`
3. Загружает на сервер через SCP
4. Распаковывает в `public_html/`

### Ручной деплой
```bash
# Сборка
npm run build

# Загрузка (вручную)
scp -r dist/* electro39_ru_usr@176.98.178.109:/var/www/electro39_ru_usr/data/www/electro39.ru/public_html/
```

---

## 🔧 Переменные окружения

Создайте файл `.env` в корне проекта:
```env
VITE_SUPABASE_URL=https://uidcfmtlgdrtvylrttih.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVpZGNmbXRsZ2RydHZ5bHJ0dGhoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY0MjQ0MTQsImV4cCI6MjA4MjAwMDQxNH0.brxaSQ7gehj3_PgM-TYP-mpA-x6SvvYpHBBH2eRjQWo
VITE_SUPABASE_SERVICE_ROLE_KEY=<получите из Supabase Dashboard>
```

---

## 🐛 Решение проблем

### Ошибка: "column users.role does not exist"
**Решение:** Выполните `supabase_setup_final.sql` - он добавит колонку автоматически.

### Ошибка: "invalid input value for enum enum_orders_status: 'pending'"
**Решение:** Скрипт `supabase_setup_final.sql` автоматически добавит недостающие значения в существующий ENUM.

### Ошибка: "foreign key constraint cannot be implemented" (UUID vs INTEGER)
**Решение:** Скрипт определяет тип `users.id` и создаёт правильные foreign keys.

### Изменения каталога не сохраняются
**Проверьте:**
1. Выполнен ли SQL скрипт в Supabase
2. Правильность `VITE_SUPABASE_URL` и ключей в `.env`
3. Консоль браузера на ошибки (F12)

---

## 📝 Важные правила работы

### 1. Редактирование каталога
- **Изменения сохраняются в Supabase автоматически** при нажатии "Сохранить изменения"
- **Локальные изменения** (свёрнутость категорий) не влияют на других пользователей
- **Глобальные изменения** (добавление/удаление услуг) сохраняются для всех

### 2. Работа с подкатегориями
- Админ может создавать подкатегории в контейнерах
- Подкатегории отображаются как группировка опций в `ServiceContainerCard`
- Сохранение происходит через `catalogAPI.saveContainers()`

### 3. Оформление заказа
- **Slide 1** валидируется перед переходом на Slide 2
- **Дата:** минимум неделя вперёд, синхронизация с графиком мастеров (пока статическая)
- **Время:** 9:00-20:00, слоты по 1 часу

### 4. Telegram аутентификация
- Использует `window.Telegram.WebApp.sendData()`
- Backend валидирует `initData` через Telegram Bot API
- Автоматическая регистрация/логин в Supabase

---

## 🔍 Полезные команды

### Локальная разработка
```bash
npm install          # Установка зависимостей
npm run dev          # Запуск dev сервера
npm run build        # Production сборка
npm run preview      # Просмотр production сборки
```

### Проверка SQL
```bash
# Проверить содержимое SQL скрипта
cat supabase_setup_final.sql

# Проверить синтаксис (если установлен psql)
psql -f supabase_setup_final.sql --dry-run
```

### Проверка деплоя
```bash
# SSH подключение к серверу
ssh root@176.98.178.109
# Пароль: gL,ipNuyCcP-8D

# Проверка файлов на сервере
ls -la /var/www/electro39_ru_usr/data/www/electro39.ru/public_html/
```

---

## 📚 Дополнительные файлы

- **`supabase_setup_final.sql`** - Финальный SQL скрипт (используйте этот!)
- **`supabase_setup_fixed.sql`** - Предыдущая версия (для справки)
- **`quick-deploy.sh`** - Скрипт автоматического деплоя
- **`ИСПРАВЛЕНИЯ_06_01_2025.md`** - История изменений

---

## 🎯 Быстрый старт для нового разработчика

1. **Клонировать репозиторий**
   ```bash
   cd /Users/user/Documents/Projects/Github/balt-set.ru
   ```

2. **Установить зависимости**
   ```bash
   cd electric-service-automation-main
   npm install
   ```

3. **Создать `.env`** (см. раздел "Переменные окружения")

4. **Настроить Supabase**
   - Выполнить `supabase_setup_final.sql` в Supabase SQL Editor
   - Проверить создание таблиц в Table Editor

5. **Запустить локально**
   ```bash
   npm run dev
   ```

6. **Деплой**
   ```bash
   ./quick-deploy.sh
   ```

---

## ⚠️ Важные замечания

1. **Не коммитьте `.env`** в git (он уже в `.gitignore`)
2. **Service Role Key** используйте только на бэкенде, не в клиентском коде
3. **Пароли и ключи** храните в безопасном месте
4. **RLS политики** обеспечивают безопасность доступа к данным
5. **ENUM значения** добавляются автоматически через SQL скрипт

---

## 📞 Контакты и поддержка

- **Проект:** electro39.ru
- **Deployment:** `./quick-deploy.sh`
- **Supabase Dashboard:** https://supabase.com/dashboard/project/uidcfmtlgdrtvylrttih

---

**Последнее обновление:** 06.01.2025
**Версия проекта:** 1.0.0

