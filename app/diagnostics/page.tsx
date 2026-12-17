import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicPageShell } from '@/components/public-shell';
import { getOptionalCurrentUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Диагностика' };

export default async function DiagnosticsPage() {
  const user = await getOptionalCurrentUser();
  return (
    <PublicPageShell user={user}>
      <section className="dnk-section panel">
        <h1>Диагностика бизнеса</h1>
        <p>Первичная диагностика помогает определить потребности и выбрать задачи для внедрения.</p>
        {user && (
          <Link href="/onboarding/business" className="primary-button">Перейти к диагностике</Link>
        )}
      </section>
    </PublicPageShell>
  );
}
