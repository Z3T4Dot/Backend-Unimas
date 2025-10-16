# 🚀 Guía de Despliegue

## Pasos Finales de Configuración

### 1. Configurar Supabase

1. Ve a [Supabase](https://supabase.com/) y crea un nuevo proyecto
2. En el panel de Supabase, ve a **Settings > API**
3. Copia tu `Project URL` y `anon/public key`
4. Ve a **SQL Editor** en Supabase

### 2. Crear las Tablas en Supabase

Ejecuta el siguiente SQL en el editor de Supabase:

```sql
-- Habilitar extensión UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Crear tabla users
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

-- Crear tabla technician_schedules
CREATE TABLE technician_schedules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  technician_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(technician_id, day_of_week, start_time)
);

-- Crear tabla appointments
CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  technician_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  duration_minutes INTEGER NOT NULL,
  status VARCHAR(50) NOT NULL CHECK (status IN ('SCHEDULED', 'COMPLETED', 'CANCELLED')),
  total_amount DECIMAL(10, 2) DEFAULT 0,
  notes TEXT,
  created_by UUID NOT NULL REFERENCES users(id),
  cancelled_at TIMESTAMP,
  cancelled_by UUID REFERENCES users(id),
  cancellation_reason TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Crear tabla reminders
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

-- Crear índices
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_technician_schedules_technician ON technician_schedules(technician_id);
CREATE INDEX idx_appointments_client ON appointments(client_id);
CREATE INDEX idx_appointments_technician ON appointments(technician_id);
CREATE INDEX idx_appointments_date ON appointments(date);
CREATE INDEX idx_appointments_tech_date ON appointments(technician_id, date);
CREATE INDEX idx_reminders_appointment ON reminders(appointment_id);
CREATE INDEX idx_reminders_client ON reminders(client_id);

-- Crear función para actualizar updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Crear triggers
CREATE TRIGGER update_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_technician_schedules_updated_at
BEFORE UPDATE ON technician_schedules
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_appointments_updated_at
BEFORE UPDATE ON appointments
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

### 3. Configurar Variables de Entorno

Edita el archivo `.env` con tus credenciales:

```env
PORT=3000
NODE_ENV=development

# Supabase (reemplaza con tus credenciales)
SUPABASE_URL=https://tu-proyecto.supabase.co
SUPABASE_KEY=tu-anon-key-aqui

# JWT Secret (genera uno seguro)
JWT_SECRET=un-secreto-muy-seguro-aqui-cambialo
JWT_EXPIRES_IN=7d

CORS_ORIGIN=*
```

### 4. Crear el Primer Usuario Administrador

Una vez que el servidor esté corriendo, usa Postman o curl para crear el primer admin:

```bash
curl -X POST http://localhost:3000/api/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin Principal",
    "email": "admin@tuempresa.com",
    "password": "password123",
    "role": "ADMIN",
    "phone": "+573001234567"
  }'
```

### 5. Iniciar el Servidor

#### Desarrollo:
```bash
npm run dev
```

#### Producción:
```bash
npm run build
npm start
```

## Flujo de Pruebas Recomendado

### 1. Crear Usuarios
1. Crea un admin (usando /register)
2. Login como admin
3. Crea un técnico
4. Crea un cliente

### 2. Configurar Horarios
1. Como admin, crea horarios para el técnico
```json
{
  "technician_id": "uuid-del-tecnico",
  "day_of_week": 1,
  "start_time": "09:00",
  "end_time": "17:00"
}
```

### 3. Consultar Disponibilidad
```
GET /api/appointments/available-slots/{technicianId}?date=2024-01-15&duration=60
```

### 4. Crear una Cita
```json
{
  "client_id": "uuid-del-cliente",
  "technician_id": "uuid-del-tecnico",
  "date": "2024-01-15",
  "start_time": "10:00",
  "duration_minutes": 90,
  "total_amount": 50000,
  "notes": "Primera consulta"
}
```

### 5. Ver Resumen Diario
```
GET /api/appointments/daily-summary/{technicianId}?date=2024-01-15
```

## Despliegue en Producción

### Opciones Recomendadas:

1. **Railway** (más fácil)
   - Conecta tu repositorio de GitHub
   - Railway detectará automáticamente Node.js
   - Configura las variables de entorno en el dashboard

2. **Render**
   - Similar a Railway
   - Free tier disponible

3. **Vercel** (para serverless)
   - Requiere adaptación para serverless functions

4. **VPS (DigitalOcean, AWS EC2)**
   - Más control pero requiere configuración manual

### Variables de Entorno en Producción:

Asegúrate de configurar:
- `NODE_ENV=production`
- `SUPABASE_URL` (tu URL de producción)
- `SUPABASE_KEY` (tu key de producción)
- `JWT_SECRET` (genera uno nuevo y seguro)
- `CORS_ORIGIN` (el dominio de tu frontend)

## Seguridad en Producción

✅ Cambia `JWT_SECRET` por algo más seguro
✅ Configura `CORS_ORIGIN` a tu dominio específico
✅ Usa HTTPS (la mayoría de plataformas lo incluyen)
✅ Habilita RLS (Row Level Security) en Supabase si es necesario
✅ Revisa los logs regularmente
✅ Considera implementar rate limiting más estricto

## Monitoreo

Para monitorear tu aplicación en producción:
- Usa el endpoint `/health` para health checks
- Configura alertas en tu plataforma de hosting
- Monitorea logs con el dashboard de tu plataforma

## Soporte

Si encuentras problemas:
1. Revisa los logs del servidor
2. Verifica que las tablas existan en Supabase
3. Confirma que las variables de entorno estén correctas
4. Prueba los endpoints con Postman

¡Buena suerte con tu despliegue! 🚀
