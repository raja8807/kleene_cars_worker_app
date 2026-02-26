-- 1. Create storage bucket for service evidence (if not exists)
-- Note: Buckets are usually created via API or Dashboard, but we can try inserting if we have permissions.
-- Ideally, run this in the SQL Editor.
INSERT INTO storage.buckets (id, name, public) 
VALUES ('service-evidence', 'service-evidence', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Add columns to orders table
ALTER TABLE orders ADD COLUMN IF NOT EXISTS before_service_image TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS after_service_image TEXT;

-- 3. Policy to allow authenticated uploads (workers)
-- Adjust based on your specific RLS needs. This allows any authenticated user to upload.
CREATE POLICY "Allow authenticated uploads"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'service-evidence');

-- 4. Policy to allow viewing
CREATE POLICY "Allow public viewing"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'service-evidence');
