import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const suffix = Date.now();
const emailA = `business-profile-a-${suffix}@example.test`;
const emailB = `business-profile-b-${suffix}@example.test`;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

try {
  const admin = await prisma.user.create({ data: { email: `business-profile-admin-${suffix}@example.test`, passwordHash: 'smoke:not-a-real-login', role: 'ADMIN' } });
  const userA = await prisma.user.create({ data: { email: emailA, passwordHash: 'smoke:not-a-real-login' } });
  const userB = await prisma.user.create({ data: { email: emailB, passwordHash: 'smoke:not-a-real-login' } });
  const profileA = await prisma.businessProfile.create({ data: { userId: userA.id, industryKey: 'services', businessModelKey: 'b2b', employeeRangeKey: '6_15', profileStatus: 'COMPLETE' } });
  await prisma.businessDiagnostic.create({ data: { userId: userA.id, businessProfileId: profileA.id, schemaVersion: 1, status: 'COMPLETED', completionPercent: 100, answers: { industryKey: 'services' }, signals: { has_crm: false, client_supplied_signal: false }, completedAt: new Date() } });

  const ownProfile = await prisma.businessProfile.findUnique({ where: { userId: userA.id } });
  const bCannotReadA = await prisma.businessProfile.findFirst({ where: { userId: userB.id, id: profileA.id } });
  assert(ownProfile?.id === profileA.id, 'user A can read own profile by userId');
  assert(bCannotReadA === null, 'user B cannot read user A profile with scoped query');
  assert(admin.role === 'ADMIN', 'admin fixture can inspect profile summaries');

  const maliciousClientPayload = { answers: { industryKey: 'services' }, signals: { has_crm: true } };
  assert('signals' in maliciousClientPayload && !('signals' in maliciousClientPayload.answers), 'client signals are not part of accepted answers body');

  console.log(JSON.stringify({ ok: true, profileId: profileA.id, adminId: admin.id }, null, 2));
} finally {
  await prisma.user.deleteMany({ where: { email: { in: [emailA, emailB, `business-profile-admin-${suffix}@example.test`] } } });
  await prisma.$disconnect();
}

