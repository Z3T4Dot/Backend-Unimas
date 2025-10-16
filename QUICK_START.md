# Guía de Inicio Rápido

## 🚀 Pasos para Iniciar el Backend

### 1. Configurar Supabase

1. Ve a [supabase.com](https://supabase.com) y crea un proyecto
2. En el SQL Editor, ejecuta el contenido de `DATABASE_SCHEMA.md` paso a paso
3. Anota tu **URL de Supabase** y **anon key**

### 2. Configurar Variables de Entorno

Crea un archivo `.env` en la raíz del proyecto:

```env
# Server
PORT=3000
NODE_ENV=development

# Supabase - REEMPLAZA CON TUS VALORES
SUPABASE_URL=https://tu-proyecto.supabase.co
SUPABASE_KEY=tu_supabase_anon_key_aqui

# JWT - REEMPLAZA CON UN SECRET SEGURO
JWT_SECRET=cambiar_esto_por_un_secret_muy_seguro_y_largo

# CORS
CORS_ORIGIN=*

# WhatsApp (Opcional - dejar disabled por ahora)
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
WHATSAPP_ENABLED=false

# Country
DEFAULT_COUNTRY_CODE=+58
PHONE_VALIDATION_REGEX=^\\+58\\d{10}$
```

### 3. Instalar y Ejecutar

```bash
# Instalar dependencias (si no lo has hecho)
npm install

# Compilar TypeScript
npm run build

# Iniciar en modo desarrollo
npm run dev
```

### 4. Probar que Funciona

Abre tu navegador o Postman y visita:

```
http://localhost:3000/health
```

Deberías ver:
```json
{
  "success": true,
  "message": "Server is healthy",
  "timestamp": "2025-10-09T..."
}
```

## 📝 Crear el Primer Usuario Admin

### Usando cURL:

```bash
curl -X POST http://localhost:3000/api/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin Principal",
    "email": "admin@darwin.com",
    "password": "Admin123!",
    "role": "ADMIN",
    "phone": "+584241234567"
  }'
```

### Usando Postman:

1. Método: `POST`
2. URL: `http://localhost:3000/api/users/register`
3. Headers: `Content-Type: application/json`
4. Body (raw JSON):
```json
{
  "name": "Admin Principal",
  "email": "admin@darwin.com",
  "password": "Admin123!",
  "role": "ADMIN",
  "phone": "+584241234567"
}
```

## 🔑 Iniciar Sesión

```bash
curl -X POST http://localhost:3000/api/users/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@darwin.com",
    "password": "Admin123!"
  }'
```

Recibirás un token JWT que debes usar en las siguientes peticiones.

## 📋 Insertar Datos de Ejemplo

### 1. Crear Categorías de Servicios

Ve a Supabase SQL Editor y ejecuta:

```sql
INSERT INTO service_categories (name, description, icon, color) VALUES
('Manicurista', 'Servicios de manicura, pedicura y uñas esculpidas', 'nail-polish', '#E91E63'),
('Quiropedista', 'Servicios podológicos y tratamiento de pies', 'foot', '#2196F3');
```

### 2. Insertar Servicios de Manicurista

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

### 3. Insertar Servicios de Quiropedista

```sql
INSERT INTO services (category_id, name, description, price, duration_minutes, is_active, requires_consultation) VALUES
((SELECT id FROM service_categories WHERE name = 'Quiropedista'), 'Consulta', 'Consulta podológica inicial', 5.00, 15, true, false),
((SELECT id FROM service_categories WHERE name = 'Quiropedista'), 'Profilaxis podal', 'Limpieza y cuidado general del pie', 15.00, 60, true, false),
((SELECT id FROM service_categories WHERE name = 'Quiropedista'), 'Patologías', 'Tratamiento de patologías podales', 0.00, 30, true, true);
```

## 🧪 Probar Endpoints Principales

### Listar Categorías
```bash
curl http://localhost:3000/api/services/categories \
  -H "Authorization: Bearer TU_TOKEN_JWT"
```

### Listar Servicios
```bash
curl http://localhost:3000/api/services \
  -H "Authorization: Bearer TU_TOKEN_JWT"
```

### Crear un Técnico
```bash
curl -X POST http://localhost:3000/api/users/register \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TU_TOKEN_JWT" \
  -d '{
    "name": "María González",
    "email": "maria@darwin.com",
    "password": "Maria123!",
    "role": "TECHNICIAN",
    "phone": "+584247654321"
  }'
```

### Asignar Servicios a un Técnico
```bash
curl -X POST http://localhost:3000/api/services/assign-multiple \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TU_TOKEN_JWT" \
  -d '{
    "technician_id": "UUID_DEL_TECNICO",
    "service_ids": ["UUID_SERVICIO_1", "UUID_SERVICIO_2"]
  }'
```

### Crear una Cita
```bash
curl -X POST http://localhost:3000/api/appointments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TU_TOKEN_JWT" \
  -d '{
    "client_id": "UUID_CLIENTE",
    "technician_id": "UUID_TECNICO",
    "date": "2025-10-15",
    "start_time": "10:00",
    "service_ids": ["UUID_SERVICIO_1", "UUID_SERVICIO_2"],
    "notes": "Cliente prefiere esmalte rojo"
  }'
```

## 🎯 Comandos Útiles

```bash
# Modo desarrollo con auto-reload
npm run dev

# Compilar TypeScript
npm run build

# Ejecutar en producción
npm start

# Ver logs del servidor
# Los logs aparecen en la consola donde ejecutaste npm run dev
```

## ⚠️ Solución de Problemas

### Error: "Cannot find module @supabase/supabase-js"
```bash
npm install
```

### Error: "SUPABASE_URL is required"
- Verifica que el archivo `.env` existe en la raíz del proyecto
- Verifica que las variables estén correctamente configuradas

### Error de conexión a Supabase
- Verifica que la URL y KEY sean correctas
- Verifica que el proyecto Supabase esté activo

### Puerto 3000 ya en uso
Cambia el PORT en `.env`:
```env
PORT=3001
```

## 📱 Próximo Paso

Una vez que el backend esté funcionando correctamente, proceder con el desarrollo del frontend mobile en Ionic/Angular.

## 🆘 Soporte

Si encuentras algún problema, revisa:
1. Los logs del servidor en la consola
2. Las credenciales de Supabase
3. Que todos los pasos del `DATABASE_SCHEMA.md` se hayan ejecutado

---

¡Backend listo para usar! 🚀
