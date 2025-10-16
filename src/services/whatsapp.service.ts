// src/services/whatsapp.service.ts
import { Reminder } from '../types/appointment.types';

// Interface for WhatsApp message
interface WhatsAppMessage {
  to: string;
  body: string;
}

export class WhatsAppService {
  private twilioClient: any;
  private whatsappFrom: string;
  private enabled: boolean;
  private countryCode: string;

  constructor() {
    this.whatsappFrom = process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';
    this.enabled = process.env.WHATSAPP_ENABLED === 'true';
    this.countryCode = process.env.DEFAULT_COUNTRY_CODE || '+58';

    // Only initialize Twilio if enabled
    if (this.enabled) {
      try {
        // @ts-ignore - Twilio will be installed separately
        const twilio = require('twilio');
        this.twilioClient = twilio(
          process.env.TWILIO_ACCOUNT_SID,
          process.env.TWILIO_AUTH_TOKEN
        );
      } catch (error) {
        console.warn('⚠️  Twilio not installed or configured. WhatsApp features disabled.');
        this.enabled = false;
      }
    }
  }

  /**
   * Format phone number to WhatsApp format
   */
  private formatPhoneNumber(phone: string): string {
    // Remove any spaces or special characters
    let cleanPhone = phone.replace(/[\s\-\(\)]/g, '');

    // Add country code if not present
    if (!cleanPhone.startsWith('+')) {
      if (!cleanPhone.startsWith(this.countryCode.replace('+', ''))) {
        cleanPhone = this.countryCode + cleanPhone;
      } else {
        cleanPhone = '+' + cleanPhone;
      }
    }

    return `whatsapp:${cleanPhone}`;
  }

  /**
   * Validate Venezuelan phone number
   */
  validateVenezuelanPhone(phone: string): boolean {
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
    const regex = new RegExp(process.env.PHONE_VALIDATION_REGEX || '^\\+58\\d{10}$');

    if (cleanPhone.startsWith('+')) {
      return regex.test(cleanPhone);
    }

    return regex.test('+' + cleanPhone);
  }

  /**
   * Send WhatsApp message
   */
  async sendMessage(message: WhatsAppMessage): Promise<boolean> {
    if (!this.enabled) {
      console.log('📱 WhatsApp disabled. Would send:', message);
      return false;
    }

    try {
      const formattedPhone = this.formatPhoneNumber(message.to);

      await this.twilioClient.messages.create({
        from: this.whatsappFrom,
        to: formattedPhone,
        body: message.body,
      });

      console.log(`✅ WhatsApp sent to ${formattedPhone}`);
      return true;
    } catch (error: any) {
      console.error('❌ Error sending WhatsApp:', error.message);
      return false;
    }
  }

  /**
   * Send appointment reminder
   */
  async sendAppointmentReminder(
    clientPhone: string,
    clientName: string,
    appointmentDate: string,
    appointmentTime: string,
    technicianName: string,
    services: string[]
  ): Promise<boolean> {
    const servicesText = services.length > 1
      ? `servicios: ${services.join(', ')}`
      : `servicio: ${services[0]}`;

    const message = `
Hola ${clientName}! 👋

Te recordamos tu cita:

📅 Fecha: ${appointmentDate}
⏰ Hora: ${appointmentTime}
💅 ${servicesText}
👤 Con: ${technicianName}

¡Te esperamos!

Darwin Uñimas
    `.trim();

    return this.sendMessage({
      to: clientPhone,
      body: message,
    });
  }

  /**
   * Send appointment confirmation
   */
  async sendAppointmentConfirmation(
    clientPhone: string,
    clientName: string,
    appointmentDate: string,
    appointmentTime: string,
    services: string[],
    totalAmount: number
  ): Promise<boolean> {
    const servicesText = services.join('\n• ');

    const message = `
¡Hola ${clientName}! ✅

Tu cita ha sido confirmada:

📅 Fecha: ${appointmentDate}
⏰ Hora: ${appointmentTime}

Servicios:
• ${servicesText}

💰 Total: $${totalAmount.toFixed(2)}

¡Nos vemos pronto!

Darwin Uñimas
    `.trim();

    return this.sendMessage({
      to: clientPhone,
      body: message,
    });
  }

  /**
   * Send cancellation notification
   */
  async sendCancellationNotification(
    clientPhone: string,
    clientName: string,
    appointmentDate: string,
    appointmentTime: string,
    reason?: string
  ): Promise<boolean> {
    const reasonText = reason ? `\n\nMotivo: ${reason}` : '';

    const message = `
Hola ${clientName},

Tu cita ha sido cancelada:

📅 Fecha: ${appointmentDate}
⏰ Hora: ${appointmentTime}${reasonText}

Si deseas reagendar, contáctanos.

Darwin Uñimas
    `.trim();

    return this.sendMessage({
      to: clientPhone,
      body: message,
    });
  }

  /**
   * Send custom reminder from reminder object
   */
  async sendCustomReminder(reminder: Reminder, clientPhone: string): Promise<boolean> {
    return this.sendMessage({
      to: clientPhone,
      body: reminder.message,
    });
  }

  /**
   * Check if WhatsApp is enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }
}
