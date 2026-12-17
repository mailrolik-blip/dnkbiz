import { getOptionalCurrentUser } from '@/lib/auth';
import { completeDiagnostic } from '@/lib/business-diagnostic/service';

export async function POST() {
  const user = await getOptionalCurrentUser();
  if (!user) return Response.json({ error: 'Требуется авторизация.' }, { status: 401 });
  const result = await completeDiagnostic(user.id);
  if (!result.ok) return Response.json({ errors: result.errors }, { status: 400 });
  return Response.json({
    profile: result.profile,
    diagnostic: result.diagnostic,
    signals: result.signals,
  });
}

