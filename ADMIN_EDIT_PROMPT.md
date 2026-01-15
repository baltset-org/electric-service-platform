# Промпт для реализации админ-редактирования каталога услуг

## Задача

Реализовать систему быстрого редактирования услуг администратором на странице `/products` с глобальным обновлением данных для всех пользователей.

## Текущее состояние

На странице `/products` есть:
1. Кнопка "Редактировать каталог" (`src/pages/Products.tsx`, строка ~1844) - открывает режим админ-редактирования
2. Кнопки редактирования отдельных услуг в `ServiceContainerCard.tsx` (строка ~158) - кнопка с иконкой редактирования

## Что нужно сделать

### 1. Модальное окно для редактирования услуги

**Файл:** `src/components/products/EditServiceModal.tsx` (создать новый)

**Функционал:**
- Открывается при клике на кнопку редактирования услуги
- Показывает форму с полями:
  - Название услуги (input)
  - Описание (textarea)
  - Базовая цена (number input)
  - Дополнительные опции (если есть) - динамический список
  - Категория/контейнер (select)
- Кнопки: "Сохранить", "Отмена", "Удалить услугу"

### 2. Интеграция с кнопками редактирования

**Файл:** `src/pages/Products.tsx`

**Изменения:**
- При клике на кнопку "Редактировать каталог" (`isAdminEditMode = true`) показывать все кнопки редактирования
- При клике на кнопку редактирования услуги в `ServiceContainerCard` открывать `EditServiceModal`
- Передавать в модальное окно:
  - `serviceOption: ServiceOption` - данные услуги
  - `containerId: string` - ID контейнера
  - `onSave: (updatedService: ServiceOption) => void` - callback для сохранения

**Файл:** `src/components/products/ServiceContainerCard.tsx`

**Изменения:**
- Кнопка редактирования (строка ~158) должна вызывать `onEditService(containerIndex, optionId)`
- Убедиться, что `onEditService` передается как prop из `Products.tsx`

### 3. Сохранение в Supabase (глобальное обновление)

**Файл:** `src/lib/catalogApi.ts` (или создать новый)

**Функционал:**
- Функция `updateService(containerId: string, serviceId: string, data: Partial<ServiceOption>): Promise<void>`
- Функция `deleteService(containerId: string, serviceId: string): Promise<void>`
- Использовать `@supabase/supabase-js` для работы с базой данных
- Таблица в Supabase: `services` или `products` (уточнить структуру)

**Структура таблицы (пример):**
```sql
CREATE TABLE services (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  container_id TEXT NOT NULL,
  service_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  base_price INTEGER,
  options JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### 4. Обновление локального состояния

**Файл:** `src/pages/Products.tsx`

**Изменения:**
- После успешного сохранения в Supabase:
  1. Обновить локальное состояние `containers`
  2. Вызвать `catalogAPI.saveContainers(updatedContainers)` для синхронизации
  3. Показать toast-уведомление об успешном сохранении
  4. Закрыть модальное окно

### 5. Автоматическая синхронизация для всех пользователей

**Вариант 1: Polling (простой)**
- Каждые 30 секунд проверять обновления в Supabase
- Если есть изменения - обновить локальное состояние

**Вариант 2: Realtime подписка (лучше)**
- Использовать Supabase Realtime для подписки на изменения
- При изменении данных в таблице `services` автоматически обновлять UI

**Файл:** `src/hooks/useServicesSync.ts` (создать новый)

```typescript
import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';

export function useServicesSync(onUpdate: (services: ServiceContainer[]) => void) {
  useEffect(() => {
    const channel = supabase
      .channel('services-changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'services' },
        (payload) => {
          // Обновить данные
          onUpdate(updatedServices);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [onUpdate]);
}
```

## Технические детали

### Типы данных

**Файл:** `src/components/products/types.ts`

```typescript
export interface ServiceOption {
  id: string;
  name: string;
  description?: string;
  basePrice: number;
  additionalOptions?: AdditionalOption[];
  // ... другие поля
}
```

### Проверка прав администратора

**Файл:** `src/pages/Products.tsx`

```typescript
const { user } = useAuth();
const isAdmin = user?.role === 'admin';

// Показывать кнопки редактирования только админу
{isAdmin && (
  <Button onClick={() => setIsAdminEditMode(true)}>
    Редактировать каталог
  </Button>
)}
```

### Валидация данных

- Название услуги - обязательное поле
- Цена - положительное число
- Проверка на дубликаты ID

### Обработка ошибок

- Показывать toast при ошибке сохранения
- Логировать ошибки в консоль
- Fallback на localStorage если Supabase недоступен

## Пример использования

```typescript
// В Products.tsx
const handleEditService = (containerIndex: number, optionId: string) => {
  const container = containers[containerIndex];
  const service = container.options.find(opt => opt.id === optionId);
  
  setEditingServiceData(service);
  setShowEditServiceModal(true);
};

const handleSaveService = async (updatedService: ServiceOption) => {
  try {
    await catalogAPI.updateService(containerId, serviceId, updatedService);
    // Обновить локальное состояние
    const updatedContainers = containers.map(container => 
      container.id === containerId
        ? {
            ...container,
            options: container.options.map(opt =>
              opt.id === serviceId ? updatedService : opt
            )
          }
        : container
    );
    setContainers(updatedContainers);
    await catalogAPI.saveContainers(updatedContainers);
    toast({ title: 'Услуга обновлена', description: 'Изменения видны всем пользователям' });
    setShowEditServiceModal(false);
  } catch (error) {
    toast({ title: 'Ошибка', description: 'Не удалось сохранить изменения', variant: 'destructive' });
  }
};
```

## Приоритет реализации

1. **Высокий:** Модальное окно редактирования + сохранение в localStorage
2. **Средний:** Интеграция с Supabase
3. **Низкий:** Realtime синхронизация

## Файлы для изменения

1. `src/pages/Products.tsx` - основная логика
2. `src/components/products/ServiceContainerCard.tsx` - кнопка редактирования
3. `src/components/products/EditServiceModal.tsx` - **создать новый**
4. `src/lib/catalogApi.ts` - функции работы с API
5. `src/lib/supabase.ts` - **создать если нет** - конфигурация Supabase клиента

## Дополнительные требования

- Модальное окно должно быть адаптивным (mobile-friendly)
- Форма должна иметь валидацию
- При удалении услуги - подтверждение через Dialog
- История изменений (опционально) - логировать кто и когда изменил услугу


