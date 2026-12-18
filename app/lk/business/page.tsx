import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { getOptionalCurrentUser } from '@/lib/auth';
import { buildAuthHref } from '@/lib/auth-intent';
import {
  aiMaturityLabel,
  automationLabel,
  businessSizeLabel,
  maturityLabel,
  optionLabel,
  reportingLabel,
} from '@/lib/business-diagnostic/labels';
import { getCompletedBusinessProfile } from '@/lib/business-diagnostic/service';
import { publicBrandName } from '@/lib/public-site';

export const metadata: Metadata = {
  title: 'Профиль бизнеса | ДНК',
};

export default async function BusinessProfilePage() {
  const user = await getOptionalCurrentUser();
  if (!user) redirect(buildAuthHref('login', '/lk/business'));

  const { profile, diagnostic, signals } = await getCompletedBusinessProfile(user.id);
  const hasCompletedProfile = profile?.profileStatus === 'COMPLETE' && signals;

  return (
    <main className="page-shell business-profile-page">
      <div className="top-nav">
        <Link className="brand" href="/lk">
          <span className="brand-mark" />
          <span>{publicBrandName}</span>
        </Link>
        <div className="row-actions" style={{ marginTop: 0 }}>
          <Link className="ghost-button" href="/lk">ЛК</Link>
          <Link className="ghost-button" href="/catalog">Каталог</Link>
        </div>
      </div>

      {!hasCompletedProfile ? (
        <section className="panel business-empty-state">
          <span className="eyebrow">Профиль бизнеса</span>
          <h1>{diagnostic?.status === 'IN_PROGRESS' ? 'Продолжите диагностику' : 'Настройте профиль бизнеса'}</h1>
          <p className="panel-copy">Ответьте на несколько вопросов — DNK сможет учитывать особенности вашей компании.</p>
          <Link className="primary-button" href="/onboarding/business">
            {diagnostic?.status === 'IN_PROGRESS' ? 'Продолжить диагностику' : 'Начать диагностику'}
          </Link>
        </section>
      ) : (
        <section className="business-profile-layout">
          <header className="business-profile-hero panel">
            <span className="eyebrow">Профиль бизнеса</span>
            <h1>Профиль бизнеса</h1>
            <span className="badge badge-complete">100% · Профиль сформирован</span>
            <p className="panel-copy">Структурированное описание компании и текущего состояния процессов.</p>
            <div className="business-summary-grid">
              <SummaryItem label="Компания" value={profile.companyName || 'Не указано'} />
              <SummaryItem label="Отрасль" value={profile.industryKey === 'other' ? profile.industryOther || 'Другое' : optionLabel('industryKey', profile.industryKey)} />
              <SummaryItem label="Размер команды" value={optionLabel('employeeRangeKey', profile.employeeRangeKey)} />
              <SummaryItem label="Модель бизнеса" value={optionLabel('businessModelKey', profile.businessModelKey)} />
            </div>
            <div className="row-actions">
              <Link className="secondary-button" href="/onboarding/business">Обновить ответы</Link>
            </div>
          </header>

          <section className="panel business-state-card">
            <span className="eyebrow">Текущее состояние</span>
            <div className="business-state-list">
              <SummaryItem label="Работа с заявками" value={maturityLabel('lead', signals.lead_tracking_maturity)} />
              <SummaryItem label="Управление клиентами" value={maturityLabel('customer', signals.customer_management_maturity)} />
              <SummaryItem label="Автоматизация" value={automationLabel(signals.automation_maturity)} />
              <SummaryItem label="Управленческая отчётность" value={reportingLabel(signals.management_reporting_maturity)} />
              <SummaryItem label="Использование AI" value={aiMaturityLabel(signals.ai_maturity)} />
              <SummaryItem label="Размер бизнеса" value={businessSizeLabel(signals.business_size)} />
            </div>
          </section>

          <section className="panel business-state-card business-state-card--future">
            <span className="eyebrow">Следующий этап</span>
            <h2>Карта развития бизнеса</h2>
            <p className="panel-copy">Персональные рекомендации и внедрения появятся на следующем этапе развития DNK.</p>
          </section>
        </section>
      )}
    </main>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <article className="business-summary-item">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

