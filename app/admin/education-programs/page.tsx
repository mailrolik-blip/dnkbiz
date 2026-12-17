import type { EducationProgram } from '@prisma/client';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { getOptionalCurrentUser } from '@/lib/auth';
import { buildAuthHref } from '@/lib/auth-intent';
import prisma from '@/lib/prisma';

import { findEducationMatches } from '@/lib/education-registry.mjs';
import { importEducationRegistry, saveEducationProgram } from './actions';

export const metadata: Metadata = {
  title: 'Каталог «Возрождение» | Админка',
  robots: { index: false, follow: false },
};

const messages = new Map([
  ['saved', 'Черновик сохранён.'],
  ['imported', 'Реестр сохранён в черновиках. Проверьте возможные совпадения с курсами ДНК.'],
  ['import-invalid', 'Выберите исходный CSV реестра размером до 200 КБ и проверьте его структуру.'],
  ['invalid', 'Проверьте поля и выбранный курс.'],
  ['duplicate', 'Запись с таким кодом, названием или курсом уже есть. Отредактируйте её.'],
  ['link', 'Найден курс с таким названием. Выберите его в поле «Курс ДНК».'],
]);

function ProgramForm({
  program,
  courses,
}: {
  program?: EducationProgram;
  courses: { id: number; title: string; slug: string }[];
}) {
  const action = saveEducationProgram.bind(null, program?.id ?? null);
  return (
    <form className="panel grid gap-3 [&_label]:grid [&_label]:gap-1" action={action}>
      <label>Код в реестре <input name="registryCode" defaultValue={program?.registryCode} maxLength={100} required /></label>
      <label>Название <input name="title" defaultValue={program?.title} maxLength={200} required /></label>
      <label>Категория <input name="category" defaultValue={program?.category ?? ''} maxLength={120} /></label>
      <label>Формат <input name="format" defaultValue={program?.format ?? ''} maxLength={120} /></label>
      <label>Продолжительность <input name="duration" defaultValue={program?.duration ?? ''} maxLength={120} /></label>
      <label>Описание <textarea name="description" defaultValue={program?.description ?? ''} maxLength={4000} /></label>
      <label>Условия записи <textarea name="enrollmentTerms" defaultValue={program?.enrollmentTerms ?? ''} maxLength={2000} /></label>
      <label>
        Цена для сверки, ₽
        <input name="proposedPriceRub" type="number" min={0} max={2147483647} defaultValue={program?.proposedPriceRub ?? ''} />
      </label>
      <label>
        Курс ДНК
        <select name="courseId" defaultValue={program?.courseId ?? ''}>
          <option value="">Без привязки</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>{course.title} ({course.slug})</option>
          ))}
        </select>
      </label>
      <button className="secondary-button" type="submit">Сохранить черновик</button>
    </form>
  );
}

export default async function AdminEducationProgramsPage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string | string[] }>;
}) {
  const user = await getOptionalCurrentUser();
  if (!user) redirect(buildAuthHref('login', '/admin/education-programs'));
  if (user.role !== 'ADMIN') redirect('/lk');

  const [programs, courses, { result }] = await Promise.all([
    prisma.educationProgram.findMany({ orderBy: { title: 'asc' } }),
    prisma.course.findMany({ select: { id: true, title: true, slug: true }, orderBy: { title: 'asc' } }),
    searchParams,
  ]);
  const message = typeof result === 'string' ? messages.get(result) : undefined;

  return (
    <main className="page-shell admin-page-shell">
      <Link href="/admin">Админка</Link>
      <h1>Каталог «Возрождение»</h1>
      <p>Программы и цены в этом реестре видны только администраторам.</p>
      {message && <p role="status">{message}</p>}
      <form className="panel" action={importEducationRegistry}>
        <label>Исходный CSV <input type="file" name="registry" accept=".csv,text/csv" required /></label>
        <button className="secondary-button" type="submit">Импортировать черновики</button>
      </form>
      <details>
        <summary>Добавить программу</summary>
        <ProgramForm courses={courses} />
      </details>
      {programs.length === 0 && <p>Реестр пока пуст.</p>}
      {programs.map((program) => {
        const sources = Array.isArray(program.sources) ? program.sources.flatMap((row) =>
          row && typeof row === 'object' && !Array.isArray(row) &&
          typeof row.code === 'string' && typeof row.sheet === 'string' && typeof row.line === 'number'
            ? [{ code: row.code, sheet: row.sheet, line: row.line, lmsCandidate: typeof row.lmsCandidate === 'string' ? row.lmsCandidate : null }]
            : [],
        ) : [];
        const match = findEducationMatches([{ ...program, sources }], courses)[0];
        return (
        <details key={program.id}>
          <summary>{program.title} ({program.registryCode})</summary>
          {sources.length > 0 && <p>Источник: {sources.map((row) => `${row.sheet}, строка ${row.line} (${row.code})`).join('; ')}</p>}
          {match && <p>Сверка с LMS: {match.matches.map((course) => course.title).join(', ') || match.candidateSlugs.join(', ')}</p>}
          <ProgramForm program={program} courses={courses} />
        </details>
        );
      })}
    </main>
  );
}
