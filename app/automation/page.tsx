import type { Metadata } from 'next';
import { PublicPageShell } from '@/components/public-shell';
import { automationDirections } from '@/lib/automation-showcase';

export const metadata: Metadata = { title: 'Автоматизация бизнеса' };

export default function AutomationPage() {
  return (
    <PublicPageShell>
      <section className="dnk-section">
        <h1>Автоматизация бизнеса</h1>
        <p>Подбираем решение под задачу. Стоимость зависит от согласованного объёма внедрения.</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {automationDirections.map(([title, scope, outcome]) => (
            <article key={title} className="panel">
              <h2>{title}</h2>
              <p>{scope}</p>
              <p>{outcome}</p>
            </article>
          ))}
        </div>
      </section>
    </PublicPageShell>
  );
}
