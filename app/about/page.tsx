import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicPageShell } from '@/components/public-shell';
import { publicBrandName } from '@/lib/public-site';

export const metadata: Metadata = { title: 'О платформе' };

export default function AboutPage() {
  return (
    <PublicPageShell>
      <section className="dnk-section panel">
        <h1>О платформе</h1>
        <p>{publicBrandName} объединяет автоматизацию бизнеса, диагностику и обучение сотрудников.</p>
        <Link href="/automation">Посмотреть услуги</Link>
      </section>
      <section id="irina" className="dnk-section panel">
        <h2>Об Ирине</h2>
        <p>Ирина Бердникова</p>
      </section>
    </PublicPageShell>
  );
}
