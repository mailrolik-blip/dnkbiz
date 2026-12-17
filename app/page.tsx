import Link from 'next/link';
import { PublicPageShell } from '@/components/public-shell';
import { getOptionalCurrentUser } from '@/lib/auth';
import { publicBrandLead } from '@/lib/public-site';

export default async function Home() {
  const user = await getOptionalCurrentUser();
  return (
    <PublicPageShell user={user}>
      <section className="dnk-section panel">
        <h1>Развивайте бизнес системно</h1>
        <p>{publicBrandLead}</p>
        <div className="row-actions">
          <Link href="/automation" className="primary-button">Посмотреть услуги</Link>
          <Link href="/education" className="secondary-button">Перейти к программам</Link>
        </div>
      </section>
    </PublicPageShell>
  );
}
