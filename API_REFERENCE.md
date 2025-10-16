# Referencia Completa de API

## 🔐 Autenticación

Todos los endpoints (excepto register y login) requieren el header:
```
Authorization: Bearer {token_jwt}
```

---

## 👤 USUARIOS - `/api/users`

### 1. Registrar Usuario
```http
POST /api/users/register
Content-Type: application/json
```

**Body:**
```json
{
  "name": "Juan Pérez",
  "email": "juan@example.com",
  "password": "Password123!",
  "role": "CLIENT",
  "phone": "+584241234567"
}
```

**Roles válidos:** `ADMIN`, `TECHNICIAN`, `CLIENT`

**Respuesta (201):**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": "uuid",
      "name": "Juan Pérez",
      "email": "juan@example.com",
      "role": "CLIENT",
      "phone": "+584241234567"
    },
    "token": "jwt_token_aqui"
  }
}
```

---

### 2. Iniciar Sesión
```http
POST /api/users/login
Content-Type: application/json
```

**Body:**
```json
{
  "email": "juan@example.com",
  "password": "Password123!"
}
```

**Respuesta (200):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "uuid",
      "name": "Juan Pérez",
      "email": "juan@example.com",
      "role": "CLIENT"
    },
    "token": "jwt_token_aqui"
  }
}
```

---

### 3. Obtener Perfil Actual
```http
GET /api/users/me
Authorization: Bearer {token}
```

**Respuesta (200):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Juan Pérez",
    "email": "juan@example.com",
    "role": "CLIENT",
    "phone": "+584241234567",
    "created_at": "2025-10-09T10:00:00Z"
  }
}
```

---

### 4. Listar Usuarios
```http
GET /api/users
Authorization: Bearer {token}
```

**Permisos:** ADMIN ve todos, TECHNICIAN ve clientes

**Respuesta (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "Juan Pérez",
      "email": "juan@example.com",
      "role": "CLIENT",
      "phone": "+584241234567"
    }
  ]
}
```

---

### 5. Obtener Usuario por ID
```http
GET /api/users/{userId}
Authorization: Bearer {token}
```

**Respuesta (200):** (igual que perfil)

---

### 6. Actualizar Usuario
```http
PUT /api/users/{userId}
Authorization: Bearer {token}
Content-Type: application/json
```

**Body (todos opcionales):**
```json
{
  "name": "Juan Carlos Pérez",
  "phone": "+584249876543",
  "password": "NewPassword123!"
}
```

**Respuesta (200):**
```json
{
  "success": true,
  "message": "User updated successfully",
  "data": {
    "id": "uuid",
    "name": "Juan Carlos Pérez",
    "email": "juan@example.com",
    "role": "CLIENT",
    "phone": "+584249876543"
  }
}
```

---

### 7. Eliminar Usuario
```http
DELETE /api/users/{userId}
Authorization: Bearer {token}
```

**Permisos:** Solo ADMIN

**Respuesta (200):**
```json
{
  "success": true,
  "message": "User deleted successfully",
  "data": null
}
```

---

## 📅 CITAS - `/api/appointments`

### 1. Crear Cita
```http
POST /api/appointments
Authorization: Bearer {token}
Content-Type: application/json
```

**Body:**
```json
{
  "client_id": "uuid_cliente",
  "technician_id": "uuid_tecnico",
  "date": "2025-10-15",
  "start_time": "10:00",
  "service_ids": [
    "uuid_servicio_1",
    "uuid_servicio_2"
  ],
  "notes": "Cliente prefiere esmalte rojo"
}
```

**Validaciones automáticas:**
- ✅ Servicios existen
- ✅ Técnico ofrece todos los servicios
- ✅ Técnico está disponible en esa fecha/hora
- ✅ Calcula duración total y precio total automáticamente

**Respuesta (201):**
```json
{
  "success": true,
  "message": "Appointment created successfully",
  "data": {
    "id": "uuid",
    "client_id": "uuid",
    "client_name": "Juan Pérez",
    "client_email": "juan@example.com",
    "client_phone": "+584241234567",
    "technician_id": "uuid",
    "technician_name": "María González",
    "date": "2025-10-15T00:00:00Z",
    "start_time": "10:00",
    "end_time": "12:00",
    "status": "SCHEDULED",
    "notes": "Cliente prefiere esmalte rojo",
    "services": [
      {
        "id": "uuid",
        "name": "Manicura",
        "price_at_booking": 10.00,
        "duration_at_booking": 30
      },
      {
        "id": "uuid",
        "name": "Pedicura",
        "price_at_booking": 10.00,
        "duration_at_booking": 45
      }
    ],
    "total_amount": 20.00,
    "total_duration": 75,
    "created_at": "2025-10-09T10:00:00Z"
  }
}
```

---

### 2. Listar Citas
```http
GET /api/appointments
GET /api/appointments?date=2025-10-15
GET /api/appointments?status=SCHEDULED
GET /api/appointments?technician_id=uuid
GET /api/appointments?client_id=uuid
Authorization: Bearer {token}
```

**Query Parameters (todos opcionales):**
- `date` - Filtrar por fecha (YYYY-MM-DD)
- `status` - Filtrar por estado (SCHEDULED, COMPLETED, CANCELLED)
- `technician_id` - Filtrar por técnico
- `client_id` - Filtrar por cliente

**Filtros automáticos por rol:**
- ADMIN: Ve todas las citas
- TECHNICIAN: Solo sus citas
- CLIENT: Solo sus citas

**Respuesta (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "client_name": "Juan Pérez",
      "technician_name": "María González",
      "date": "2025-10-15T00:00:00Z",
      "start_time": "10:00",
      "end_time": "12:00",
      "status": "SCHEDULED",
      "services": [...],
      "total_amount": 20.00,
      "total_duration": 75
    }
  ]
}
```

---

### 3. Obtener Cita por ID
```http
GET /api/appointments/{appointmentId}
Authorization: Bearer {token}
```

**Respuesta (200):** (igual que crear cita)

---

### 4. Actualizar Cita
```http
PUT /api/appointments/{appointmentId}
Authorization: Bearer {token}
Content-Type: application/json
```

**Body (todos opcionales):**
```json
{
  "date": "2025-10-16",
  "start_time": "14:00",
  "status": "COMPLETED",
  "notes": "Cliente muy satisfecho"
}
```

**Notas:**
- Si cambias `date` o `start_time`, se verifica disponibilidad automáticamente
- `end_time` se recalcula automáticamente según los servicios
- No se pueden modificar los servicios después de crear la cita

**Respuesta (200):** (cita actualizada completa)

---

### 5. Cancelar Cita
```http
DELETE /api/appointments/{appointmentId}
Authorization: Bearer {token}
Content-Type: application/json
```

**Body:**
```json
{
  "cancellation_reason": "Cliente tuvo una emergencia"
}
```

**Efectos:**
- ✅ Cita marcada como CANCELLED
- ✅ Tiempo liberado automáticamente
- ✅ Se registra quién canceló y cuándo
- ✅ Se envía notificación WhatsApp (si está habilitado)

**Respuesta (200):**
```json
{
  "success": true,
  "message": "Appointment cancelled successfully",
  "data": {
    "id": "uuid",
    "status": "CANCELLED",
    "cancelled_at": "2025-10-09T10:30:00Z",
    "cancelled_by": "uuid_usuario",
    "cancellation_reason": "Cliente tuvo una emergencia"
  }
}
```

---

### 6. Ver Disponibilidad de Técnico
```http
GET /api/appointments/technician/{technicianId}/availability?date=2025-10-15
Authorization: Bearer {token}
```

**Query Parameters:**
- `date` - Fecha a consultar (YYYY-MM-DD)

**Respuesta (200):**
```json
{
  "success": true,
  "data": {
    "technician_id": "uuid",
    "technician_name": "María González",
    "date": "2025-10-15",
    "schedule": {
      "start_time": "08:00",
      "end_time": "18:00"
    },
    "busy_slots": [
      {
        "start_time": "10:00",
        "end_time": "12:00",
        "appointment_id": "uuid"
      }
    ],
    "available_slots": [
      {
        "start_time": "08:00",
        "end_time": "10:00"
      },
      {
        "start_time": "12:00",
        "end_time": "18:00"
      }
    ]
  }
}
```

---

### 7. Resumen Diario de Técnico
```http
GET /api/appointments/technician/{technicianId}/summary?date=2025-10-15
Authorization: Bearer {token}
```

**Query Parameters:**
- `date` - Fecha del resumen (YYYY-MM-DD)

**Respuesta (200):**
```json
{
  "success": true,
  "data": {
    "technician_id": "uuid",
    "technician_name": "María González",
    "date": "2025-10-15T00:00:00Z",
    "total_appointments": 5,
    "completed_appointments": 3,
    "cancelled_appointments": 1,
    "scheduled_appointments": 1,
    "total_earnings": 65.00,
    "appointments": [
      {
        "id": "uuid",
        "client_name": "Juan Pérez",
        "start_time": "10:00",
        "end_time": "12:00",
        "status": "COMPLETED",
        "services": [...],
        "total_amount": 20.00
      }
    ]
  }
}
```

---

## 💅 SERVICIOS - `/api/services`

### 1. Crear Categoría
```http
POST /api/services/categories
Authorization: Bearer {token}
Content-Type: application/json
```

**Permisos:** Solo ADMIN

**Body:**
```json
{
  "name": "Manicurista",
  "description": "Servicios de manicura y uñas",
  "icon": "nail-polish",
  "color": "#E91E63"
}
```

**Respuesta (201):**
```json
{
  "success": true,
  "message": "Category created successfully",
  "data": {
    "id": "uuid",
    "name": "Manicurista",
    "description": "Servicios de manicura y uñas",
    "icon": "nail-polish",
    "color": "#E91E63",
    "created_at": "2025-10-09T10:00:00Z"
  }
}
```

---

### 2. Listar Categorías
```http
GET /api/services/categories
Authorization: Bearer {token}
```

**Respuesta (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "Manicurista",
      "description": "Servicios de manicura y uñas",
      "icon": "nail-polish",
      "color": "#E91E63"
    }
  ]
}
```

---

### 3. Obtener Categoría por ID
```http
GET /api/services/categories/{categoryId}
Authorization: Bearer {token}
```

---

### 4. Actualizar Categoría
```http
PUT /api/services/categories/{categoryId}
Authorization: Bearer {token}
Content-Type: application/json
```

**Permisos:** Solo ADMIN

**Body (todos opcionales):**
```json
{
  "name": "Manicurista Profesional",
  "description": "Nueva descripción",
  "color": "#FF5722"
}
```

---

### 5. Eliminar Categoría
```http
DELETE /api/services/categories/{categoryId}
Authorization: Bearer {token}
```

**Permisos:** Solo ADMIN

---

### 6. Crear Servicio
```http
POST /api/services
Authorization: Bearer {token}
Content-Type: application/json
```

**Permisos:** Solo ADMIN

**Body:**
```json
{
  "category_id": "uuid",
  "name": "Manicura Francesa",
  "description": "Manicura estilo francés",
  "price": 15.00,
  "duration_minutes": 45,
  "is_active": true,
  "requires_consultation": false
}
```

**Respuesta (201):**
```json
{
  "success": true,
  "message": "Service created successfully",
  "data": {
    "id": "uuid",
    "category_id": "uuid",
    "name": "Manicura Francesa",
    "description": "Manicura estilo francés",
    "price": 15.00,
    "duration_minutes": 45,
    "is_active": true,
    "requires_consultation": false,
    "created_at": "2025-10-09T10:00:00Z"
  }
}
```

---

### 7. Listar Servicios
```http
GET /api/services
GET /api/services?category_id=uuid
GET /api/services?is_active=true
Authorization: Bearer {token}
```

**Query Parameters (opcionales):**
- `category_id` - Filtrar por categoría
- `is_active` - Filtrar por activos/inactivos (true/false)

**Respuesta (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "category_id": "uuid",
      "category_name": "Manicurista",
      "name": "Manicura Francesa",
      "description": "Manicura estilo francés",
      "price": 15.00,
      "duration_minutes": 45,
      "is_active": true,
      "requires_consultation": false
    }
  ]
}
```

---

### 8. Obtener Servicio por ID
```http
GET /api/services/{serviceId}
Authorization: Bearer {token}
```

---

### 9. Actualizar Servicio
```http
PUT /api/services/{serviceId}
Authorization: Bearer {token}
Content-Type: application/json
```

**Permisos:** Solo ADMIN

**Body (todos opcionales):**
```json
{
  "name": "Manicura Francesa Premium",
  "price": 18.00,
  "duration_minutes": 60,
  "is_active": true
}
```

---

### 10. Eliminar Servicio
```http
DELETE /api/services/{serviceId}
Authorization: Bearer {token}
```

**Permisos:** Solo ADMIN

---

### 11. Asignar Múltiples Servicios a Técnico
```http
POST /api/services/assign-multiple
Authorization: Bearer {token}
Content-Type: application/json
```

**Permisos:** Solo ADMIN

**Body:**
```json
{
  "technician_id": "uuid_tecnico",
  "service_ids": [
    "uuid_servicio_1",
    "uuid_servicio_2",
    "uuid_servicio_3"
  ]
}
```

**Respuesta (200):**
```json
{
  "success": true,
  "message": "Services assigned successfully",
  "data": null
}
```

---

### 12. Obtener Servicios de un Técnico
```http
GET /api/services/technician/{technicianId}
Authorization: Bearer {token}
```

**Respuesta (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "Manicura",
      "price": 10.00,
      "duration_minutes": 30,
      "category_name": "Manicurista"
    },
    {
      "id": "uuid",
      "name": "Pedicura",
      "price": 10.00,
      "duration_minutes": 45,
      "category_name": "Manicurista"
    }
  ]
}
```

---

## 🏥 HEALTH CHECK

### 1. Verificar Estado del Servidor
```http
GET /health
```

**No requiere autenticación**

**Respuesta (200):**
```json
{
  "success": true,
  "message": "Server is healthy",
  "timestamp": "2025-10-09T10:00:00Z"
}
```

---

## ❌ CÓDIGOS DE ERROR

### 400 - Bad Request
```json
{
  "success": false,
  "error": "Validation error",
  "details": [
    {
      "field": "email",
      "message": "Invalid email format"
    }
  ]
}
```

### 401 - Unauthorized
```json
{
  "success": false,
  "error": "No token provided"
}
```

### 403 - Forbidden
```json
{
  "success": false,
  "error": "Access denied. Admin role required."
}
```

### 404 - Not Found
```json
{
  "success": false,
  "error": "User not found"
}
```

### 409 - Conflict
```json
{
  "success": false,
  "error": "Email already exists"
}
```

### 500 - Internal Server Error
```json
{
  "success": false,
  "error": "Internal server error",
  "message": "Error details..."
}
```

---

## 📝 NOTAS IMPORTANTES

1. **Fechas**: Siempre en formato `YYYY-MM-DD`
2. **Horas**: Siempre en formato `HH:mm` (24 horas)
3. **Teléfonos**: Con código de país `+58` para Venezuela
4. **UUIDs**: Todos los IDs son UUID v4
5. **Tokens JWT**: Válidos por 7 días
6. **Moneda**: Todos los precios en USD

---

## 🔒 PERMISOS POR ROL

| Endpoint | ADMIN | TECHNICIAN | CLIENT |
|----------|-------|------------|--------|
| Crear usuario | ✅ | ✅ (solo CLIENT) | ❌ |
| Ver todos los usuarios | ✅ | ✅ (solo CLIENT) | ❌ |
| Crear categoría/servicio | ✅ | ❌ | ❌ |
| Asignar servicios | ✅ | ❌ | ❌ |
| Crear cita | ✅ | ✅ | ✅ |
| Ver todas las citas | ✅ | ❌ | ❌ |
| Ver sus citas | ✅ | ✅ | ✅ |
| Cancelar cita | ✅ | ✅ (propias) | ✅ (propias) |
| Ver disponibilidad | ✅ | ✅ | ✅ |
| Ver resumen diario | ✅ | ✅ (propio) | ❌ |

---

¡API completa y lista para usar! 🚀
