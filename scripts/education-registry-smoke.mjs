import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';
import { findEducationMatches, parseEducationRegistry, saveEducationDrafts } from '../lib/education-registry.mjs';

const prisma = new PrismaClient();
const header = '"Код исходной строки";"Лист Excel";"Строка";"Название программы в Excel";"Цена источника, ₽ (не утверждена)";"Группа возможного дубля";"Связь с LMS (не утверждена)";"Статус";"Формат";"Часы";"Документ";"Доступность"';
const row = (code, sheet, price) => `"${code}";"${sheet}";"2";"Синтетический курс ДНК";"${price}";"DUP-1";"Кандидат: ci-education-course";"Черновик";"";"";"";""`;
try {
  const course = await prisma.course.create({ data: { slug: 'ci-education-course', title: 'Курс для теста' } });
  const draft = parseEducationRegistry([header, row('TEST-001', 'Лист один', 100), row('TEST-002', 'Лист два', 200)].join('\r\n'));
  assert.equal(draft.length, 1);
  assert.equal(draft[0].proposedPriceRub, null);
  assert.equal(draft[0].sources.length, 2);
  assert.equal(findEducationMatches(draft, [course])[0].matches[0].slug, course.slug);
  await saveEducationDrafts(prisma, draft);
  await prisma.educationProgram.update({ where: { registryCode: 'TEST-001' }, data: { proposedPriceRub: 300, courseId: course.id } });
  await saveEducationDrafts(prisma, draft);
  const saved = await prisma.educationProgram.findUniqueOrThrow({ where: { registryCode: 'TEST-001' } });
  assert.equal(saved.proposedPriceRub, 300);
  assert.equal(saved.courseId, course.id);
  assert.equal(saved.sources.length, 2);
  assert.throws(() => parseEducationRegistry(header + '\n' + row('TEST-001', 'Лист', 'ошибка')));
  const home = await fetch('http://127.0.0.1:3100/').then((response) => response.text());
  assert.match(home, /Бизнес-платформа Ирины Бердниковой/);
  for (const route of ['/education', '/diagnostics', '/about', '/contacts']) {
    assert.equal((await fetch('http://127.0.0.1:3100' + route)).status, 200);
  }
  const automation = await fetch('http://127.0.0.1:3100/automation').then((response) => response.text());
  assert.equal([...automation.matchAll(/<article\b/g)].length, 9);
  assert.doesNotMatch(automation + home, /Синтетический курс ДНК/);
  const admin = await fetch('http://127.0.0.1:3100/admin/education-programs', { redirect: 'manual' });
  assert.match(admin.headers.get('location') ?? '', /^\/login/);
} finally {
  await prisma.educationProgram.deleteMany({ where: { registryCode: 'TEST-001' } });
  await prisma.course.deleteMany({ where: { slug: 'ci-education-course' } });
  await prisma.$disconnect();
}
