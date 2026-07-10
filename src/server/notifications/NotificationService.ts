/* eslint-disable no-console */

export interface INotificationProvider {
  sendVerificationEmail(_email: string, _orgName: string, _token: string): Promise<void>;
  sendIncidentAlert(
    _email: string,
    _orgName: string,
    _title: string,
    _status: string,
    _severity: string
  ): Promise<void>;
  sendMaintenanceAlert(
    _email: string,
    _orgName: string,
    _title: string,
    _status: string,
    _start: Date,
    _end: Date
  ): Promise<void>;
}

export class ConsoleNotificationProvider implements INotificationProvider {
  async sendVerificationEmail(email: string, orgName: string, token: string): Promise<void> {
    const url = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/subscribe/verify?token=${token}`;
    console.log(`
==================================================
[EMAIL SEND MOCK: VERIFICATION]
To: ${email}
Subject: Verify your subscription to ${orgName}
Body: Click the link below to verify your double opt-in subscription:
${url}
==================================================
    `);
  }

  async sendIncidentAlert(
    email: string,
    orgName: string,
    title: string,
    status: string,
    severity: string
  ): Promise<void> {
    console.log(`
==================================================
[EMAIL SEND MOCK: ALERT]
To: ${email}
Subject: [${orgName} Status Update] - ${title}
Body: We have posted an update to an active incident:
- Incident: ${title}
- Current State: ${status}
- Severity: ${severity}
==================================================
    `);
  }

  async sendMaintenanceAlert(
    email: string,
    orgName: string,
    title: string,
    status: string,
    start: Date,
    end: Date
  ): Promise<void> {
    console.log(`
==================================================
[EMAIL SEND MOCK: MAINTENANCE]
To: ${email}
Subject: [${orgName} Maintenance Schedule] - ${title}
Body: System maintenance has been planned:
- Title: ${title}
- Status: ${status}
- Schedule: ${start.toLocaleString()} to ${end.toLocaleString()}
==================================================
    `);
  }
}

export class NotificationService {
  public provider: INotificationProvider;

  constructor(provider: INotificationProvider) {
    this.provider = provider;
  }

  async notifyVerification(email: string, orgName: string, token: string): Promise<void> {
    await this.provider.sendVerificationEmail(email, orgName, token);
  }

  async notifyIncident(
    email: string,
    orgName: string,
    title: string,
    status: string,
    severity: string
  ): Promise<void> {
    await this.provider.sendIncidentAlert(email, orgName, title, status, severity);
  }

  async notifyMaintenance(
    email: string,
    orgName: string,
    title: string,
    status: string,
    start: Date,
    end: Date
  ): Promise<void> {
    await this.provider.sendMaintenanceAlert(email, orgName, title, status, start, end);
  }
}

// Queue abstraction allowing async background execution of notifications
export class NotificationQueue {
  private static service = new NotificationService(new ConsoleNotificationProvider());

  /**
   * Pushes a notification task into the queue for execution.
   * Executes asynchronously without blocking the caller transaction cycle.
   */
  static push(task: () => Promise<void>): void {
    // Run task in background (simulating async out-of-band processing)
    Promise.resolve()
      .then(task)
      .catch((err) => console.error('[NotificationQueue Error]: Failed to dispatch alert:', err));
  }

  static getService(): NotificationService {
    return this.service;
  }
}
