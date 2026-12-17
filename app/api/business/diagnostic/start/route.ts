import { getOptionalCurrentUser } from '@/lib/auth';
import { startOrResumeDiagnostic } from '@/lib/business-diagnostic/service';

export async function POST() {
  const user = await getOptionalCurrentUser();
  if (!user) return Response.json({ error: 'Требуется авторизация.' }, { status: 401 });
  const result = await startOrResumeDiagnostic(user.id);
  return Response.json({
    profileId: result.profile.id,
    diagnostic: {
      id: result.diagnostic.id,
      answers: result.diagnostic.answers,
      completionPercent: result.diagnostic.completionPercent,
      status: result.diagnostic.status,
      updatedAt: result.diagnostic.updatedAt.toISOString(),
    },
  });
}

