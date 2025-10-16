// src/services/reminder.service.ts
import { AppointmentRepository } from '../repositories/appointment.repository';
import { WhatsAppService } from './whatsapp.service';
import { AppointmentStatus } from '../types/appointment.types';

export class ReminderService {
  private appointmentRepository: AppointmentRepository;
  private whatsappService: WhatsAppService;

  constructor() {
    this.appointmentRepository = new AppointmentRepository();
    this.whatsappService = new WhatsAppService();
  }

  /**
   * Send reminders for tomorrow's appointments
   * This should be called by a cron job daily at 9 AM
   */
  async sendTomorrowReminders(): Promise<{ sent: number; failed: number; skipped: number }> {
    console.log('🔔 Starting automatic reminder process...');

    // Check if WhatsApp is enabled
    if (!this.whatsappService.isEnabled()) {
      console.log('⚠️  WhatsApp is disabled. Skipping reminders.');
      return { sent: 0, failed: 0, skipped: 0 };
    }

    // Calculate tomorrow's date
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0]; // YYYY-MM-DD

    console.log(`📅 Looking for appointments on: ${tomorrowStr}`);

    try {
      // Get all scheduled appointments for tomorrow
      const appointments = await this.appointmentRepository.findAll({
        date: tomorrowStr,
        status: AppointmentStatus.SCHEDULED,
      });

      console.log(`📋 Found ${appointments.length} scheduled appointments for tomorrow`);

      let sent = 0;
      let failed = 0;
      let skipped = 0;

      // Send reminder for each appointment
      for (const appointment of appointments) {
        try {
          // Skip if no phone number
          if (!appointment.client_phone) {
            console.log(`⏭️  Skipping appointment ${appointment.id} - No phone number`);
            skipped++;
            continue;
          }

          // Format date
          const date = new Date(appointment.date);
          const formattedDate = date.toLocaleDateString('es-ES', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          });

          // Get service names
          const serviceNames = appointment.services?.map(s => s.name) || [];

          if (serviceNames.length === 0) {
            console.log(`⏭️  Skipping appointment ${appointment.id} - No services`);
            skipped++;
            continue;
          }

          // Send WhatsApp reminder
          const wasSent = await this.whatsappService.sendAppointmentReminder(
            appointment.client_phone,
            appointment.client_name,
            formattedDate,
            appointment.start_time,
            appointment.technician_name,
            serviceNames
          );

          if (wasSent) {
            console.log(`✅ Reminder sent to ${appointment.client_name} (${appointment.client_phone})`);
            sent++;
          } else {
            console.log(`❌ Failed to send reminder to ${appointment.client_name}`);
            failed++;
          }

          // Add delay between messages to avoid rate limiting
          await this.delay(1000); // 1 second delay

        } catch (error: any) {
          console.error(`❌ Error sending reminder for appointment ${appointment.id}:`, error.message);
          failed++;
        }
      }

      console.log(`\n📊 Reminder Summary:`);
      console.log(`   ✅ Sent: ${sent}`);
      console.log(`   ❌ Failed: ${failed}`);
      console.log(`   ⏭️  Skipped: ${skipped}`);
      console.log(`   📱 Total: ${appointments.length}\n`);

      return { sent, failed, skipped };

    } catch (error: any) {
      console.error('❌ Error in reminder process:', error.message);
      throw error;
    }
  }

  /**
   * Send reminders for a specific date
   */
  async sendRemindersForDate(date: string): Promise<{ sent: number; failed: number; skipped: number }> {
    console.log(`🔔 Sending reminders for date: ${date}`);

    if (!this.whatsappService.isEnabled()) {
      console.log('⚠️  WhatsApp is disabled. Skipping reminders.');
      return { sent: 0, failed: 0, skipped: 0 };
    }

    try {
      const appointments = await this.appointmentRepository.findAll({
        date,
        status: AppointmentStatus.SCHEDULED,
      });

      console.log(`📋 Found ${appointments.length} scheduled appointments`);

      let sent = 0;
      let failed = 0;
      let skipped = 0;

      for (const appointment of appointments) {
        try {
          if (!appointment.client_phone) {
            skipped++;
            continue;
          }

          const appointmentDate = new Date(appointment.date);
          const formattedDate = appointmentDate.toLocaleDateString('es-ES', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          });

          const serviceNames = appointment.services?.map(s => s.name) || [];

          if (serviceNames.length === 0) {
            skipped++;
            continue;
          }

          const wasSent = await this.whatsappService.sendAppointmentReminder(
            appointment.client_phone,
            appointment.client_name,
            formattedDate,
            appointment.start_time,
            appointment.technician_name,
            serviceNames
          );

          if (wasSent) {
            sent++;
          } else {
            failed++;
          }

          await this.delay(1000);

        } catch (error: any) {
          console.error(`❌ Error sending reminder:`, error.message);
          failed++;
        }
      }

      console.log(`📊 Summary: Sent: ${sent}, Failed: ${failed}, Skipped: ${skipped}`);

      return { sent, failed, skipped };

    } catch (error: any) {
      console.error('❌ Error in reminder process:', error.message);
      throw error;
    }
  }

  /**
   * Utility function to add delay
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
