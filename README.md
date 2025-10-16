# 💅 Darwin Uñimas - Backend API

Sistema de gestión de citas para salón de belleza especializado en servicios de manicura y quiropedia.

## 🌟 Características

- ✅ **Autenticación JWT** con 3 roles (Admin, Técnico, Cliente)
- ✅ **Sistema de servicios** con categorías, precios y duraciones
- ✅ **Gestión de citas** con múltiples servicios por cita
- ✅ **Cálculo automático** de precio y duración total
- ✅ **Disponibilidad dinámica** de técnicos
- ✅ **Recordatorios WhatsApp** via Twilio
- ✅ **Resumen de ganancias** diario por técnico
- ✅ **Base de datos Supabase** (PostgreSQL)
- ✅ **TypeScript** para seguridad de tipos
- ✅ **Validación de datos** con Zod
- ✅ **Arquitectura limpia** (Repository Pattern)

## 🚀 Inicio Rápido

### 1. Instalación

```bash
# Clonar repositorio
cd Backend

# Instalar dependencias
npm install
```

### 2. Configuración

Crea un archivo `.env` en la raíz:

```env
# Server
PORT=3000
NODE_ENV=development

# Supabase
SUPABASE_URL=https://tu-proyecto.supabase.co
SUPABASE_KEY=tu_supabase_anon_key

# JWT
JWT_SECRET=tu_secret_muy_seguro

# CORS
CORS_ORIGIN=*

# WhatsApp (Opcional)
WHATSAPP_ENABLED=false
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886

# Country
DEFAULT_COUNTRY_CODE=+58
PHONE_VALIDATION_REGEX=^\\+58\\d{10}$
```

### 3. Base de Datos

1. Crea un proyecto en [Supabase](https://supabase.com)
2. Ejecuta el SQL del archivo [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md)
3. Los datos de ejemplo están incluidos en el schema

### 4. Ejecutar

```bash
# Desarrollo (con auto-reload)
npm run dev

# Compilar
npm run build

# Producción
npm start
```

El servidor estará disponible en `http://localhost:3000`

## 📚 Documentación

- **[QUICK_START.md](QUICK_START.md)** - Guía de inicio rápido paso a paso
- **[API_REFERENCE.md](API_REFERENCE.md)** - Referencia completa de endpoints
- **[DATABASE_SCHEMA.md](DATABASE_SCHEMA.md)** - Schema de base de datos
- **[BACKEND_COMPLETE.md](BACKEND_COMPLETE.md)** - Resumen técnico completo

## 🔌 Endpoints Principales

### Autenticación
- `POST /api/users/register` - Registrar usuario
- `POST /api/users/login` - Iniciar sesión

### Citas
- `POST /api/appointments` - Crear cita con múltiples servicios
- `GET /api/appointments` - Listar citas (filtradas por rol)
- `DELETE /api/appointments/:id` - Cancelar cita

### Servicios
- `GET /api/services/categories` - Listar categorías
- `GET /api/services` - Listar servicios
- `POST /api/services/assign-multiple` - Asignar servicios a técnico

### Utilidades
- `GET /health` - Health check del servidor

Ver [API_REFERENCE.md](API_REFERENCE.md) para la lista completa.

## 📊 Modelo de Datos

### Usuarios
- Admins: Control total
- Técnicos: Ver sus citas y clientes
- Clientes: Ver solo sus citas

### Servicios
- **Manicurista**: 9 servicios ($10-$30, 20-150 min)
- **Quiropedista**: 3 servicios ($5-$15, 15-60 min)

### Citas
- Múltiples servicios por cita
- Precio y duración calculados automáticamente
- Estados: SCHEDULED, COMPLETED, CANCELLED
- Tiempo liberado al cancelar

## 🏗️ Arquitectura

```
src/
├── app.ts                  # Express app
├── types/                  # TypeScript interfaces
├── dto/                    # Data Transfer Objects + Validation
├── repositories/           # Data access layer
├── services/               # Business logic
├── controllers/            # HTTP handlers
├── routes/                 # API routes
├── middleware/             # Auth, validation, errors
└── utils/                  # Helpers
```

**Patrón:** Controller → Service → Repository → Database

## 🔐 Seguridad

- ✅ JWT tokens (7 días de validez)
- ✅ Bcrypt para contraseñas
- ✅ Helmet para headers seguros
- ✅ CORS configurado
- ✅ Rate limiting (100 req/15min)
- ✅ Validación de datos con Zod
- ✅ Control de acceso por roles

## 🧪 Ejemplo de Uso

### Crear una cita con múltiples servicios

```bash
# 1. Login
curl -X POST http://localhost:3000/api/users/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@darwin.com","password":"Admin123!"}'

# 2. Crear cita (usando el token del login)
curl -X POST http://localhost:3000/api/appointments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TU_TOKEN" \
  -d '{
    "client_id": "uuid_cliente",
    "technician_id": "uuid_tecnico",
    "date": "2025-10-15",
    "start_time": "10:00",
    "service_ids": ["uuid_manicura", "uuid_pedicura"],
    "notes": "Cliente prefiere esmalte rojo"
  }'
```

El sistema automáticamente:
- ✅ Valida que los servicios existan
- ✅ Verifica que el técnico ofrezca esos servicios
- ✅ Calcula duración total (30 + 45 = 75 minutos)
- ✅ Calcula precio total ($10 + $10 = $20)
- ✅ Verifica disponibilidad del técnico
- ✅ Crea la cita con end_time calculado (10:00 + 75min = 11:15)

## 🛠️ Stack Tecnológico

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Lenguaje**: TypeScript
- **Base de datos**: Supabase (PostgreSQL)
- **Validación**: Zod
- **Autenticación**: JWT + Bcrypt
- **WhatsApp**: Twilio (opcional)

## 📦 Scripts NPM

```bash
npm run dev      # Desarrollo con ts-node-dev
npm run build    # Compilar TypeScript
npm start        # Ejecutar build compilado
```

## 🌐 Variables de Entorno

| Variable | Descripción | Requerido |
|----------|-------------|-----------|
| `PORT` | Puerto del servidor | No (3000) |
| `SUPABASE_URL` | URL de Supabase | Sí |
| `SUPABASE_KEY` | Anon key de Supabase | Sí |
| `JWT_SECRET` | Secret para JWT | Sí |
| `CORS_ORIGIN` | Origen CORS permitido | No (*) |
| `WHATSAPP_ENABLED` | Habilitar WhatsApp | No (false) |
| `TWILIO_ACCOUNT_SID` | SID de Twilio | Si WhatsApp habilitado |
| `TWILIO_AUTH_TOKEN` | Token de Twilio | Si WhatsApp habilitado |
| `DEFAULT_COUNTRY_CODE` | Código de país | No (+58) |

## 🐛 Solución de Problemas

### El servidor no inicia
- Verifica que el archivo `.env` existe
- Verifica las credenciales de Supabase
- Verifica que el puerto 3000 esté libre

### Error de compilación TypeScript
```bash
# Limpia y reinstala
rm -rf node_modules dist
npm install
npm run build
```

### Error de conexión a Supabase
- Verifica que la URL y KEY sean correctas
- Verifica que el proyecto Supabase esté activo
- Verifica que hayas ejecutado el schema SQL

## 📝 Próximos Pasos

- [ ] Frontend Mobile (Ionic + Angular)
- [ ] Sistema de notificaciones push
- [ ] Dashboard de analytics
- [ ] Reportes de ganancias mensuales
- [ ] Integración con sistema de pagos

## 👥 Roles y Permisos

| Acción | Admin | Técnico | Cliente |
|--------|-------|---------|---------|
| Crear servicios | ✅ | ❌ | ❌ |
| Asignar servicios a técnico | ✅ | ❌ | ❌ |
| Crear citas | ✅ | ✅ | ✅ |
| Ver todas las citas | ✅ | ❌ | ❌ |
| Ver sus propias citas | ✅ | ✅ | ✅ |
| Cancelar cualquier cita | ✅ | ❌ | ❌ |
| Cancelar sus citas | ✅ | ✅ | ✅ |
| Crear usuarios | ✅ | ✅ (solo clientes) | ❌ |
| Ver resumen de ganancias | ✅ | ✅ (propio) | ❌ |

## 📄 Licencia

Desarrollado para Darwin Uñimas - 2025

## 🤝 Soporte

Para problemas o preguntas:
1. Revisa [QUICK_START.md](QUICK_START.md)
2. Revisa [API_REFERENCE.md](API_REFERENCE.md)
3. Verifica los logs del servidor

---

**Estado**: ✅ Backend Completado
**Fecha**: 9 de Octubre, 2025
**Próximo**: Frontend Mobile con Ionic/Angular

¡Listo para producción! 🚀
