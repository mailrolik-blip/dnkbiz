import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { getOptionalCurrentUser } from '@/lib/auth';
import { buildAuthHref } from '@/lib/auth-intent';
import { optionLabel } from '@/lib/business-diagnostic/labels';
import prisma from '@/lib/prisma';

export const metadata: Metadata = {
  title: 'Business profiles | Админка',
  robots: { index: false, follow: false },
};

export default async function AdminBusinessPage() {
  const user = await getOptionalCurrentUser();
  if (!user) redirect(buildAuthHref('login', '/admin/business'));
  if (user.role !== 'ADMIN') redirect('/lk');

  const profiles = await prisma.businessProfile.findMany({
    orderBy: { updatedAt: 'desc' },
    take: 100,
    include: {
      user: { select: { email: true } },
      diagnostics: {
        orderBy: { updatedAt: 'desc' },
        take: 1,
        select: {
          answers: true,
          completedAt: true,
          completionPercent: true,
          id: true,
          signals: true,
          status: true,
          updatedAt: true,
        },
      },
    },
  });

  return (
    <main className="page-shell admin-page-shell business-admin-page">
      <div className="top-nav admin-top-nav">
        <Link className="brand" href="/admin">
          <span className="brand-mark" />
          <span>Админка ДНК</span>
        </Link>
        <Link className="secondary-button" href="/admin">Назад в /admin</Link>
      </div>

      <section className="panel business-admin-head">
        <span className="eyebrow">Business OS</span>
        <h1>Business Profile diagnostics</h1>
        <p className="panel-copy">Просмотр профилей, diagnostic answers и серверно рассчитанных signals. Редактирование signals в 1.53 недоступно.</p>
      </section>

      <section className="business-admin-list">
        {profiles.length === 0 ? (
          <article className="panel"><p className="panel-copy">Пока нет заполненных бизнес-профилей.</p></article>
        ) : profiles.map((profile) => {
          const diagnostic = profile.diagnostics[0] ?? null;
          return (
            <article className="panel business-admin-card" key={profile.id}>
              <div>
                <span className="eyebrow">User #{profile.userId}</span>
                <h2>{profile.user.email}</h2>
                <p className="panel-copy">
                  {optionLabel('industryKey', profile.industryKey)} · {optionLabel('businessModelKey', profile.businessModelKey)} · {optionLabel('employeeRangeKey', profile.employeeRangeKey)}
                </p>
              </div>
              <div className="business-summary-grid">
                <AdminMetric label="Profile status" value={profile.profileStatus} />
                <AdminMetric label="Diagnostic status" value={diagnostic?.status || '-'} />
                <AdminMetric label="Completion" value={`${diagnostic?.completionPercent ?? 0}%`} />
                <AdminMetric label="Completed at" value={diagnostic?.completedAt?.toISOString() || '-'} />
              </div>
              <details className="business-admin-json">
                <summary>Answers JSON</summary>
                <pre>{JSON.stringify(diagnostic?.answers ?? {}, null, 2)}</pre>
              </details>
              <details className="business-admin-json">
                <summary>Signals JSON</summary>
                <pre>{JSON.stringify(diagnostic?.signals ?? {}, null, 2)}</pre>
              </details>
            </article>
          );
        })}
      </section>
    </main>
  );
}

function AdminMetric({ label, value }: { label: string; value: string }) {
  return (
    <article className="business-summary-item">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

