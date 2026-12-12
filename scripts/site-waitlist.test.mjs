import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { waitlist as submit } from './site-waitlist.mjs';

const origin = 'https://atlas.example.invalid';
const waitlist = (request, env) => submit(request, env, origin);
const endpoint = `${origin}/api/waitlist`;
const valid = '{"email":" ATLAS-QA@EXAMPLE.INVALID "}';
function request({
  method = 'POST',
  from = origin,
  type = 'application/json',
  body = valid,
  crossSite = false,
} = {}) {
  const headers = { Origin: from, 'Content-Type': type };
  if (crossSite) headers['Sec-Fetch-Site'] = 'cross-site';
  return new Request(endpoint, { method, headers, ...(method === 'POST' ? { body } : {}) });
}
function database(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(
    readFileSync(new URL('../web/waitlist/migrations/0000_waitlist.sql', import.meta.url), 'utf8'),
  );
  return {
    records: () =>
      db
        .prepare('SELECT email FROM waitlist_signups')
        .all()
        .map((row) => row.email),
    env: {
      WAITLIST_DB: {
        prepare: (sql) => ({
          bind: (email) => ({
            run: () => {
              db.prepare(sql).run(email);
              return { success: true };
            },
          }),
        }),
      },
    },
  };
}

test('valid signup saves once, even when a duplicate differs in casing', async (t) => {
  const { env, records } = database(t);
  for (const body of [valid, '{"email":"atlas-qa@example.invalid"}']) {
    const result = await waitlist(request({ body }), env);
    assert.equal(result.status, 200);
    assert.deepEqual(await result.json(), { ok: true });
  }
  assert.deepEqual(records(), ['atlas-qa@example.invalid']);
});

for (const [name, options, status] of [
  ['invalid email', { body: '{"email":"invalid"}' }, 400],
  ['malformed JSON', { body: '{' }, 400],
  ['oversize input', { body: 'x'.repeat(2049) }, 413],
  ['foreign origin', { from: 'https://example.invalid' }, 403],
  ['cross-site navigation', { crossSite: true }, 403],
  ['unsupported request type', { type: 'text/plain' }, 415],
  ['read request', { method: 'GET' }, 405],
]) {
  test(`${name} fails without storing anything`, async (t) => {
    const { env, records } = database(t);
    const result = await waitlist(request(options), env);
    assert.equal(result.status, status);
    assert.deepEqual(await result.json(), { ok: false });
    assert.deepEqual(records(), []);
  });
}

test('storage failures never return signup confirmation', async () => {
  const unavailable = await waitlist(request(), {});
  assert.equal(unavailable.status, 503);
  assert.deepEqual(await unavailable.json(), { ok: false });
});

test('basic form confirms from the write response, not a URL parameter', async (t) => {
  const { env, records } = database(t);
  const form = (body) => request({ body, type: 'application/x-www-form-urlencoded' });
  const invalid = await waitlist(form('email=invalid'), env);
  assert.equal(invalid.status, 400);
  assert.doesNotMatch(await invalid.text(), /on the waitlist/);
  assert.deepEqual(records(), []);
  const success = await waitlist(form('email=atlas-qa%40example.invalid'), env);
  assert.equal(success.status, 200);
  assert.match(success.headers.get('content-type'), /^text\/html/);
  assert.match(await success.text(), /on the waitlist/);
  assert.equal(success.headers.get('location'), null);
  assert.deepEqual(records(), ['atlas-qa@example.invalid']);
  const failed = await waitlist(form('email=atlas-qa%40example.invalid'), {});
  assert.equal(failed.status, 503);
  assert.doesNotMatch(await failed.text(), /on the waitlist/);
});
