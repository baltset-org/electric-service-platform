# 📋 ИНСТРУКЦИЯ: КАК ВЫПОЛНИТЬ SQL В SUPABASE

## ❌ ПРОБЛЕМА

Вы получили ошибку: `syntax error at or near "os"`

**Причина:** Вы случайно скопировали Python код из файла `backend/telegram-auth/index.py` (там есть строка `import os`) вместо SQL кода.

---

## ✅ РЕШЕНИЕ

### ШАГ 1: Откройте правильный файл
Откройте файл: **`supabase_setup_clean.sql`**

**НЕ открывайте:**
- ❌ `backend/telegram-auth/index.py` (это Python код!)
- ❌ Любые другие `.py` файлы

### ШАГ 2: Скопируйте SQL код
1. Откройте `supabase_setup_clean.sql` в любом текстовом редакторе
2. Выделите ВСЁ содержимое (Cmd+A или Ctrl+A)
3. Скопируйте (Cmd+C или Ctrl+C)

### ШАГ 3: Вставьте в Supabase
1. Откройте https://supabase.com/dashboard
2. Выберите проект: `uidcfmtlgdrtvylrttih`
3. Перейдите в **SQL Editor** (левое меню)
4. **ОЧИСТИТЕ редактор** - удалите ВСЁ что там есть
5. Вставьте скопированный SQL код (Cmd+V или Ctrl+V)

### ШАГ 4: Проверьте перед выполнением
Убедитесь что в редакторе:
- ✅ Есть команды типа `CREATE TABLE`, `DROP TABLE`, `CREATE POLICY`
- ✅ НЕТ строк типа `import os` или `import json`
- ✅ НЕТ строк типа `from fastapi import`
- ✅ НЕТ Python кода

### ШАГ 5: Выполните
Нажмите кнопку **"Run"** или **"Execute"**

---

## 🔍 КАК ПОНЯТЬ ЧТО ВЫ КОПИРУЕТЕ ПРАВИЛЬНОЕ?

**Правильный SQL файл начинается так:**
```sql
DROP TABLE IF EXISTS public.service_options CASCADE;
DROP TABLE IF EXISTS public.service_containers CASCADE;
```

**Неправильный Python файл начинается так:**
```python
import os
import json
from fastapi import FastAPI
```

**Если видите `import` - это НЕ SQL!**

---

## ✅ ПРОВЕРКА ПОСЛЕ ВЫПОЛНЕНИЯ

После выполнения SQL скрипта:

1. Перейдите в **Table Editor** в Supabase
2. Должны появиться таблицы:
   - ✅ `service_containers`
   - ✅ `service_options`
   - ✅ `service_subcategories`
   - ✅ `orders`

3. Откройте https://electro39.ru/products
4. Страница должна загружаться без ошибок

---

## 🆘 ЕСЛИ ОШИБКА ПОВТОРИТСЯ

1. Убедитесь что используете файл `supabase_setup_clean.sql`
2. Проверьте что в редакторе нет Python кода
3. Попробуйте выполнить SQL по частям (но лучше целиком)

---

## 📝 ЗАМЕТКА

Файл `supabase_setup_clean.sql` содержит ТОЛЬКО SQL код, без комментариев и лишнего текста. Это правильный файл для копирования.

