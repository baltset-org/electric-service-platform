# 🚀 Быстрый старт: Деплой electro39.ru

## ⚡ Что нужно сделать для полной работы сайта

### 1️⃣ Настройка backend функций (poehali.dev)

**Функция yclients:**
- Добавьте переменные: `YCLIENTS_PARTNER_TOKEN`, `YCLIENTS_COMPANY_ID`, `YCLIENTS_API_URL`
- Скопируйте ID функции (UUID)

**Функция send-email:**
- Добавьте переменные: `YANDEX_SMTP_USER`, `YANDEX_SMTP_PASSWORD`

### 2️⃣ Настройка nginx на сервере

Запустите скрипт:
```bash
scp setup_nginx_api.sh root@176.98.178.109:/root/
ssh root@176.98.178.109
chmod +x /root/setup_nginx_api.sh
/root/setup_nginx_api.sh
```

### 3️⃣ Деплой

```bash
cd /Users/user/Documents/Projects/Github/balt-set.ru
bash auto_deploy_now.sh
```

---

## 📚 Подробные инструкции

См. файл: **`FINAL_DEPLOY_INSTRUCTIONS.md`**

---

## ✅ После деплоя

1. Откройте https://electro39.ru
2. Создайте тестовую заявку
3. Проверьте в yClients - должна появиться запись

---

**Готово!** 🎉



