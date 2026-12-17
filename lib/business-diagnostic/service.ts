import 'server-only';

import type { Prisma } from '@prisma/client';

import prisma from '@/lib/prisma';

import { DIAGNOSTIC_SCHEMA_VERSION, diagnosticQuestions } from './schema';
import { deriveBusinessSignals, mapDiagnosticAnswersToBusinessProfile } from './signals';
import type { BusinessSignals, DiagnosticAnswers } from './types';
import { calculateCompletionPercent, validateDiagnosticAnswers } from './validation';

export async function getBusinessProfileSummary(userId: number) {
  const [profile, activeDiagnostic, latestDiagnostic] = await Promise.all([
    prisma.businessProfile.findUnique({
      where: { userId },
      select: {
        id: true,
        companyName: true,
        industryKey: true,
        industryOther: true,
        businessModelKey: true,
        employeeRangeKey: true,
        customerTypeKey: true,
        profileStatus: true,
        updatedAt: true,
      },
    }),
    prisma.businessDiagnostic.findFirst({
      where: { userId, status: 'IN_PROGRESS' },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        answers: true,
        completionPercent: true,
        status: true,
        updatedAt: true,
      },
    }),
    prisma.businessDiagnostic.findFirst({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        completionPercent: true,
        completedAt: true,
        signals: true,
        status: true,
        updatedAt: true,
      },
    }),
  ]);

  return { profile, activeDiagnostic, latestDiagnostic };
}

export async function getOrCreateBusinessProfile(userId: number) {
  return prisma.businessProfile.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });
}

export async function startOrResumeDiagnostic(userId: number) {
  const profile = await getOrCreateBusinessProfile(userId);
  const existing = await prisma.businessDiagnostic.findFirst({
    where: { userId, businessProfileId: profile.id, status: 'IN_PROGRESS' },
    orderBy: { updatedAt: 'desc' },
  });

  if (existing) {
    return { profile, diagnostic: existing, event: 'business_diagnostic_resumed' as const };
  }

  const latestCompleted = await prisma.businessDiagnostic.findFirst({
    where: { userId, businessProfileId: profile.id, status: 'COMPLETED' },
    orderBy: { updatedAt: 'desc' },
    select: { answers: true },
  });
  const seededAnswers = isRecord(latestCompleted?.answers) ? latestCompleted.answers : {};
  const diagnostic = await prisma.businessDiagnostic.create({
    data: {
      userId,
      businessProfileId: profile.id,
      schemaVersion: DIAGNOSTIC_SCHEMA_VERSION,
      answers: seededAnswers,
      completionPercent: calculateCompletionPercent(seededAnswers as DiagnosticAnswers),
    },
  });
  return { profile, diagnostic, event: 'business_diagnostic_started' as const };
}

export async function saveDiagnosticAnswers(userId: number, input: unknown) {
  const { diagnostic } = await startOrResumeDiagnostic(userId);
  const currentAnswers = isRecord(diagnostic.answers) ? diagnostic.answers : {};
  const validation = validateDiagnosticAnswers({ ...currentAnswers, ...(isRecord(input) ? input : {}) }, 'partial');
  if (!validation.ok) return { ok: false as const, errors: validation.errors };

  const updated = await prisma.businessDiagnostic.update({
    where: { id: diagnostic.id },
    data: {
      answers: validation.answers,
      completionPercent: validation.completionPercent,
    },
  });

  return { ok: true as const, diagnostic: updated, event: 'business_diagnostic_step_saved' as const };
}

export async function completeDiagnostic(userId: number) {
  const { diagnostic, profile } = await startOrResumeDiagnostic(userId);
  const validation = validateDiagnosticAnswers(diagnostic.answers, 'complete');
  if (!validation.ok) return { ok: false as const, errors: validation.errors };

  const profilePatch = mapDiagnosticAnswersToBusinessProfile(validation.answers);
  const signals = deriveBusinessSignals(validation.answers, profilePatch);
  const signalsJson = JSON.parse(JSON.stringify(signals)) as Prisma.InputJsonValue;

  const result = await prisma.$transaction(async (tx) => {
    const updatedProfile = await tx.businessProfile.update({
      where: { id: profile.id },
      data: {
        ...profilePatch,
        profileStatus: 'COMPLETE',
      },
    });
    const updatedDiagnostic = await tx.businessDiagnostic.update({
      where: { id: diagnostic.id },
      data: {
        answers: validation.answers,
        signals: signalsJson,
        completionPercent: 100,
        completedAt: new Date(),
        status: 'COMPLETED',
      },
    });
    return { profile: updatedProfile, diagnostic: updatedDiagnostic };
  });

  return { ok: true as const, ...result, signals, event: 'business_diagnostic_completed' as const };
}

export async function getDiagnosticPayload(userId: number) {
  const { profile, diagnostic } = await startOrResumeDiagnostic(userId);
  return {
    schemaVersion: DIAGNOSTIC_SCHEMA_VERSION,
    questions: diagnosticQuestions,
    profile,
    diagnostic: {
      id: diagnostic.id,
      answers: diagnostic.answers as DiagnosticAnswers,
      completionPercent: calculateCompletionPercent(diagnostic.answers as DiagnosticAnswers),
      status: diagnostic.status,
      updatedAt: diagnostic.updatedAt.toISOString(),
    },
  };
}

export async function getCompletedBusinessProfile(userId: number) {
  const profile = await prisma.businessProfile.findUnique({ where: { userId } });
  const diagnostic = await prisma.businessDiagnostic.findFirst({
    where: { userId, businessProfileId: profile?.id ?? -1 },
    orderBy: { updatedAt: 'desc' },
  });
  return {
    profile,
    diagnostic,
    signals: (diagnostic?.signals ?? null) as BusinessSignals | null,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}
