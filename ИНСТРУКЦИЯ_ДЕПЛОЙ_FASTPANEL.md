# 🚀 Инструкция по деплою на FastPanel

## Информация о сервере

- **Домен**: electro39.ru
- **IP-адрес**: 176.98.178.109
- **Панель управления**: https://176.98.178.109:8888/vhosts/5
- **Директория сайта**: `/var/www/electro39_ru_usr/data/www/electro39.ru`
- **Пользователь**: `electro39_ru_usr`
- **SSL**: ✅ Установлен

---

## 📋 Быстрый деплой

### Шаг 1: Подготовка

```bash
cd electric-service-automation-main
chmod +x deploy-to-fastpanel.sh
```

### Шаг 2: Запуск деплоя

```bash
./deploy-to-fastpanel.sh
```

Скрипт автоматически:
1. ✅ Соберет фронтенд
2. ✅ Загрузит файлы на сервер
3. ✅ Установит Payload CMS
4. ✅ Настроит PM2
5. ✅ Создаст конфигурацию Nginx

---

## 🔧 Ручная настройка после деплоя

### 1. Настройка Nginx в FastPanel

1. Откройте панель управления: https://176.98.178.109:8888/vhosts/5
2. Найдите раздел **"Nginx конфигурация"** или **"Дополнительные настройки"**
3. Добавьте следующий код:

```nginx
location /api {
    proxy_pass http://localhost:3002;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_cache_bypass $http_upgrade;
    client_max_body_size 50M;
}

location /admin {
    proxy_pass http://localhost:3002;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_cache_bypass $http_upgrade;
}

location / {
    try_files $uri $uri/ /index.html;
}
```

4. Сохраните и перезапустите Nginx

### 2. Настройка переменных окружения

Подключитесь к серверу:

```bash
ssh electro39_ru_usr@176.98.178.109
cd /var/www/electro39_ru_usr/data/www/electro39.ru/payload-cms
nano .env
```

Обновите следующие переменные:

```env
PAYLOAD_SECRET=ваш-уникальный-секретный-ключ-32-символа
DATABASE_URI=mongodb://localhost:27017/payload
PORT=3002
PAYLOAD_PUBLIC_SERVER_URL=https://electro39.ru
```

**⚠️ ВАЖНО**: Сгенерируйте надежный `PAYLOAD_SECRET`:

```bash
openssl rand -base64 32
```

---

## 🔍 Проверка работы

### Проверка PM2

```bash
ssh electro39_ru_usr@176.98.178.109
pm2 status
pm2 logs payload-cms
```

### Проверка сайта

1. Фронтенд: https://electro39.ru
2. Админка: https://electro39.ru/admin
3. API: https://electro39.ru/api

---

## 🐛 Решение проблем

### PM2 не запускается

```bash
ssh electro39_ru_usr@176.98.178.109
cd /var/www/electro39_ru_usr/data/www/electro39.ru/payload-cms

# Проверка логов
pm2 logs payload-cms --lines 50

# Перезапуск
pm2 restart payload-cms
```

### Ошибка 502 Bad Gateway

1. Проверьте, что PM2 запущен: `pm2 status`
2. Проверьте порт: `netstat -tlnp | grep 3002`
3. Проверьте логи Nginx в FastPanel
4. Проверьте настройки прокси в Nginx

### Проблемы с MongoDB

```bash
# Проверка статуса MongoDB
sudo systemctl status mongod

# Запуск MongoDB если остановлен
sudo systemctl start mongod

# Автозапуск MongoDB
sudo systemctl enable mongod
```

---

## 📊 Полезные команды

### Управление PM2

```bash
pm2 status              # Статус всех процессов
pm2 logs payload-cms    # Логи в реальном времени
pm2 restart payload-cms # Перезапуск
pm2 stop payload-cms    # Остановка
pm2 delete payload-cms  # Удаление процесса
```

### Проверка логов

```bash
# Логи PM2
tail -f /var/www/electro39_ru_usr/data/www/electro39.ru/payload-cms/logs/error.log
tail -f /var/www/electro39_ru_usr/data/www/electro39.ru/payload-cms/logs/out.log

# Логи Nginx (через FastPanel)
```

### Обновление проекта

```bash
# Локально
cd electric-service-automation-main
git pull
./deploy-to-fastpanel.sh
```

---

## 🔐 Безопасность

### Рекомендации:

1. ✅ Измените `PAYLOAD_SECRET` на уникальный
2. ✅ Настройте файрвол (порт 3002 должен быть закрыт извне)
3. ✅ Регулярно обновляйте зависимости: `npm update`
4. ✅ Настройте автоматические бэкапы в FastPanel
5. ✅ Используйте сильные пароли для админки

---

## 📞 Поддержка

Если возникли проблемы:

1. Проверьте логи PM2: `pm2 logs payload-cms`
2. Проверьте конфигурацию Nginx в FastPanel
3. Проверьте статус MongoDB: `sudo systemctl status mongod`
4. Проверьте доступность портов: `netstat -tlnp`

---

**Статус**: ✅ Готово к деплою
**Дата обновления**: 26.12.2024
