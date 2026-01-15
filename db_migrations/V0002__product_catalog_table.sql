-- Product Catalog table for admin-managed service categories
CREATE TABLE IF NOT EXISTS product_catalog (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id TEXT UNIQUE NOT NULL,
    product_name TEXT NOT NULL,
    product_description TEXT,
    category TEXT NOT NULL,
    section_category TEXT NOT NULL CHECK (section_category IN ('services', 'wiring')),
    options JSONB DEFAULT '[]'::jsonb,
    icon TEXT,
    icon_color TEXT,
    column_position TEXT CHECK (column_position IN ('left', 'right')),
    display_order INTEGER DEFAULT 0,
    expanded BOOLEAN DEFAULT false,
    helper_blocks JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),
    updated_by UUID REFERENCES auth.users(id)
);

-- Create index for faster queries
CREATE INDEX idx_product_catalog_section ON product_catalog(section_category);
CREATE INDEX idx_product_catalog_order ON product_catalog(display_order);
CREATE INDEX idx_product_catalog_product_id ON product_catalog(product_id);

-- Enable Row Level Security
ALTER TABLE product_catalog ENABLE ROW LEVEL SECURITY;

-- Policy: Everyone can read published catalog items
CREATE POLICY "Anyone can view product catalog"
    ON product_catalog
    FOR SELECT
    USING (true);

-- Policy: Only admins can insert new catalog items
CREATE POLICY "Only admins can create catalog items"
    ON product_catalog
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM auth.users
            WHERE auth.users.id = auth.uid()
            AND auth.users.raw_user_meta_data->>'role' = 'admin'
        )
    );

-- Policy: Only admins can update catalog items
CREATE POLICY "Only admins can update catalog items"
    ON product_catalog
    FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM auth.users
            WHERE auth.users.id = auth.uid()
            AND auth.users.raw_user_meta_data->>'role' = 'admin'
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM auth.users
            WHERE auth.users.id = auth.uid()
            AND auth.users.raw_user_meta_data->>'role' = 'admin'
        )
    );

-- Policy: Only admins can delete catalog items
CREATE POLICY "Only admins can delete catalog items"
    ON product_catalog
    FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM auth.users
            WHERE auth.users.id = auth.uid()
            AND auth.users.raw_user_meta_data->>'role' = 'admin'
        )
    );

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_product_catalog_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    NEW.updated_by = auth.uid();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update updated_at
CREATE TRIGGER update_product_catalog_timestamp
    BEFORE UPDATE ON product_catalog
    FOR EACH ROW
    EXECUTE FUNCTION update_product_catalog_updated_at();

-- Add RLS policies to orders table if not already present
DO $$
BEGIN
    -- Check if RLS is enabled on orders table
    IF NOT EXISTS (
        SELECT 1 FROM pg_tables 
        WHERE schemaname = 'public' 
        AND tablename = 'orders'
    ) THEN
        -- Orders table doesn't exist, skip
        RAISE NOTICE 'Orders table does not exist yet';
    ELSE
        -- Enable RLS on orders if not enabled
        ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
        
        -- Drop existing policies if they exist
        DROP POLICY IF EXISTS "Users can view their own orders" ON orders;
        DROP POLICY IF EXISTS "Admins can view all orders" ON orders;
        DROP POLICY IF EXISTS "Users can create orders" ON orders;
        DROP POLICY IF EXISTS "Admins can update orders" ON orders;
        DROP POLICY IF EXISTS "Admins can delete orders" ON orders;
        
        -- Policy: Users can view their own orders
        CREATE POLICY "Users can view their own orders"
            ON orders
            FOR SELECT
            USING (
                auth.uid()::text = user_id::text
                OR EXISTS (
                    SELECT 1 FROM auth.users
                    WHERE auth.users.id = auth.uid()
                    AND auth.users.raw_user_meta_data->>'role' = 'admin'
                )
            );
        
        -- Policy: Admins can view all orders
        CREATE POLICY "Admins can view all orders"
            ON orders
            FOR SELECT
            USING (
                EXISTS (
                    SELECT 1 FROM auth.users
                    WHERE auth.users.id = auth.uid()
                    AND auth.users.raw_user_meta_data->>'role' = 'admin'
                )
            );
        
        -- Policy: Authenticated users can create orders
        CREATE POLICY "Users can create orders"
            ON orders
            FOR INSERT
            WITH CHECK (auth.uid() IS NOT NULL);
        
        -- Policy: Admins can update all orders
        CREATE POLICY "Admins can update orders"
            ON orders
            FOR UPDATE
            USING (
                EXISTS (
                    SELECT 1 FROM auth.users
                    WHERE auth.users.id = auth.uid()
                    AND auth.users.raw_user_meta_data->>'role' = 'admin'
                )
            );
        
        -- Policy: Admins can delete orders
        CREATE POLICY "Admins can delete orders"
            ON orders
            FOR DELETE
            USING (
                EXISTS (
                    SELECT 1 FROM auth.users
                    WHERE auth.users.id = auth.uid()
                    AND auth.users.raw_user_meta_data->>'role' = 'admin'
                )
            );
    END IF;
END $$;

COMMENT ON TABLE product_catalog IS 'Stores admin-managed product catalog with services and wiring categories';
COMMENT ON COLUMN product_catalog.product_id IS 'Unique identifier for the product (e.g., socket-installation)';
COMMENT ON COLUMN product_catalog.section_category IS 'Main category: services or wiring';
COMMENT ON COLUMN product_catalog.options IS 'JSON array of service options with pricing';
COMMENT ON COLUMN product_catalog.helper_blocks IS 'JSON array of helper text blocks for admin guidance';
