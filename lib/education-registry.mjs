export function normalizeProgramTitle(title) {
  return title.normalize('NFKC').toLowerCase().replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

const headers = [
  'Код исходной строки', 'Лист Excel', 'Строка', 'Название программы в Excel',
  'Цена источника, ₽ (не утверждена)', 'Группа возможного дубля',
  'Связь с LMS (не утверждена)', 'Статус', 'Формат', 'Часы', 'Документ', 'Доступность',
];

export function parseEducationRegistry(csv) {
  // The handoff export encloses every field in quotes and uses a semicolon separator.
  const rows = [];
  const source = csv.replace(/^\uFEFF/, '').trimEnd();
  const token = /"((?:[^"]|"")*)"([;]|\r?\n|$)/y;
  for (let cursor = 0, row = []; cursor < source.length;) {
    token.lastIndex = cursor;
    const match = token.exec(source);
    if (!match) throw new Error(`Неверный CSV в строке ${rows.length + 1}.`);
    row.push(match[1].replace(/""/g, '"').trim());
    cursor = token.lastIndex;
    if (match[2] !== ';') {
      rows.push(row);
      row = [];
    } else if (cursor === source.length) {
      throw new Error('В последней строке CSV отсутствует поле.');
    }
  }
  const header = rows.shift();
  if (!header || header.length !== headers.length || headers.some((name, i) => name !== header[i]) || !rows.length) {
    throw new Error('Ожидается непустой реестр «Возрождения» с исходными заголовками.');
  }
  const drafts = new Map();
  const codes = new Set();
  for (const [index, row] of rows.entries()) {
    const [code, sheet, line, title, price, group, candidate, status, format, hours, document, availability] = row;
    const candidateMatch = candidate?.match(/^Кандидат: ([a-z0-9-]+)$/);
    if (row.length !== headers.length || !/^[A-Z]+-\d+$/.test(code) || codes.has(code) ||
        !sheet || !/^[1-9]\d*$/.test(line) || !title || title.length > 200 ||
        (price && (!/^\d+$/.test(price) || Number(price) > 2147483647)) ||
        (candidate && !candidateMatch)) {
      throw new Error(`Проверьте поля и код исходной строки CSV ${index + 2}.`);
    }
    codes.add(code);
    const normalizedTitle = normalizeProgramTitle(title);
    if (!normalizedTitle) throw new Error(`Пустое название в строке ${index + 2}.`);
    const proposedPriceRub = price ? Number(price) : null;
    const origin = { code, sheet, line: Number(line), title, proposedPriceRub, group, lmsCandidate: candidateMatch?.[1] ?? null, status, format, hours, document, availability };
    const existing = drafts.get(normalizedTitle);
    if (existing) {
      if (!group || existing.sources.some((item) => item.group !== group)) {
        throw new Error(`Повтор названия без общей группы в строке ${index + 2}.`);
      }
      existing.sources.push(origin);
      if (existing.proposedPriceRub !== proposedPriceRub) existing.proposedPriceRub = null;
    } else {
      drafts.set(normalizedTitle, { registryCode: code, title, normalizedTitle, category: sheet, proposedPriceRub, sources: [origin] });
    }
  }
  return [...drafts.values()];
}

/**
 * @template {{slug: string, title: string}} Course
 * @param {{registryCode: string, normalizedTitle: string, sources: {lmsCandidate: string|null}[]}[]} drafts
 * @param {Course[]} courses
 */
export function findEducationMatches(drafts, courses) {
  return drafts.flatMap((draft) => {
    const candidateSlugs = new Set(draft.sources.map((row) => row.lmsCandidate).filter(Boolean));
    const matches = courses.filter((course) =>
      candidateSlugs.has(course.slug) ||
      normalizeProgramTitle(course.title) === draft.normalizedTitle,
    );
    return matches.length || candidateSlugs.size
      ? [{ registryCode: draft.registryCode, candidateSlugs: [...candidateSlugs], matches }]
      : [];
  });
}

export async function saveEducationDrafts(prisma, drafts) {
  return prisma.$transaction(async (tx) => {
    for (const draft of drafts) {
      const { registryCode, title, normalizedTitle, category, proposedPriceRub, sources } = draft;
      const current = await tx.educationProgram.findUnique({ where: { registryCode } });
      if (current) {
        // Preserve manual corrections and confirmed links on re-import.
        await tx.educationProgram.update({ where: { registryCode }, data: { sources } });
      } else {
        await tx.educationProgram.create({
          data: { registryCode, title, normalizedTitle, category, proposedPriceRub, sources },
        });
      }
    }
  });
}
