import { getOptionalCurrentUser } from '@/lib/auth';
import { getCompletedBusinessProfile } from '@/lib/business-diagnostic/service';

export async function GET() {
  const user = await getOptionalCurrentUser();
  if (!user) return Response.json({ error: 'Требуется авторизация.' }, { status: 401 });
  return Response.json(await getCompletedBusinessProfile(user.id));
}

