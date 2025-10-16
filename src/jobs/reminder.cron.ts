// src/jobs/reminder.cron.ts
import * as cron from 'node-cron';
import { ReminderService } from '../services/reminder.service';

const reminderService = new ReminderService();

// Cron schedule: 0 9 * * * = Every day at 9:00 AM
// Format: second minute hour day month weekday
// Examples:
// '0 9 * * *'   = 9:00 AM every day
// '0 10 * * *'  = 10:00 AM every day
// '*/5 * * * *' = Every 5 minutes (for testing)

const CRON_SCHEDULE = process.env.REMINDER_CRON_SCHEDULE || '0 9 * * *';
const CRON_ENABLED = process.env.REMINDER_CRON_ENABLED === 'true';

export function startReminderCron() {
  if (!CRON_ENABLED) {
    console.log('⚠️  Reminder cron job is DISABLED. Set REMINDER_CRON_ENABLED=true to enable.');
    return;
  }

  console.log(`🕐 Starting reminder cron job...`);
  console.log(`📅 Schedule: ${CRON_SCHEDULE} (9:00 AM daily)`);
  console.log(`✅ Cron job is ENABLED\n`);

  // Schedule the job
  const task = cron.schedule(CRON_SCHEDULE, async () => {
    console.log('\n' + '='.repeat(60));
    console.log('🔔 EXECUTING SCHEDULED REMINDER JOB');
    console.log('⏰ Current time:', new Date().toLocaleString('es-ES', { timeZone: 'America/Caracas' }));
    console.log('='.repeat(60) + '\n');

    try {
      const result = await reminderService.sendTomorrowReminders();

      console.log('\n' + '='.repeat(60));
      console.log('✅ REMINDER JOB COMPLETED SUCCESSFULLY');
      console.log(`📊 Results: ${result.sent} sent, ${result.failed} failed, ${result.skipped} skipped`);
      console.log('='.repeat(60) + '\n');

    } catch (error: any) {
      console.error('\n' + '='.repeat(60));
      console.error('❌ REMINDER JOB FAILED');
      console.error('Error:', error.message);
      console.error('='.repeat(60) + '\n');
    }
  }, {
    timezone: 'America/Caracas' // Venezuela timezone
  });

  // Log next execution times
  console.log('📋 Next 5 executions:');
  for (let i = 0; i < 5; i++) {
    const next = getNextExecutionTime(i);
    console.log(`   ${i + 1}. ${next.toLocaleString('es-ES', { timeZone: 'America/Caracas' })}`);
  }
  console.log('');

  return task;
}

/**
 * Stop the cron job
 */
export function stopReminderCron(task: cron.ScheduledTask) {
  if (task) {
    task.stop();
    console.log('🛑 Reminder cron job stopped');
  }
}

/**
 * Get next execution time (for display purposes)
 */
function getNextExecutionTime(daysAhead: number = 0): Date {
  const now = new Date();
  const next = new Date();

  // Set to 9 AM
  next.setHours(9, 0, 0, 0);

  // If it's past 9 AM today, schedule for tomorrow
  if (now.getHours() >= 9) {
    next.setDate(next.getDate() + 1);
  }

  // Add additional days if requested
  next.setDate(next.getDate() + daysAhead);

  return next;
}

/**
 * Manual trigger for testing (can be called from API endpoint)
 */
export async function triggerReminderManually() {
  console.log('🔔 MANUAL REMINDER TRIGGER');
  console.log('⏰ Current time:', new Date().toLocaleString('es-ES'));

  try {
    const result = await reminderService.sendTomorrowReminders();
    console.log('✅ Manual reminder completed:', result);
    return result;
  } catch (error: any) {
    console.error('❌ Manual reminder failed:', error.message);
    throw error;
  }
}
