# ⚡ Быстрый старт: SEO страницы с синхронизацией

## 🎯 Что было сделано

✅ Создана система автоматической синхронизации SEO страниц между Payload CMS и Supabase
✅ Админ может создавать SEO страницы из админки Payload CMS
✅ Все изменения автоматически синхронизируются в Supabase
✅ Фронтенд читает данные из обоих источников синхронно

---

## 🚀 Запуск за 3 шага

### 1. Установите зависимости

```bash
cd payload-cms-working
npm install
```

### 2. Создайте таблицы в Supabase

Откройте [Supabase SQL Editor](https://supabase.com/dashboard/project/uidcfmtlgdrtvylrttih/sql) и выполните SQL из файла:
```
payload-cms-working/create_supabase_seo_tables.sql
```

### 3. Запустите Payload CMS

```bash
cd payload-cms-working
npm run dev
```

Откройте админку: **http://localhost:9000/admin**

---

## 📝 Создание SEO страницы

1. Войдите в админку Payload CMS
2. Перейдите в **SEO Pages**
3. Нажмите **Create New**
4. Заполните:
   - Title: `Услуги электрика в Москве`
   - Slug: `uslugi-elektrika-moskva`
   - Meta Title: `Услуги электрика в Москве - вызов мастера 24/7`
   - Meta Description: `Профессиональные услуги электрика в Москве...`
   - Content: Введите текст страницы
   - Status: `Published`
5. Нажмите **Save**

**✅ Страница автоматически появится в Supabase!**

---

## 🌐 Просмотр на сайте

После публикации страница доступна по адресу:
```
/seo/uslugi-elektrika-moskva
```

---

## 📁 Структура файлов

```
payload-cms-working/
├── src/
│   ├── payload.config.ts          # Конфигурация с хуками синхронизации
│   └── utils/
│       └── supabaseSync.ts        # Утилита синхронизации
├── create_supabase_seo_tables.sql # SQL для создания таблиц
└── package.json                   # Зависимости (добавлен @supabase/supabase-js)

src/
├── lib/
│   ├── seoApi.ts                  # Универсальный API для фронтенда
│   ├── supabase.ts                 # Обновлен для работы с payload_id
│   └── payloadApi.ts              # API Payload CMS
└── pages/
    └── SeoPageView.tsx            # Обновлен для работы с универсальным API
```

---

## 🔄 Как работает синхронизация

1. **Админ создает страницу в Payload** → Хук `afterChange` → Синхронизация в Supabase
2. **Админ редактирует страницу** → Хук `afterChange` → Обновление в Supabase
3. **Админ удаляет страницу** → Хук `afterDelete` → Удаление из Supabase
4. **Фронтенд читает** → Приоритет Supabase → Fallback на Payload

---

## ✅ Готово!

Теперь админ может создавать SEO страницы из админки Payload CMS, и они автоматически синхронизируются с Supabase и отображаются на сайте!

**Всё работает автономно и синхронизировано!** 🎉


