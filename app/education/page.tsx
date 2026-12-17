import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicPageShell } from '@/components/public-shell';

export const metadata: Metadata = { title: 'Образование' };

export default function EducationPage() {
  return (
    <PublicPageShell>
      <section className="dnk-section panel">
        <h1>Образование</h1>
        <p>Выберите онлайн-курс и продолжайте обучение в личном кабинете.</p>
        <Link href="/catalog" className="primary-button">Открыть каталог курсов</Link>
      </section>
    </PublicPageShell>
  );
}
