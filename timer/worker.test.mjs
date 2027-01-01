import test from 'node:test';
import assert from 'node:assert/strict';
import { avvia } from './worker.js';

const env = { GITHUB_TOKEN: 'segreto', REPO: 'a/b', WORKFLOW: 'x.yml' };

test('chiede a GitHub di avviare il lavoro su main', async () => {
  let r;
  await avvia(env, async (url, o) => { r = { url, o }; return new Response(null, { status: 204 }); });
  assert.equal(r.url, 'https://api.github.com/repos/a/b/actions/workflows/x.yml/dispatches');
  assert.equal(r.o.method, 'POST');
  assert.equal(JSON.parse(r.o.body).ref, 'main');
  assert.equal(r.o.headers.Authorization, 'Bearer segreto');
  assert.ok(r.o.headers['User-Agent']);
});

test('codice scaduto: errore chiaro, senza mostrare il codice', async () => {
  await assert.rejects(
    avvia(env, async () => new Response('Bad credentials', { status: 401 })),
    e => /401/.test(e.message) && !e.message.includes('segreto'));
});
