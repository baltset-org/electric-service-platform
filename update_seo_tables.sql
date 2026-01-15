-- Обновление таблицы seo_pages: добавление новых полей
-- Выполните этот SQL в Supabase SQL Editor

-- Добавляем новые колонки если их нет
DO $$
BEGIN
  -- Главная картинка
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'seo_pages' 
    AND column_name = 'featured_image'
  ) THEN
    ALTER TABLE public.seo_pages ADD COLUMN featured_image VARCHAR(500);
  END IF;

  -- Чекбокс №1: показывать контейнеры со статьями
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'seo_pages' 
    AND column_name = 'show_related_articles'
  ) THEN
    ALTER TABLE public.seo_pages ADD COLUMN show_related_articles BOOLEAN DEFAULT false;
  END IF;

  -- Чекбокс №2: показывать содержание
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'seo_pages' 
    AND column_name = 'show_table_of_contents'
  ) THEN
    ALTER TABLE public.seo_pages ADD COLUMN show_table_of_contents BOOLEAN DEFAULT false;
  END IF;

  -- Хэштеги/категории для перелинковки (JSON массив строк)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'seo_pages' 
    AND column_name = 'tags'
  ) THEN
    ALTER TABLE public.seo_pages ADD COLUMN tags JSONB DEFAULT '[]'::jsonb;
  END IF;

  -- Индекс для поиска по тегам
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes 
    WHERE schemaname = 'public' 
    AND tablename = 'seo_pages' 
    AND indexname = 'idx_seo_pages_tags'
  ) THEN
    CREATE INDEX idx_seo_pages_tags ON public.seo_pages USING GIN (tags);
  END IF;
END $$;

