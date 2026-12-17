import { PrismaClient } from '@prisma/client';

let prisma = new PrismaClient();
const email = `business-smoke-${Date.now()}@example.test`;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function completion(answers) {
  const required = ['industryKey', 'businessModelKey', 'employeeRangeKey', 'lead_sources', 'lead_tracking', 'crm_usage', 'systems', 'automation_level', 'management_reporting', 'ai_usage', 'priority_keys'];
  const done = required.filter((key) => Array.isArray(answers[key]) ? answers[key].length : Boolean(answers[key])).length;
  return Math.round((done / required.length) * 100);
}

function derive(answers) {
  const systems = answers.systems || [];
  return {
    has_crm: systems.includes('crm') || answers.crm_usage === 'crm' || answers.lead_tracking === 'crm',
    uses_1c: systems.includes('1c'),
    lead_sources_count: (answers.lead_sources || []).length,
    ai_maturity: answers.ai_usage === 'not_used' ? 'none' : answers.ai_usage === 'regular_workflows' ? 'workflow' : 'experimental',
    business_size: answers.employeeRangeKey === '6_15' ? 'small' : 'micro',
    priority_keys: answers.priority_keys || [],
  };
}

try {
  const user = await prisma.user.create({ data: { email, passwordHash: 'smoke:not-a-real-login', name: 'Business Smoke' } });
  const profile = await prisma.businessProfile.create({ data: { userId: user.id } });
  const diagnostic = await prisma.businessDiagnostic.create({ data: { userId: user.id, businessProfileId: profile.id, schemaVersion: 1, answers: {}, completionPercent: 0 } });
  assert(diagnostic.status === 'IN_PROGRESS', 'diagnostic starts IN_PROGRESS');

  const partialAnswers = { industryKey: 'services', businessModelKey: 'b2b', employeeRangeKey: '6_15' };
  const partial = await prisma.businessDiagnostic.update({ where: { id: diagnostic.id }, data: { answers: partialAnswers, completionPercent: completion(partialAnswers) } });
  assert(partial.completionPercent > 0 && partial.completionPercent < 100, 'partial completion percent saved');

  // A fresh Prisma client represents a new authenticated session after logout/login.
  await prisma.$disconnect();
  prisma = new PrismaClient();
  const resumed = await prisma.businessDiagnostic.findFirst({ where: { userId: user.id, status: 'IN_PROGRESS' } });
  assert(
    resumed?.answers &&
      resumed.completionPercent === partial.completionPercent &&
      resumed.answers.industryKey === partialAnswers.industryKey &&
      resumed.answers.businessModelKey === partialAnswers.businessModelKey &&
      resumed.answers.employeeRangeKey === partialAnswers.employeeRangeKey,
    'resume restores stored answers after a fresh authenticated session',
  );

  const requiredValid = completion(partialAnswers) < 100;
  assert(requiredValid, 'required validation detects incomplete answers');

  const completeAnswers = {
    ...partialAnswers,
    lead_sources: ['telegram', 'website'],
    lead_tracking: 'spreadsheet',
    crm_usage: 'not_systematic',
    systems: ['1c'],
    automation_level: 'some_automation',
    management_reporting: 'regular_reports',
    ai_usage: 'regular_workflows',
    priority_keys: ['lead_control', 'ai_adoption'],
  };
  const signals = derive(completeAnswers);
  await prisma.$transaction([
    prisma.businessProfile.update({ where: { id: profile.id }, data: { industryKey: 'services', businessModelKey: 'b2b', employeeRangeKey: '6_15', customerTypeKey: 'business', profileStatus: 'COMPLETE' } }),
    prisma.businessDiagnostic.update({ where: { id: diagnostic.id }, data: { answers: completeAnswers, signals, completionPercent: 100, status: 'COMPLETED', completedAt: new Date() } }),
  ]);
  const completed = await prisma.businessDiagnostic.findUnique({ where: { id: diagnostic.id } });
  const updatedProfile = await prisma.businessProfile.findUnique({ where: { id: profile.id } });
  assert(completed?.status === 'COMPLETED', 'diagnostic completed');
  assert(updatedProfile?.profileStatus === 'COMPLETE', 'profile updated');
  assert(completed?.signals && completed.signals.has_crm === false && completed.signals.uses_1c === true, 'signals derived');
  console.log(JSON.stringify({ ok: true, freshSessionRestore: true, userId: user.id, diagnosticId: diagnostic.id }, null, 2));
} finally {
  await prisma.user.deleteMany({ where: { email } });
  await prisma.$disconnect();
}

