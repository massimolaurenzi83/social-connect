import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { argomenti, fonti } = JSON.parse(readFileSync(new URL('../catalogo.json', import.meta.url), 'utf8'));
const sotto = argomenti.flatMap(a => a.sotto.map(s => s.id));

test('14 argomenti e 42 sotto-argomenti, tutti diversi', () => {
  assert.equal(argomenti.length, 14); assert.equal(sotto.length, 42); assert.equal(new Set(sotto).size, 42);
});
test('i sotto-argomenti sono quelli di oggi, così le preferenze si conservano', () => {
  const vecchi = JSON.parse(readFileSync(new URL('../../data/catalog.json', import.meta.url), 'utf8')).categories.map(c => c.id).filter(c => c !== 'social');
  assert.deepEqual([...sotto].sort(), vecchi.sort());
});
test('fonti complete, uniche e in https', () => {
  assert.equal(new Set(fonti.map(f => f.id)).size, fonti.length);
  for (const f of fonti) {
    assert.ok(f.nome && sotto.includes(f.sotto) && f.limite >= 3 && f.home.startsWith('https://'), f.id);
    assert.ok({ rss: f.url?.startsWith('https://'), youtube: f.canale, telegram: f.canale, bluesky: f.profilo, mastodon: f.profilo }[f.tipo], f.id);
  }
});
test('almeno 2 fonti per argomento, e tutti i sotto-argomenti hanno una fonte', () => {
  for (const a of argomenti) assert.ok(fonti.filter(f => a.sotto.some(s => s.id === f.sotto)).length >= 2, a.id);
  for (const s of sotto) assert.ok(fonti.some(f => f.sotto === s), s);
});
