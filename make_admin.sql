-- ============================================================================
-- НАЗНАЧЕНИЕ ПОЛЬЗОВАТЕЛЯ АДМИНИСТРАТОРОМ
-- Обновляет роль для номера телефона 79110721519 или 89110721519
-- ============================================================================

-- Сначала проверяем, какие пользователи есть с такими номерами
SELECT id, phone, name, role, email 
FROM public.users 
WHERE phone IN ('79110721519', '89110721519', '79110721519', '89110721519')
   OR phone LIKE '%9110721519';

-- Обновляем роль для всех вариантов номера
UPDATE public.users 
SET 
  role = 'admin',
  name = COALESCE(name, 'Главный Администратор'),
  email = COALESCE(email, 'admin@electro39.ru')
WHERE phone IN ('79110721519', '89110721519')
   OR phone LIKE '%9110721519'
   OR phone = '79110721519'
   OR phone = '89110721519';

-- Если пользователя нет, создаём его
INSERT INTO public.users (phone, name, role, email, is_active)
SELECT '79110721519', 'Главный Администратор', 'admin', 'admin@electro39.ru', true
WHERE NOT EXISTS (
  SELECT 1 FROM public.users 
  WHERE phone IN ('79110721519', '89110721519')
     OR phone LIKE '%9110721519'
);

-- Проверяем результат
SELECT id, phone, name, role, email, is_active
FROM public.users 
WHERE phone IN ('79110721519', '89110721519')
   OR phone LIKE '%9110721519'
ORDER BY created_at DESC;

