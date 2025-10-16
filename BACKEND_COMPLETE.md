# Backend Completado - Sistema de Gestión de Citas

## ✅ Estado: COMPLETADO

El backend del sistema de gestión de citas para Darwin Uñimas ha sido completado exitosamente.

## 📋 Características Implementadas

### 1. Gestión de Usuarios
- ✅ Registro y autenticación con JWT
- ✅ 3 roles: ADMIN, TECHNICIAN, CLIENT
- ✅ Bcrypt para hash de contraseñas
- ✅ Control de acceso basado en roles (RBAC)

### 2. Sistema de Citas
- ✅ Crear, actualizar, cancelar y listar citas
- ✅ Múltiples servicios por cita
- ✅ Cálculo automático de duración y precio total
- ✅ Validación de disponibilidad de técnico
- ✅ Gestión dinámica de horarios (tiempo se resta al agendar, se libera al cancelar)
- ✅ Resumen diario por técnico con ganancias totales

### 3. Sistema de Servicios
- ✅ Categorías de servicios (Manicurista, Quiropedista)
- ✅ CRUD completo de categorías y servicios
- ✅ Asignación de servicios a técnicos
- ✅ Precios en USD
- ✅ Duración en minutos
- ✅ Servicios activos/inactivos
- ✅ Servicios que requieren consulta

### 4. Recordatorios WhatsApp
- ✅ Integración con Twilio
- ✅ Recordatorios de citas
- ✅ Confirmaciones de citas
- ✅ Notificaciones de cancelación
- ✅ Soporte para números venezolanos (+58)
- ✅ Modo deshabilitado para desarrollo sin Twilio

### 5. Seguridad
- ✅ Helmet para headers de seguridad
- ✅ CORS configurado
- ✅ Rate limiting (100 requests/15min)
- ✅ Validación de datos con Zod
- ✅ Manejo de errores centralizado

## 🗄️ Base de Datos

### Tablas Implementadas (9 total)
1. **users** - Usuarios del sistema
2. **technician_schedules** - Horarios de trabajo de técnicos
3. **service_categories** - Categorías de servicios
4. **services** - Servicios específicos con precio y duración
5. **technician_services** - Relación técnico-servicios
6. **appointments** - Citas programadas
7. **appointment_services** - Servicios por cita con precio y duración al momento de reservar
8. **reminders** - Recordatorios programados
9. **audit_logs** - Logs de auditoría (opcional)

### Datos de Ejemplo Incluidos

#### Servicios de Manicurista (9 servicios)
- Manicura - $10.00 (30 min)
- Pedicura - $10.00 (45 min)
- Soft gel - $10.00 (45 min)
- Sistema esculpido + esmaltado sencillo - $15.00 (90 min)
- Sistema esculpido + esmaltado avanzado - $18.00 (120 min)
- Sistema esculpido baby color - $20.00 (120 min)
- Sistema esculpido francesa perfecta - $30.00 (150 min)
- Sistema esculpido encapsulados - $25.00 (150 min)
- Cambio de esmalte - $10.00 (20 min)

#### Servicios de Quiropedista (3 servicios)
- Consulta - $5.00 (15 min)
- Profilaxis podal - $15.00 (60 min)
- Patologías - $0.00 (30 min) - requiere consulta previa

## 📁 Estructura del Proyecto

```
src/
├── app.ts                      # Aplicación Express principal
├── config/
│   ├── supabase.ts            # Cliente Supabase
│   └── env.ts                 # Variables de entorno
├── types/
│   ├── user.types.ts          # Tipos de usuario
│   ├── appointment.types.ts   # Tipos de cita
│   └── service.types.ts       # Tipos de servicio
├── dto/
│   ├── user.dto.ts            # DTOs y validación de usuarios
│   ├── appointment.dto.ts     # DTOs y validación de citas
│   └── service.dto.ts         # DTOs y validación de servicios
├── repositories/
│   ├── user.repository.ts     # Acceso a datos de usuarios
│   ├── appointment.repository.ts # Acceso a datos de citas
│   └── service.repository.ts  # Acceso a datos de servicios
├── services/
│   ├── user.service.ts        # Lógica de negocio usuarios
│   ├── appointment.service.ts # Lógica de negocio citas
│   ├── service.service.ts     # Lógica de negocio servicios
│   └── whatsapp.service.ts    # Integración WhatsApp/Twilio
├── controllers/
│   ├── user.controller.ts     # Controlador HTTP usuarios
│   ├── appointment.controller.ts # Controlador HTTP citas
│   └── service.controller.ts  # Controlador HTTP servicios
├── routes/
│   ├── user.routes.ts         # Rutas de usuarios
│   ├── appointment.routes.ts  # Rutas de citas
│   └── service.routes.ts      # Rutas de servicios
├── middleware/
│   ├── auth.middleware.ts     # Autenticación JWT
│   ├── errorHandler.ts        # Manejo de errores
│   └── validator.middleware.ts # Validación Zod
└── utils/
    ├── errors.ts              # Clases de error personalizadas
    ├── response.ts            # Helper de respuestas HTTP
    ├── jwt.ts                 # Helper de JWT
    └── timeHelpers.ts         # Helper de manejo de tiempo
```

## 🔌 API Endpoints

### Usuarios (`/api/users`)
- `POST /api/users/register` - Registrar nuevo usuario
- `POST /api/users/login` - Iniciar sesión
- `GET /api/users/me` - Obtener perfil actual
- `GET /api/users` - Listar usuarios (ADMIN/TECHNICIAN)
- `GET /api/users/:id` - Obtener usuario por ID
- `PUT /api/users/:id` - Actualizar usuario
- `DELETE /api/users/:id` - Eliminar usuario (ADMIN)

### Citas (`/api/appointments`)
- `POST /api/appointments` - Crear cita con múltiples servicios
- `GET /api/appointments` - Listar citas (filtradas por rol)
- `GET /api/appointments/:id` - Obtener cita por ID
- `PUT /api/appointments/:id` - Actualizar cita
- `DELETE /api/appointments/:id` - Cancelar cita
- `GET /api/appointments/technician/:id/availability` - Ver disponibilidad
- `GET /api/appointments/technician/:id/summary` - Resumen diario con ganancias

### Servicios (`/api/services`)
- `POST /api/services/categories` - Crear categoría (ADMIN)
- `GET /api/services/categories` - Listar categorías
- `GET /api/services/categories/:id` - Obtener categoría
- `PUT /api/services/categories/:id` - Actualizar categoría (ADMIN)
- `DELETE /api/services/categories/:id` - Eliminar categoría (ADMIN)
- `POST /api/services` - Crear servicio (ADMIN)
- `GET /api/services` - Listar servicios
- `GET /api/services/:id` - Obtener servicio
- `PUT /api/services/:id` - Actualizar servicio (ADMIN)
- `DELETE /api/services/:id` - Eliminar servicio (ADMIN)
- `POST /api/services/assign-multiple` - Asignar servicios a técnico (ADMIN)
- `GET /api/services/technician/:technicianId` - Servicios de un técnico

## 🔧 Configuración

### Variables de Entorno (.env)
```env
# Server
PORT=3000
NODE_ENV=development

# Supabase
SUPABASE_URL=tu_supabase_url
SUPABASE_KEY=tu_supabase_anon_key

# JWT
JWT_SECRET=tu_jwt_secret_muy_seguro

# CORS
CORS_ORIGIN=*

# WhatsApp/Twilio
TWILIO_ACCOUNT_SID=tu_twilio_account_sid
TWILIO_AUTH_TOKEN=tu_twilio_auth_token
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
WHATSAPP_ENABLED=false

# Country
DEFAULT_COUNTRY_CODE=+58
PHONE_VALIDATION_REGEX=^\\+58\\d{10}$
```

### Instalación

```bash
# Instalar dependencias
npm install

# Compilar TypeScript
npm run build

# Modo desarrollo (con auto-reload)
npm run dev

# Modo producción
npm start
```

## 📦 Dependencias Principales

```json
{
  "express": "^4.18.2",
  "typescript": "^5.3.3",
  "@supabase/supabase-js": "^2.39.0",
  "zod": "^3.22.4",
  "jsonwebtoken": "^9.0.2",
  "bcrypt": "^5.1.1",
  "helmet": "^7.1.0",
  "cors": "^2.8.5",
  "express-rate-limit": "^7.1.5",
  "compression": "^1.7.4",
  "morgan": "^1.10.0",
  "dotenv": "^16.3.1",
  "twilio": "^5.3.4"
}
```

## 📊 Flujo de Trabajo

### Crear una Cita
1. Cliente/Admin/Técnico envía POST a `/api/appointments`
2. Se validan los service_ids proporcionados
3. Se obtienen los servicios y se calcula duración y precio total
4. Se verifica que el técnico ofrezca todos los servicios
5. Se verifica disponibilidad del técnico en la fecha/hora
6. Se crea la cita con start_time y end_time calculado
7. Se asocian los servicios con precio y duración al momento de reservar
8. Se retorna la cita completa con todos los detalles

### Cancelar una Cita
1. Se valida que el usuario tenga permisos
2. Se marca la cita como CANCELLED
3. Se registra quién canceló y cuándo
4. El tiempo queda disponible automáticamente para nuevas citas
5. Se puede enviar notificación por WhatsApp (si está habilitado)

## ✅ Compilación Exitosa

```bash
> npm run build
✓ Compilación sin errores
✓ Todos los tipos correctos
✓ dist/ generado correctamente
```

## 🎯 Próximos Pasos (Frontend)

Mañana se desarrollará el frontend mobile con:
- **Framework**: Ionic + Angular
- **Características**:
  - Login/Registro
  - Vista de citas por rol
  - Selección múltiple de servicios
  - Calendario de disponibilidad
  - Resumen de ganancias para técnicos
  - Panel de administración

## 📝 Notas Importantes

1. **Seguridad**: Cambiar JWT_SECRET en producción
2. **Supabase**: Configurar las credenciales correctas
3. **Twilio**: Configurar cuenta para habilitar WhatsApp (opcional)
4. **RLS**: Implementar Row Level Security en Supabase para mayor seguridad
5. **Migraciones**: Ejecutar el schema SQL en Supabase antes de usar

## 🎉 Backend Finalizado

El backend está 100% completo y listo para conectar con el frontend mobile que se desarrollará mañana.

**Fecha de Finalización**: 9 de Octubre, 2025

---

Desarrollado con ❤️ para Darwin Uñimas
