import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import BusinessDiagnosticClient from '@/components/business-diagnostic-client';
import { getOptionalCurrentUser } from '@/lib/auth';
import { buildAuthHref } from '@/lib/auth-intent';
import { getDiagnosticPayload } from '@/lib/business-diagnostic/service';
import { publicBrandName } from '@/lib/public-site';

export const metadata: Metadata = {
  title: 'Диагностика бизнеса',
};

export default async function BusinessOnboardingPage() {
  const user = await getOptionalCurrentUser();
  if (!user) redirect(buildAuthHref('login', '/onboarding/business'));
  const payload = await getDiagnosticPayload(user.id);

  return (
    <main className="page-shell business-onboarding-page">
      <div className="top-nav">
        <Link className="brand" href="/lk">
          <span className="brand-mark" />
          <span>{publicBrandName}</span>
        </Link>
        <Link className="ghost-button" href="/lk">
          В кабинет
        </Link>
      </div>
      <BusinessDiagnosticClient initialPayload={payload} />
    </main>
  );
}

