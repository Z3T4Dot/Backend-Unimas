# Instalación de Dependencias para Cron Jobs

Para habilitar los recordatorios automáticos por WhatsApp, necesitas instalar las siguientes dependencias:

```bash
# En el directorio Backend
cd Backend

# Instalar node-cron para scheduled tasks
npm install node-cron

# Instalar tipos para TypeScript
npm install -D @types/node-cron

# Instalar Twilio para WhatsApp (si no está instalado)
npm install twilio

# Instalar tipos de Twilio
npm install -D @types/twilio
```

## Configuración

Asegúrate de tener estas variables en tu archivo `.env`:

```env
# WhatsApp Configuration
WHATSAPP_ENABLED=true
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886

# Venezuela Configuration
DEFAULT_COUNTRY_CODE=+58
PHONE_VALIDATION_REGEX=^\\+58\\d{10}$

# Cron Configuration
REMINDER_CRON_ENABLED=true
REMINDER_CRON_SCHEDULE=0 9 * * *  # 9 AM todos los días
```

## Uso

Una vez instaladas las dependencias, el sistema enviará automáticamente recordatorios:
- Todos los días a las 9:00 AM
- A los clientes con citas programadas para el día siguiente
- Solo a citas con estado SCHEDULED
