import { getOptionalCurrentUser } from '@/lib/auth';
import { getDiagnosticPayload, saveDiagnosticAnswers } from '@/lib/business-diagnostic/service';

export async function GET() {
  const user = await getOptionalCurrentUser();
  if (!user) return Response.json({ error: 'Требуется авторизация.' }, { status: 401 });
  return Response.json(await getDiagnosticPayload(user.id));
}

export async function PATCH(request: Request) {
  const user = await getOptionalCurrentUser();
  if (!user) return Response.json({ error: 'Требуется авторизация.' }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { answers?: unknown } | null;
  const result = await saveDiagnosticAnswers(user.id, body?.answers ?? {});
  if (!result.ok) return Response.json({ errors: result.errors }, { status: 400 });
  return Response.json({
    diagnostic: {
      id: result.diagnostic.id,
      answers: result.diagnostic.answers,
      completionPercent: result.diagnostic.completionPercent,
      status: result.diagnostic.status,
      updatedAt: result.diagnostic.updatedAt.toISOString(),
    },
  });
}

