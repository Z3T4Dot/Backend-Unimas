# Database Schema - Appointment Management System

## Tables

### 1. users
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL CHECK (role IN ('ADMIN', 'TECHNICIAN', 'CLIENT')),
  phone VARCHAR(20),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Add indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
```

### 2. technician_schedules
Stores the work schedule for technicians (when they're available to work)
```sql
CREATE TABLE technician_schedules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  technician_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0=Sunday, 6=Saturday
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(technician_id, day_of_week, start_time)
);

-- Add indexes
CREATE INDEX idx_technician_schedules_technician ON technician_schedules(technician_id);
CREATE INDEX idx_technician_schedules_day ON technician_schedules(day_of_week);
```

### 3. service_categories
Categorías de servicios (Manicurista, Quiropedista, etc.)
```sql
CREATE TABLE service_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  icon VARCHAR(100),
  color VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_service_categories_name ON service_categories(name);
```

### 4. services
Servicios específicos con precio y duración
```sql
CREATE TABLE services (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category_id UUID NOT NULL REFERENCES service_categories(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL,
  duration_minutes INTEGER NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  requires_consultation BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_services_category ON services(category_id);
CREATE INDEX idx_services_active ON services(is_active);
```

### 5. technician_services
Relación entre técnicos y servicios que pueden ofrecer
```sql
CREATE TABLE technician_services (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  technician_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  service_id UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(technician_id, service_id)
);

CREATE INDEX idx_technician_services_technician ON technician_services(technician_id);
CREATE INDEX idx_technician_services_service ON technician_services(service_id);
```

### 6. appointments
```sql
CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  technician_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  status VARCHAR(50) NOT NULL CHECK (status IN ('SCHEDULED', 'COMPLETED', 'CANCELLED')),
  notes TEXT,
  created_by UUID NOT NULL REFERENCES users(id),
  cancelled_at TIMESTAMP,
  cancelled_by UUID REFERENCES users(id),
  cancellation_reason TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Add indexes
CREATE INDEX idx_appointments_client ON appointments(client_id);
CREATE INDEX idx_appointments_technician ON appointments(technician_id);
CREATE INDEX idx_appointments_date ON appointments(date);
CREATE INDEX idx_appointments_status ON appointments(status);
CREATE INDEX idx_appointments_tech_date ON appointments(technician_id, date);
```

### 7. appointment_services
Tabla intermedia para múltiples servicios por cita
```sql
CREATE TABLE appointment_services (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  service_id UUID NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  price_at_booking DECIMAL(10, 2) NOT NULL,
  duration_at_booking INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_appointment_services_appointment ON appointment_services(appointment_id);
CREATE INDEX idx_appointment_services_service ON appointment_services(service_id);
```

### 8. reminders
```sql
CREATE TABLE reminders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reminder_date TIMESTAMP NOT NULL,
  message TEXT NOT NULL,
  sent BOOLEAN DEFAULT FALSE,
  sent_at TIMESTAMP,
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW()
); 

-- Add indexes
CREATE INDEX idx_reminders_appointment ON reminders(appointment_id);
CREATE INDEX idx_reminders_client ON reminders(client_id);
CREATE INDEX idx_reminders_date ON reminders(reminder_date);
CREATE INDEX idx_reminders_sent ON reminders(sent);
```

### 9. audit_logs (Optional - for tracking all admin/technician actions)
```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id),
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id UUID,
  details JSONB,
  ip_address VARCHAR(45),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Add indexes
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at);
```

## Row Level Security (RLS) Policies

### Users Table
```sql
-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Admins can see everything
CREATE POLICY admin_all_users ON users
  FOR ALL
  USING (auth.jwt() ->> 'role' = 'ADMIN');

-- Technicians can see themselves and clients
CREATE POLICY technician_view_users ON users
  FOR SELECT
  USING (
    auth.jwt() ->> 'role' = 'TECHNICIAN' AND (
      id = (auth.jwt() ->> 'id')::uuid OR
      role = 'CLIENT'
    )
  );

-- Clients can only see themselves
CREATE POLICY client_view_self ON users
  FOR SELECT
  USING (
    auth.jwt() ->> 'role' = 'CLIENT' AND
    id = (auth.jwt() ->> 'id')::uuid
  );
```

### Appointments Table
```sql
-- Enable RLS
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

-- Admins can see all appointments
CREATE POLICY admin_all_appointments ON appointments
  FOR ALL
  USING (auth.jwt() ->> 'role' = 'ADMIN');

-- Technicians can see their own appointments
CREATE POLICY technician_appointments ON appointments
  FOR SELECT
  USING (
    auth.jwt() ->> 'role' = 'TECHNICIAN' AND
    technician_id = (auth.jwt() ->> 'id')::uuid
  );

-- Clients can only see their appointments
CREATE POLICY client_appointments ON appointments
  FOR SELECT
  USING (
    auth.jwt() ->> 'role' = 'CLIENT' AND
    client_id = (auth.jwt() ->> 'id')::uuid
  );
```

## Setup Instructions

1. Run these commands in Supabase SQL Editor
2. Enable UUID extension:
```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
```

3. Create updated_at trigger function:
```sql
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

4. Apply triggers to all tables:
```sql
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_technician_schedules_updated_at BEFORE UPDATE ON technician_schedules
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_appointments_updated_at BEFORE UPDATE ON appointments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_service_categories_updated_at BEFORE UPDATE ON service_categories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_services_updated_at BEFORE UPDATE ON services
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

## Sample Data

### Insert Service Categories
```sql
INSERT INTO service_categories (name, description, icon, color) VALUES
('Manicurista', 'Servicios de manicura, pedicura y uñas esculpidas', 'nail-polish', '#E91E63'),
('Quiropedista', 'Servicios podológicos y tratamiento de pies', 'foot', '#2196F3');
```

### Insert Services for Manicurista
```sql
INSERT INTO services (category_id, name, description, price, duration_minutes, is_active) VALUES
((SELECT id FROM service_categories WHERE name = 'Manicurista'), 'Manicura', 'Manicura básica', 10.00, 30, true),
((SELECT id FROM service_categories WHERE name = 'Manicurista'), 'Pedicura', 'Pedicura básica', 10.00, 45, true),
((SELECT id FROM service_categories WHERE name = 'Manicurista'), 'Soft gel', 'Aplicación de soft gel', 10.00, 45, true),
((SELECT id FROM service_categories WHERE name = 'Manicurista'), 'Sistema esculpido + esmaltado sencillo', 'Uñas esculpidas con esmaltado básico', 15.00, 90, true),
((SELECT id FROM service_categories WHERE name = 'Manicurista'), 'Sistema esculpido + esmaltado avanzado', 'Uñas esculpidas con diseños avanzados', 18.00, 120, true),
((SELECT id FROM service_categories WHERE name = 'Manicurista'), 'Sistema esculpido baby color', 'Uñas esculpidas estilo baby boomer', 20.00, 120, true),
((SELECT id FROM service_categories WHERE name = 'Manicurista'), 'Sistema esculpido francesa perfecta', 'Uñas esculpidas con francesa clásica', 30.00, 150, true),
((SELECT id FROM service_categories WHERE name = 'Manicurista'), 'Sistema esculpido encapsulados', 'Uñas esculpidas con encapsulados', 25.00, 150, true),
((SELECT id FROM service_categories WHERE name = 'Manicurista'), 'Cambio de esmalte', 'Cambio de esmalte regular', 10.00, 20, true);
```

### Insert Services for Quiropedista
```sql
INSERT INTO services (category_id, name, description, price, duration_minutes, is_active, requires_consultation) VALUES
((SELECT id FROM service_categories WHERE name = 'Quiropedista'), 'Consulta', 'Consulta podológica inicial', 5.00, 15, true, false),
((SELECT id FROM service_categories WHERE name = 'Quiropedista'), 'Profilaxis podal', 'Limpieza y cuidado general del pie', 15.00, 60, true, false),
((SELECT id FROM service_categories WHERE name = 'Quiropedista'), 'Patologías', 'Tratamiento de patologías podales', 0.00, 30, true, true);
```
