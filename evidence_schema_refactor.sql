-- 1. Remove old columns from orders table
ALTER TABLE orders DROP COLUMN IF EXISTS before_service_image;
ALTER TABLE orders DROP COLUMN IF EXISTS after_service_image;

-- 2. Create order_evidence table
CREATE TABLE IF NOT EXISTS order_evidence (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    evidence_type TEXT NOT NULL CHECK (evidence_type IN ('before', 'after')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Enable RLS
ALTER TABLE order_evidence ENABLE ROW LEVEL SECURITY;

-- 4. Policies
-- Allow authenticated users (workers) to insert evidence
CREATE POLICY "Allow authenticated insert" ON order_evidence
    FOR INSERT TO authenticated
    WITH CHECK (true);

-- Allow authenticated users to view evidence
CREATE POLICY "Allow authenticated select" ON order_evidence
    FOR SELECT TO authenticated
    USING (true);
