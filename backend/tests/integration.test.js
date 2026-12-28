const test = require('node:test');
const assert = require('node:assert/strict');

const BASE = process.env.TEST_API_BASE || 'http://localhost:5000/api/v1';

async function post(path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

test('health endpoint returns OK and x-request-id header', async () => {
  const res = await fetch(`${BASE}/health`, { signal: AbortSignal.timeout(10000) });
  assert.equal(res.status, 200);
  assert.ok(res.headers.get('x-request-id'));
  const data = await res.json();
  assert.equal(data.status, 'OK');
});

test('staff is blocked (403) from admin endpoints including CSV export', async () => {
  const staffLogin = await post('/training/auth/login', {
    email: 'staff@eazzio.local',
    password: 'Staff@12345',
  });
  assert.equal(staffLogin.status, 200);
  const sh = { Authorization: `Bearer ${staffLogin.data.token}` };

  const leadsRes = await fetch(`${BASE}/training/admin/leads`, { headers: sh, signal: AbortSignal.timeout(10000) });
  assert.equal(leadsRes.status, 403);

  const exportRes = await fetch(`${BASE}/training/admin/export/leads`, { headers: sh, signal: AbortSignal.timeout(10000) });
  assert.equal(exportRes.status, 403);
});

test('unauthenticated request to protected route returns 401', async () => {
  const res = await fetch(`${BASE}/training/admin/leads`, { signal: AbortSignal.timeout(10000) });
  assert.equal(res.status, 401);
});

test('public services catalog returns active services', async () => {
  const res = await fetch(`${BASE}/training/services`, { signal: AbortSignal.timeout(10000) });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.success, true);
  assert.ok(Array.isArray(data.services) && data.services.length > 0);
});
