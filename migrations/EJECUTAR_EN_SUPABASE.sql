-- ======================================================
-- EJECUTAR ESTA MIGRACIÓN EN SUPABASE SQL EDITOR
-- ======================================================
-- Dashboard > SQL Editor > New Query > Pegar este código > Run
-- ======================================================

-- 1. Create appointment_notes table
CREATE TABLE IF NOT EXISTS appointment_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  technician_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  observations TEXT NOT NULL,
  products_used TEXT,
  recommendations TEXT,
  before_photos TEXT[],
  after_photos TEXT[],
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Create indexes
CREATE INDEX IF NOT EXISTS idx_appointment_notes_client ON appointment_notes(client_id);
CREATE INDEX IF NOT EXISTS idx_appointment_notes_appointment ON appointment_notes(appointment_id);
CREATE INDEX IF NOT EXISTS idx_appointment_notes_technician ON appointment_notes(technician_id);
CREATE INDEX IF NOT EXISTS idx_appointment_notes_created_at ON appointment_notes(created_at DESC);

-- 3. Create or replace the updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. Create trigger for appointment_notes
DROP TRIGGER IF EXISTS update_appointment_notes_updated_at ON appointment_notes;
CREATE TRIGGER update_appointment_notes_updated_at
  BEFORE UPDATE ON appointment_notes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- 5. Verify tables were created
SELECT
  'appointment_notes' as table_name,
  COUNT(*) as current_records
FROM appointment_notes;

-- ✅ Si no hay errores, la migración fue exitosa
