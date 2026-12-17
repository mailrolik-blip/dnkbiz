import { randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';

import { PrismaClient } from '@prisma/client';

const scrypt = promisify(scryptCallback);
const prisma = new PrismaClient();
const baseUrl = process.env.DNK_TEST_BASE_URL || 'http://127.0.0.1:3100';
const email = `business-login-smoke-${Date.now()}@example.test`;
const password = 'Synthetic-CI-Password-153!';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function postJson(path, body, cookie) {
  return fetch(new URL(path, baseUrl), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: JSON.stringify(body),
  });
}

async function login() {
  const response = await postJson('/api/auth/login', { email, password });
  const body = await response.json();
  assert(response.ok, `login failed (${response.status}): ${JSON.stringify(body)}`);
  const setCookies = response.headers.getSetCookie?.() ?? [response.headers.get('set-cookie') ?? ''];
  const sessionCookie = setCookies.find((value) => value.startsWith('dnkbiz_session='));
  assert(sessionCookie, 'login did not set a session cookie');
  return {
    cookie: sessionCookie.split(';', 1)[0],
    userId: body.user?.id,
  };
}

try {
  const salt = randomBytes(16).toString('hex');
  const passwordHash = `${salt}:${(await scrypt(password, salt, 64)).toString('hex')}`;
  const user = await prisma.user.create({ data: { email, passwordHash, name: 'Business Login Smoke' } });

  const firstSession = await login();
  assert(firstSession.userId === user.id, 'first login returned the wrong user');

  const start = await postJson('/api/business/diagnostic/start', {}, firstSession.cookie);
  assert(start.ok, `diagnostic start failed (${start.status})`);

  const answers = {
    industryKey: 'services',
    businessModelKey: 'b2b',
    employeeRangeKey: '6_15',
  };
  const save = await fetch(new URL('/api/business/diagnostic', baseUrl), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: firstSession.cookie },
    body: JSON.stringify({ answers }),
  });
  const savedBody = await save.json();
  assert(save.ok, `answer save failed (${save.status}): ${JSON.stringify(savedBody)}`);
  assert(savedBody.diagnostic?.completionPercent > 0, 'saved draft has no progress');

  const logout = await postJson('/api/auth/logout', {}, firstSession.cookie);
  assert(logout.ok, `logout failed (${logout.status})`);

  const secondSession = await login();
  assert(secondSession.userId === user.id, 'second login returned the wrong user');
  const restore = await fetch(new URL('/api/business/diagnostic', baseUrl), {
    headers: { Cookie: secondSession.cookie },
  });
  const restoredBody = await restore.json();
  assert(restore.ok, `draft restore failed (${restore.status}): ${JSON.stringify(restoredBody)}`);
  assert(restoredBody.diagnostic?.status === 'IN_PROGRESS', 'restored draft is not in progress');
  assert(
    Object.entries(answers).every(([key, value]) => restoredBody.diagnostic.answers?.[key] === value),
    'restored answers do not match the saved draft',
  );
  assert(
    restoredBody.diagnostic.completionPercent === savedBody.diagnostic.completionPercent,
    'restored progress does not match the saved progress',
  );

  console.log(JSON.stringify({ ok: true, logoutLoginRestore: true, userId: user.id }, null, 2));
} finally {
  await prisma.user.deleteMany({ where: { email } });
  await prisma.$disconnect();
}
