import { BusinessValidationError } from './exceptions';

export class MaintenanceValidator {
  /**
   * Enforces that maintenance schedules have chronologically valid ranges.
   */
  validateDateRange(scheduledStart: Date, scheduledEnd: Date): void {
    if (scheduledEnd <= scheduledStart) {
      throw new BusinessValidationError(
        'The scheduled end date and time must be after the scheduled start date and time.'
      );
    }
  }

  /**
   * Enforces that a new maintenance event cannot be scheduled in the past.
   */
  validateNotPast(scheduledStart: Date): void {
    const now = new Date();
    // Allow a small 5-minute clock drift buffer
    const buffer = 5 * 60 * 1000;
    if (scheduledStart.getTime() < now.getTime() - buffer) {
      throw new BusinessValidationError('Scheduled maintenance cannot start in the past.');
    }
  }
}
