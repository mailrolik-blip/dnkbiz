import type { Metadata } from 'next';
import { PublicPageShell } from '@/components/public-shell';

export const metadata: Metadata = { title: 'Контакты' };

export default function ContactsPage() {
  return (
    <PublicPageShell>
      <section className="dnk-section panel">
        <h1>Контакты</h1>
        <p>Каналы связи уточняются.</p>
      </section>
    </PublicPageShell>
  );
}
