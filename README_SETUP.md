# 🚀 Полная настройка системы

## ✅ Что готово

1. ✅ **SEO Страницы** - автоматическая синхронизация Payload ↔ Supabase
2. ✅ **Блог с категориями** - админ может создавать категории из админки
3. ✅ **Автоматическая синхронизация** - всё работает автономно

---

## 📋 Инструкция по настройке

### 1. Установите зависимости

```bash
cd payload-cms-working
npm install
```

### 2. Создайте таблицы в Supabase

Выполните **оба** SQL скрипта в [Supabase SQL Editor](https://supabase.com/dashboard/project/uidcfmtlgdrtvylrttih/sql):

1. `create_supabase_seo_tables.sql` - для SEO страниц
2. `create_supabase_blog_tables.sql` - для блога

### 3. Проверьте настройку

```bash
cd payload-cms-working
npm run test:sync
```

Должно показать ✅ для всех таблиц.

### 4. Запустите Payload CMS

```bash
npm run dev
```

Откройте: **http://localhost:9000/admin**

---

## 🎯 Использование

### Создание категории блога

1. Админка → **Blog Categories** → **Create New**
2. Заполните: Name, Slug, Description, Color
3. **Save** → Автоматически синхронизируется в Supabase ✅

### Создание поста блога

1. Админка → **Blog Posts** → **Create New**
2. Заполните: Title, Slug, Category, Content
3. **Save** → Автоматически синхронизируется в Supabase ✅

### Создание SEO страницы

1. Админка → **SEO Pages** → **Create New**
2. Заполните форму
3. **Save** → Автоматически синхронизируется в Supabase ✅

---

## ✅ Всё готово!

Админ может создавать категории блога, посты и SEO страницы из админки, и всё автоматически синхронизируется с Supabase!

**Подробнее:** `SETUP_COMPLETE.md`


