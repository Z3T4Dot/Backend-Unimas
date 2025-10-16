-- Migration: Create appointment_notes table for client records
-- Description: Stores observations and notes from completed appointments to create client history

-- Create appointment_notes table
CREATE TABLE IF NOT EXISTS appointment_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  technician_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  observations TEXT NOT NULL,
  products_used TEXT, -- Optional: products used during appointment
  recommendations TEXT, -- Optional: recommendations for next visit
  before_photos TEXT[], -- Optional: array of photo URLs before service
  after_photos TEXT[], -- Optional: array of photo URLs after service
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_appointment_notes_client ON appointment_notes(client_id);
CREATE INDEX IF NOT EXISTS idx_appointment_notes_appointment ON appointment_notes(appointment_id);
CREATE INDEX IF NOT EXISTS idx_appointment_notes_technician ON appointment_notes(technician_id);
CREATE INDEX IF NOT EXISTS idx_appointment_notes_created_at ON appointment_notes(created_at DESC);

-- Add comment to table
COMMENT ON TABLE appointment_notes IS 'Stores observations and clinical notes for each completed appointment to maintain client history';

-- Add comments to columns
COMMENT ON COLUMN appointment_notes.observations IS 'Main observations and notes from the appointment';
COMMENT ON COLUMN appointment_notes.products_used IS 'List of products used during the service';
COMMENT ON COLUMN appointment_notes.recommendations IS 'Recommendations for the client for next visit';
COMMENT ON COLUMN appointment_notes.before_photos IS 'Array of URLs to photos taken before the service';
COMMENT ON COLUMN appointment_notes.after_photos IS 'Array of URLs to photos taken after the service';

-- Note: The trigger for updated_at should already exist from previous migrations
-- If not, create it:
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_appointment_notes_updated_at
  BEFORE UPDATE ON appointment_notes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
