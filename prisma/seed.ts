import { PrismaClient, Role, ServiceStatus, IncidentStatus, IncidentSeverity, SubscriberStatus, MaintenanceStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // 1. Clean existing database records (clean order respects dependencies)
  await prisma.auditLog.deleteMany();
  await prisma.metric.deleteMany();
  await prisma.maintenance.deleteMany();
  await prisma.subscriber.deleteMany();
  await prisma.incidentAffectedService.deleteMany();
  await prisma.incidentUpdate.deleteMany();
  await prisma.incident.deleteMany();
  await prisma.service.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.workspace.deleteMany();
  await prisma.organization.deleteMany();
  await prisma.user.deleteMany();

  console.log('🧹 Cleaned existing database entries.');

  // 2. Hash standard credential passwords
  const passwordHash = await bcrypt.hash('demo1234', 10);

  // 3. Create Tenant (Organization & Workspace)
  const org = await prisma.organization.create({
    data: {
      name: 'Acme Corporation',
      slug: 'acme',
    },
  });

  const workspace = await prisma.workspace.create({
    data: {
      orgId: org.id,
      name: 'Acme Operations',
      slug: 'acme-ops',
    },
  });

  console.log(`🏢 Created Organization: ${org.name} and Workspace: ${workspace.name}`);

  // 4. Create Users (4 Roles: Owner, Admin, Editor, Viewer)
  const owner = await prisma.user.create({
    data: {
      email: 'owner@acme.com',
      passwordHash,
      emailVerified: new Date(),
    },
  });

  const admin = await prisma.user.create({
    data: {
      email: 'admin@acme.com',
      passwordHash,
      emailVerified: new Date(),
    },
  });

  const editor = await prisma.user.create({
    data: {
      email: 'editor@acme.com',
      passwordHash,
      emailVerified: new Date(),
    },
  });

  const viewer = await prisma.user.create({
    data: {
      email: 'viewer@acme.com',
      passwordHash,
      emailVerified: new Date(),
    },
  });

  console.log('👤 Created users: Owner, Admin, Editor, Viewer');

  // 5. Establish Workspace Memberships (RBAC mapping)
  await prisma.membership.createMany({
    data: [
      { userId: owner.id, orgId: org.id, role: Role.OWNER },
      { userId: admin.id, orgId: org.id, role: Role.ADMIN },
      { userId: editor.id, orgId: org.id, role: Role.EDITOR },
      { userId: viewer.id, orgId: org.id, role: Role.VIEWER },
    ],
  });

  console.log('🔑 Mapped tenant memberships with RBAC roles.');

  // 6. Create Services (6-8 items representing SaaS subsystems)
  const servicesData = [
    { name: 'Gateway Routing', description: 'Edge proxy and API Gateway routing network.', status: ServiceStatus.DEGRADED, groupName: 'Network', orderIndex: 1 },
    { name: 'Identity Engine', description: 'User login sessions and token validations.', status: ServiceStatus.OPERATIONAL, groupName: 'Core Services', orderIndex: 2 },
    { name: 'Core Database', description: 'Primary database replica clustering and storage.', status: ServiceStatus.PARTIAL_OUTAGE, groupName: 'Storage & DB', orderIndex: 3 },
    { name: 'Payment Processing', description: 'Stripe credit card ledger clearing service.', status: ServiceStatus.OPERATIONAL, groupName: 'Billing Integration', orderIndex: 4 },
    { name: 'Object Cache', description: 'In-memory Redis cache layers.', status: ServiceStatus.OPERATIONAL, groupName: 'Storage & DB', orderIndex: 5 },
    { name: 'Email Delivery', description: 'Outbound user email alerting dispatch queue.', status: ServiceStatus.OPERATIONAL, groupName: 'Core Services', orderIndex: 6 },
    { name: 'Analytics API', description: 'SaaS user clickstream aggregation API.', status: ServiceStatus.OPERATIONAL, groupName: 'Telemetry', orderIndex: 7 },
  ];

  const services: any[] = [];
  for (const s of servicesData) {
    const service = await prisma.service.create({
      data: {
        ...s,
        orgId: org.id,
      },
    });
    services.push(service);
  }

  console.log(`🖥️ Seeded ${services.length} core services.`);

  // Find specific services to map active incidents
  const gatewaySvc = services.find(s => s.name === 'Gateway Routing')!;
  const databaseSvc = services.find(s => s.name === 'Core Database')!;
  const identitySvc = services.find(s => s.name === 'Identity Engine')!;

  // 7. Active Incidents (2 items)
  const activeIncident1 = await prisma.incident.create({
    data: {
      orgId: org.id,
      title: 'Database replica pool connection timeout',
      status: IncidentStatus.INVESTIGATING,
      severity: IncidentSeverity.CRITICAL,
      updates: {
        create: [
          {
            authorId: admin.id,
            status: IncidentStatus.INVESTIGATING,
            message: 'We are investigating connection failures on the database replica cluster. Latency levels have peaked, causing timeout errors on the query handlers.',
          },
        ],
      },
    },
  });

  await prisma.incidentAffectedService.create({
    data: {
      incidentId: activeIncident1.id,
      serviceId: databaseSvc.id,
    },
  });

  const activeIncident2 = await prisma.incident.create({
    data: {
      orgId: org.id,
      title: 'Increased response latency at Gateway proxy',
      status: IncidentStatus.MONITORING,
      severity: IncidentSeverity.MINOR,
      updates: {
        create: [
          {
            authorId: editor.id,
            status: IncidentStatus.IDENTIFIED,
            message: 'We have identified load balancing imbalances routing traffic to European edge nodes. Applying rate overrides to balance traffic queues.',
          },
          {
            authorId: editor.id,
            status: IncidentStatus.MONITORING,
            message: 'Traffic flow is returning to normal baseline thresholds. We are monitoring the performance metrics queue before marking the issue resolved.',
          },
        ],
      },
    },
  });

  await prisma.incidentAffectedService.create({
    data: {
      incidentId: activeIncident2.id,
      serviceId: gatewaySvc.id,
    },
  });

  console.log('🚨 Seeded 2 active incidents with affected service mappings.');

  // 8. Historical Incidents (8Resolved Incidents)
  const historicalData = [
    { title: 'Auth Service Latency Spike', msg: 'Increased validation latencies on oauth logins resolved by cache flushing.' },
    { title: 'Payment Integration Gateway Timeout', msg: 'Stripe api requests failed from network drop. Resolved after secondary route proxy retry.' },
    { title: 'Cache eviction memory threshold reached', msg: 'Redis container reached memory ceiling. Adjusted eviction settings to LRU.' },
    { title: 'Billing invoices mail delivery delay', msg: 'Email dispatcher worker stalled due to task backlog. Worker thread count increased.' },
    { title: 'Edge routing DNS propagation delay', msg: 'Some regional DNS servers experienced lookup latency. Resolved after routing cache expired.' },
    { title: 'Analytics processing backlog', msg: 'Event queues backup resolved by scaling up analytic queue subscribers.' },
    { title: 'Webhook callback queue delays', msg: 'Outbound webhook queues had backlog processing. Re-scheduled queue workers resolved the delay.' },
    { title: 'Admin panel image assets loading delay', msg: 'Asset CDN provider experienced partial performance degrade. Resolved after provider recovery.' },
  ];

  for (let i = 0; i < historicalData.length; i++) {
    const item = historicalData[i];
    // Create completed history incidents back in time (e.g. 5 days ago, 10 days ago, etc.)
    const offsetDays = (i + 1) * 4;
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - offsetDays);

    const histInc = await prisma.incident.create({
      data: {
        orgId: org.id,
        title: item.title,
        status: IncidentStatus.RESOLVED,
        severity: IncidentSeverity.MINOR,
        createdAt: pastDate,
        updatedAt: pastDate,
        updates: {
          create: [
            {
              authorId: editor.id,
              status: IncidentStatus.RESOLVED,
              message: item.msg,
              createdAt: pastDate,
            },
          ],
        },
      },
    });

    // Map historical incident to a service
    await prisma.incidentAffectedService.create({
      data: {
        incidentId: histInc.id,
        serviceId: identitySvc.id,
      },
    });
  }

  console.log('✅ Seeded 8 historical resolved incidents.');

  // 9. 90 Days of Metrics
  console.log('📊 Seeding 90 days of daily metrics per service...');
  const now = new Date();
  const metricsBatch: any[] = [];

  for (const service of services) {
    for (let day = 90; day >= 0; day--) {
      const timestamp = new Date(now);
      timestamp.setDate(now.getDate() - day);

      // Generate realistic response times: normal distribution centered around base latency
      let baseLatency = 45; // ms
      if (service.name === 'Core Database') baseLatency = 120;
      if (service.name === 'Gateway Routing') baseLatency = 15;
      if (service.name === 'Payment Processing') baseLatency = 250;

      // Add a slight fluctuation
      const noise = Math.floor(Math.random() * (baseLatency * 0.3)) - Math.floor(baseLatency * 0.15);
      const latencyValue = Math.max(1, baseLatency + noise);

      metricsBatch.push({
        orgId: org.id,
        serviceId: service.id,
        responseTimeMs: latencyValue,
        timestamp,
      });
    }
  }

  await prisma.metric.createMany({
    data: metricsBatch,
  });

  console.log(`📈 Seeded ${metricsBatch.length} metric telemetry datapoints.`);

  // 10. Scheduled Maintenance
  const startMaintenance = new Date();
  startMaintenance.setDate(now.getDate() + 5); // 5 days from now
  const endMaintenance = new Date(startMaintenance);
  endMaintenance.setHours(startMaintenance.getHours() + 4); // 4-hour window

  await prisma.maintenance.create({
    data: {
      orgId: org.id,
      title: 'Scheduled Core Database Upgrades',
      description: 'We will be migrating DB nodes to higher resource clusters to expand concurrent memory pools. Minor read/write slowdown is expected.',
      status: MaintenanceStatus.SCHEDULED,
      scheduledStart: startMaintenance,
      scheduledEnd: endMaintenance,
    },
  });

  console.log('🔧 Seeded 1 scheduled maintenance window.');

  // 11. Subscribers
  await prisma.subscriber.createMany({
    data: [
      { orgId: org.id, email: 'verified-sub1@example.com', verificationToken: 'tok_v1', status: SubscriberStatus.VERIFIED, verifiedAt: new Date() },
      { orgId: org.id, email: 'verified-sub2@example.com', verificationToken: 'tok_v2', status: SubscriberStatus.VERIFIED, verifiedAt: new Date() },
      { orgId: org.id, email: 'pending-sub1@example.com', verificationToken: 'tok_p1', status: SubscriberStatus.PENDING },
      { orgId: org.id, email: 'pending-sub2@example.com', verificationToken: 'tok_p2', status: SubscriberStatus.PENDING },
    ],
  });

  console.log('📧 Seeded active and pending alert subscribers.');

  // 12. Audit Logs
  await prisma.auditLog.createMany({
    data: [
      { orgId: org.id, userId: owner.id, action: 'ORG_INIT', entityType: 'Organization', entityId: org.id, message: 'Initialized organization profile.', correlationId: 'corr-01' },
      { orgId: org.id, userId: admin.id, action: 'SERVICE_CREATE', entityType: 'Service', entityId: databaseSvc.id, message: 'Created service Core Database.', correlationId: 'corr-02' },
      { orgId: org.id, userId: admin.id, action: 'INCIDENT_CREATE', entityType: 'Incident', entityId: activeIncident1.id, message: 'Logged critical Database incident.', correlationId: 'corr-03' },
    ],
  });

  console.log('📝 Seeded system audit logs.');
  console.log('🎉 Database seeding complete successfully.');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
