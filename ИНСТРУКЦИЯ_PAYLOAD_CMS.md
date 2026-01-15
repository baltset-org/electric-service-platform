# 📋 Инструкция по работе с Payload CMS вместо localStorage

## 🎯 Введение

В настоящее время сайт использует **трёхуровневую систему загрузки данных**:
1. **localStorage** (приоритет 1) - данные из локального хранилища браузера
2. **Payload CMS** (приоритет 2) - данные из админки
3. **Статические данные** (приоритет 3) - встроенные в код

Эта инструкция покажет, как **переключиться на использование только Payload CMS** для управления услугами и продуктами.

---

## 🔧 Шаг 1: Запуск Payload CMS

### 1.1 Установка зависимостей

```bash
cd electric-service-automation-main
npm install
```

### 1.2 Настройка переменных окружения

Создайте файл `.env` в корне проекта:

```env
# Payload CMS
PAYLOAD_SECRET=your-secret-key-here
DATABASE_URI=mongodb://localhost:27017/electric-service

# Или используйте PostgreSQL
# DATABASE_URI=postgresql://user:password@localhost:5432/electric_service

# Порт для Payload админки
PAYLOAD_PORT=3001
```

### 1.3 Запуск Payload CMS

```bash
npm run payload
```

Админка будет доступна по адресу: **http://localhost:3001/admin**

---

## 📝 Шаг 2: Создание первого администратора

1. Откройте **http://localhost:3001/admin**
2. Заполните форму регистрации:
   - Email: ваш email
   - Пароль: создайте надёжный пароль
3. Нажмите "Create First User"

---

## 🛠️ Шаг 3: Заполнение данных в Payload CMS

### 3.1 Добавление услуг (Services)

1. В админке перейдите в раздел **Services**
2. Нажмите **Create New**
3. Заполните поля:
   - **Name**: Название услуги (например, "Замена розетки")
   - **Description**: Описание услуги
   - **Price**: Цена в рублях
   - **Category**: Категория услуги
   - **Is Active**: Поставьте галочку, чтобы услуга отображалась на сайте
4. Нажмите **Save**

### 3.2 Добавление категорий

1. Перейдите в раздел **Categories**
2. Создайте категории:
   - Розетки и выключатели
   - Освещение
   - Электропроводка
   - Силовое оборудование
   - И т.д.

### 3.3 Добавление опций для услуг

1. Перейдите в раздел **Service Options**
2. Создайте опции для каждой услуги:
   - Выберите услугу
   - Укажите название опции
   - Укажите дополнительную стоимость
   - Сохраните

---

## 🔄 Шаг 4: Отключение localStorage и переключение на Payload CMS

### 4.1 Изменение файла CartContext.tsx

Откройте файл: `src/contexts/CartContext.tsx`

**Найдите блок инициализации данных** (примерно строка 20-60):

```typescript
// ТЕКУЩИЙ КОД (использует localStorage приоритетно):
useEffect(() => {
  const loadProducts = async () => {
    try {
      // 1. Пробуем загрузить из localStorage
      const localData = localStorage.getItem('products');
      if (localData) {
        const parsedData = JSON.parse(localData);
        setProducts(parsedData);
        return; // ВЫХОД, если нашли в localStorage
      }

      // 2. Если нет в localStorage, загружаем из Payload
      const response = await fetch('http://localhost:3001/api/services');
      const payloadData = await response.json();
      if (payloadData && payloadData.docs) {
        setProducts(payloadData.docs);
        return;
      }

      // 3. Используем статические данные
      setProducts(staticProducts);
    } catch (error) {
      console.error('Ошибка загрузки:', error);
      setProducts(staticProducts);
    }
  };

  loadProducts();
}, []);
```

**ЗАМЕНИТЕ НА** (использует только Payload CMS):

```typescript
useEffect(() => {
  const loadProducts = async () => {
    try {
      // Загружаем ТОЛЬКО из Payload CMS
      const response = await fetch('http://localhost:3001/api/services');
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const payloadData = await response.json();
      
      if (payloadData && payloadData.docs && payloadData.docs.length > 0) {
        setProducts(payloadData.docs);
        console.log('✅ Данные загружены из Payload CMS:', payloadData.docs.length, 'услуг');
      } else {
        // Только если Payload вернул пустой массив, используем статику
        console.warn('⚠️ Payload CMS вернул пустые данные, используем статические');
        setProducts(staticProducts);
      }
    } catch (error) {
      console.error('❌ Ошибка загрузки из Payload CMS:', error);
      console.log('⚠️ Используем статические данные как fallback');
      setProducts(staticProducts);
    }
  };

  loadProducts();
}, []);
```

### 4.2 Удаление сохранения в localStorage

**Найдите все места, где происходит сохранение в localStorage:**

```typescript
// УДАЛИТЕ ИЛИ ЗАКОММЕНТИРУЙТЕ:
localStorage.setItem('products', JSON.stringify(products));
localStorage.setItem('cart', JSON.stringify(cart));
```

---

## 🌐 Шаг 5: Настройка для продакшена

### 5.1 Изменение URL API

В файле `src/contexts/CartContext.tsx` замените:

```typescript
// Для разработки:
const API_URL = 'http://localhost:3001/api';

// Для продакшена:
const API_URL = process.env.VITE_PAYLOAD_API_URL || 'https://yourdomain.com/api';
```

### 5.2 Настройка переменных окружения

Создайте файл `.env.production`:

```env
VITE_PAYLOAD_API_URL=https://yourdomain.com/api
```

---

## 🔒 Шаг 6: Безопасность

### 6.1 Защита админки

В файле `payload.config.ts` добавьте:

```typescript
export default buildConfig({
  admin: {
    user: 'users',
    // Ограничение доступа только по IP
    meta: {
      titleSuffix: '- Electric Service Admin',
    },
  },
  // CORS для продакшена
  cors: [
    'https://yourdomain.com',
    'https://www.yourdomain.com',
  ],
  // CSRF защита
  csrf: [
    'https://yourdomain.com',
    'https://www.yourdomain.com',
  ],
})
```

### 6.2 Настройка ролей и прав доступа

```typescript
// В payload.config.ts
collections: [
  {
    slug: 'services',
    access: {
      read: () => true, // Публичный доступ на чтение
      create: ({ req: { user } }) => !!user, // Только авторизованные могут создавать
      update: ({ req: { user } }) => !!user,
      delete: ({ req: { user } }) => !!user,
    },
  },
]
```

---

## 📊 Шаг 7: Миграция существующих данных

### 7.1 Экспорт данных из localStorage

Откройте консоль браузера (F12) и выполните:

```javascript
// Получить все услуги из localStorage
const products = JSON.parse(localStorage.getItem('products') || '[]');

// Скопировать в буфер обмена
copy(JSON.stringify(products, null, 2));
```

### 7.2 Импорт в Payload CMS

Создайте скрипт `migrate-data.js`:

```javascript
const payload = require('payload');

async function migrateData() {
  await payload.init({
    secret: process.env.PAYLOAD_SECRET,
    mongoURL: process.env.DATABASE_URI,
    local: true,
  });

  // Данные из localStorage (вставьте скопированные данные)
  const localStorageData = [
    // Вставьте сюда данные
  ];

  for (const item of localStorageData) {
    await payload.create({
      collection: 'services',
      data: {
        name: item.name,
        description: item.description,
        price: item.price,
        category: item.category,
        isActive: true,
      },
    });
  }

  console.log('✅ Миграция завершена!');
  process.exit(0);
}

migrateData();
```

Запустите:

```bash
node migrate-data.js
```

---

## 🧪 Шаг 8: Тестирование

### 8.1 Проверка загрузки данных

1. Очистите localStorage:
   ```javascript
   localStorage.clear();
   ```

2. Перезагрузите страницу

3. Откройте консоль браузера и проверьте:
   ```javascript
   // Должно показать данные из Payload CMS
   console.log('Услуги загружены:', window.__PRODUCTS__);
   ```

### 8.2 Проверка админки

1. Войдите в админку: `http://localhost:3001/admin`
2. Измените какую-либо услугу
3. Перезагрузите сайт
4. Убедитесь, что изменения отобразились

---

## 📋 Чеклист перехода на Payload CMS

- [ ] Установлены все зависимости
- [ ] Настроены переменные окружения
- [ ] Запущена админка Payload CMS
- [ ] Создан первый администратор
- [ ] Добавлены все услуги в Payload
- [ ] Добавлены категории
- [ ] Изменён код для загрузки из Payload вместо localStorage
- [ ] Удалено сохранение в localStorage
- [ ] Проведена миграция существующих данных
- [ ] Настроена безопасность
- [ ] Протестирована загрузка данных
- [ ] Настроены переменные для продакшена

---

## 🆘 Часто задаваемые вопросы

### ❓ Данные не загружаются из Payload

**Решение:**
1. Проверьте, запущен ли Payload CMS: `http://localhost:3001/admin`
2. Проверьте консоль браузера на ошибки CORS
3. Убедитесь, что в Payload есть активные услуги

### ❓ Ошибка CORS при загрузке данных

**Решение:**
Добавьте в `payload.config.ts`:
```typescript
cors: ['http://localhost:5173', 'http://localhost:3000'],
```

### ❓ Как обновить данные на сайте после изменений в админке?

Автоматически при перезагрузке страницы. Для мгновенного обновления без перезагрузки реализуйте polling или WebSocket.

---

## 📞 Поддержка

Если возникли вопросы:
1. Проверьте логи Payload CMS
2. Откройте консоль браузера
3. Проверьте Network вкладку в DevTools

---

**Дата создания:** 24 декабря 2024  
**Версия:** 1.0  
**Автор:** Qoder AI Assistant
