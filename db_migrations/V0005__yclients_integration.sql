-- ============================================================================
-- Миграция: Интеграция с yClients API
-- Создание таблиц для синхронизации заказов с yClients
-- ============================================================================

-- Таблица для связи заказов сайта с записями yClients
CREATE TABLE IF NOT EXISTS yclients_records (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    order_uid VARCHAR(100) NOT NULL,
    yclients_record_id BIGINT UNIQUE,
    yclients_client_id BIGINT,
    yclients_company_id INTEGER NOT NULL,
    sync_status VARCHAR(50) DEFAULT 'pending' CHECK (sync_status IN ('pending', 'synced', 'error', 'conflict')),
    last_synced_at TIMESTAMP,
    last_error TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(order_uid, yclients_company_id)
);

-- Индексы для быстрого поиска
CREATE INDEX IF NOT EXISTS idx_yclients_records_order_id 
    ON yclients_records(order_id);
CREATE INDEX IF NOT EXISTS idx_yclients_records_order_uid 
    ON yclients_records(order_uid);
CREATE INDEX IF NOT EXISTS idx_yclients_records_yclients_record_id 
    ON yclients_records(yclients_record_id);
CREATE INDEX IF NOT EXISTS idx_yclients_records_sync_status 
    ON yclients_records(sync_status);
CREATE INDEX IF NOT EXISTS idx_yclients_records_yclients_company_id 
    ON yclients_records(yclients_company_id);

-- Таблица истории синхронизации
CREATE TABLE IF NOT EXISTS yclients_sync_history (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    order_uid VARCHAR(100) NOT NULL,
    yclients_record_id BIGINT,
    sync_type VARCHAR(50) NOT NULL CHECK (sync_type IN ('create', 'update', 'delete', 'status_change', 'master_change', 'webhook')),
    sync_direction VARCHAR(20) NOT NULL CHECK (sync_direction IN ('site_to_yclients', 'yclients_to_site')),
    sync_status VARCHAR(50) NOT NULL CHECK (sync_status IN ('success', 'error', 'conflict', 'pending')),
    request_data JSONB,
    response_data JSONB,
    error_message TEXT,
    conflict_details JSONB,
    resolved_at TIMESTAMP,
    resolved_by VARCHAR(100),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Индексы для истории синхронизации
CREATE INDEX IF NOT EXISTS idx_yclients_sync_history_order_id 
    ON yclients_sync_history(order_id);
CREATE INDEX IF NOT EXISTS idx_yclients_sync_history_order_uid 
    ON yclients_sync_history(order_uid);
CREATE INDEX IF NOT EXISTS idx_yclients_sync_history_yclients_record_id 
    ON yclients_sync_history(yclients_record_id);
CREATE INDEX IF NOT EXISTS idx_yclients_sync_history_sync_type 
    ON yclients_sync_history(sync_type);
CREATE INDEX IF NOT EXISTS idx_yclients_sync_history_sync_status 
    ON yclients_sync_history(sync_status);
CREATE INDEX IF NOT EXISTS idx_yclients_sync_history_created_at 
    ON yclients_sync_history(created_at DESC);

-- Таблица маппинга услуг сайта → yClients
CREATE TABLE IF NOT EXISTS service_yclients_mapping (
    id SERIAL PRIMARY KEY,
    service_id VARCHAR(255) NOT NULL,
    service_name VARCHAR(255) NOT NULL,
    yclients_service_id INTEGER NOT NULL,
    yclients_service_title VARCHAR(255),
    yclients_company_id INTEGER NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(service_id, yclients_company_id)
);

-- Индексы для маппинга услуг
CREATE INDEX IF NOT EXISTS idx_service_yclients_mapping_service_id 
    ON service_yclients_mapping(service_id);
CREATE INDEX IF NOT EXISTS idx_service_yclients_mapping_yclients_service_id 
    ON service_yclients_mapping(yclients_service_id);
CREATE INDEX IF NOT EXISTS idx_service_yclients_mapping_yclients_company_id 
    ON service_yclients_mapping(yclients_company_id);

-- Таблица маппинга мастеров сайта → yClients
CREATE TABLE IF NOT EXISTS staff_yclients_mapping (
    id SERIAL PRIMARY KEY,
    staff_id VARCHAR(100) NOT NULL,
    staff_name VARCHAR(255) NOT NULL,
    yclients_staff_id INTEGER NOT NULL,
    yclients_staff_name VARCHAR(255),
    yclients_company_id INTEGER NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(staff_id, yclients_company_id)
);

-- Индексы для маппинга мастеров
CREATE INDEX IF NOT EXISTS idx_staff_yclients_mapping_staff_id 
    ON staff_yclients_mapping(staff_id);
CREATE INDEX IF NOT EXISTS idx_staff_yclients_mapping_yclients_staff_id 
    ON staff_yclients_mapping(yclients_staff_id);
CREATE INDEX IF NOT EXISTS idx_staff_yclients_mapping_yclients_company_id 
    ON staff_yclients_mapping(yclients_company_id);

-- Таблица маппинга статусов сайта → yClients
CREATE TABLE IF NOT EXISTS status_yclients_mapping (
    id SERIAL PRIMARY KEY,
    site_status VARCHAR(50) NOT NULL,
    yclients_status_id INTEGER NOT NULL,
    yclients_status_title VARCHAR(255),
    yclients_company_id INTEGER NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(site_status, yclients_company_id)
);

-- Индексы для маппинга статусов
CREATE INDEX IF NOT EXISTS idx_status_yclients_mapping_site_status 
    ON status_yclients_mapping(site_status);
CREATE INDEX IF NOT EXISTS idx_status_yclients_mapping_yclients_status_id 
    ON status_yclients_mapping(yclients_status_id);
CREATE INDEX IF NOT EXISTS idx_status_yclients_mapping_yclients_company_id 
    ON status_yclients_mapping(yclients_company_id);

-- Добавление полей в таблицу orders (если их еще нет)
DO $$
BEGIN
    -- Добавляем yclients_record_id
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'orders' 
        AND column_name = 'yclients_record_id'
    ) THEN
        ALTER TABLE orders 
        ADD COLUMN yclients_record_id BIGINT;
    END IF;

    -- Добавляем yclients_client_id
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'orders' 
        AND column_name = 'yclients_client_id'
    ) THEN
        ALTER TABLE orders 
        ADD COLUMN yclients_client_id BIGINT;
    END IF;

    -- Добавляем yclients_sync_status
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'orders' 
        AND column_name = 'yclients_sync_status'
    ) THEN
        ALTER TABLE orders 
        ADD COLUMN yclients_sync_status VARCHAR(50) DEFAULT 'pending' 
        CHECK (yclients_sync_status IN ('pending', 'synced', 'error', 'conflict'));
    END IF;

    -- Добавляем yclients_last_sync_at
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'orders' 
        AND column_name = 'yclients_last_sync_at'
    ) THEN
        ALTER TABLE orders 
        ADD COLUMN yclients_last_sync_at TIMESTAMP;
    END IF;
END $$;

-- Индекс на новое поле yclients_record_id в orders
CREATE INDEX IF NOT EXISTS idx_orders_yclients_record_id 
    ON orders(yclients_record_id);
CREATE INDEX IF NOT EXISTS idx_orders_yclients_sync_status 
    ON orders(yclients_sync_status);

-- Комментарии к таблицам
COMMENT ON TABLE yclients_records IS 'Связь заказов сайта с записями в yClients';
COMMENT ON TABLE yclients_sync_history IS 'История синхронизации заказов с yClients';
COMMENT ON TABLE service_yclients_mapping IS 'Маппинг услуг сайта на услуги yClients';
COMMENT ON TABLE staff_yclients_mapping IS 'Маппинг мастеров сайта на сотрудников yClients';
COMMENT ON TABLE status_yclients_mapping IS 'Маппинг статусов заказов сайта на статусы yClients';



