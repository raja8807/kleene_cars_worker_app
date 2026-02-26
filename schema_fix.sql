-- Add completed_at column to orders table if it doesn't exist
ALTER TABLE orders ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

-- Just in case worker_assignments needs a status column too (if not already present)
-- ALTER TABLE worker_assignments ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Worker Assigned';
