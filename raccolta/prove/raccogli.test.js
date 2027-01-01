import test from 'node:test';
import assert from 'node:assert/strict';
import { giro, leggiMemoria, scriviMemoria } from '../src/raccogli.js';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const catalogo = { versione: 1, argomenti: [{ id: 'notizie', nome: 'Notizie', sotto: [{ id: 'notizie', nome: 'x' }, { id: 'mondo', nome: 'Mondo' }] }], fonti: [
  { id: 'uno', nome: 'Uno', tipo: 'rss', sotto: 'notizie', url: 'https://uno.it/rss', home: 'https://uno.it', limite: 3 },
  { id: 'due', nome: 'Due', tipo: 'rss', sotto: 'mondo', url: 'https://due.it/rss', home: 'https://due.it', limite: 3 }] };
const adesso = Date.parse('2027-01-01T21:00:00Z');
const feed = (...voci) => `<rss><channel>${voci.map(([t, u, d = 'Fri, 01 Jan 2027 20:00:00 GMT']) => `<item><title>${t}</title><link>${u}</link><pubDate>${d}</pubDate></item>`).join('')}</channel></rss>`;
const rete = pagine => ({ prendi: async u => { if (pagine[u] == null) throw new Error('risposta 500'); return { testo: pagine[u], url: u }; }, prendiByte: async () => { throw new Error('404'); } });
const nuova = () => leggiMemoria('/non/esiste');
const vai = (pagine, memoria, quando = adesso, blocchi = { persone: [], contenuti: [] }) => giro({ catalogo, blocchi, memoria, adesso: quando, ...rete(pagine) });
const titoli = f => f['argomenti/notizie.json'].storie.map(s => s.titolo).sort();

test('una fonte guasta non ferma le altre e conserva i contenuti di prima', async () => {
  const memoria = await nuova();
  await vai({ 'https://uno.it/rss': feed(['Alfa', 'https://uno.it/a']), 'https://due.it/rss': feed(['Beta', 'https://due.it/b']) }, memoria);
  const f = await vai({ 'https://uno.it/rss': '<html>errore</html>', 'https://due.it/rss': feed(['Gamma', 'https://due.it/c']) }, memoria, adesso + 3e5);
  assert.deepEqual(titoli(f), ['Alfa', 'Beta', 'Gamma']);
  const s = Object.fromEntries(f['stato.json'].fonti.map(x => [x.id, x]));
  assert.equal(s.uno.ok, false); assert.match(s.uno.errore, /nessun contenuto/); assert.equal(s.uno.guastaDa, new Date(adesso + 3e5).toISOString()); assert.equal(s.due.ok, true);
});
test('tutte le fonti guaste: errore, niente da pubblicare', async () => assert.rejects(vai({}, await nuova()), /nessuna fonte/));
test('memoria assente o rovinata: si riparte da zero', async () => {
  const cartella = await mkdtemp(join(tmpdir(), 'mem-'));
  await writeFile(join(cartella, 'memoria.json.gz'), 'rovinata');
  assert.deepEqual(await leggiMemoria(cartella), await nuova());
});
test('la memoria scritta si rilegge uguale', async () => {
  const cartella = await mkdtemp(join(tmpdir(), 'mem-')), memoria = await nuova();
  await vai({ 'https://uno.it/rss': feed(['Alfa', 'https://uno.it/a']) }, memoria);
  await scriviMemoria(cartella, memoria); assert.deepEqual(await leggiMemoria(cartella), JSON.parse(JSON.stringify(memoria)));
});
test('la data non avanza se la testata ripubblica, e i contenuti vecchi escono', async () => {
  const memoria = await nuova();
  await vai({ 'https://uno.it/rss': feed(['Alfa', 'https://uno.it/a']) }, memoria);
  const f = await vai({ 'https://uno.it/rss': feed(['Alfa aggiornato', 'https://uno.it/a', 'Fri, 01 Jan 2027 20:59:00 GMT'], ['Vecchio', 'https://uno.it/v', 'Mon, 01 Dec 2026 10:00:00 GMT']) }, memoria);
  const s = f['argomenti/notizie.json'].storie;
  assert.deepEqual(s.map(x => [x.titolo, x.data]), [['Alfa aggiornato', '2027-01-01T20:00:00.000Z']]);
});
test('stesso articolo in due feed: una volta sola, con l\'argomento più preciso', async () => {
  const f = await vai({ 'https://uno.it/rss': feed(['Alfa', 'https://uno.it/a?utm_source=x']), 'https://due.it/rss': feed(['Alfa', 'https://uno.it/a']) }, await nuova());
  const s = f['argomenti/notizie.json'].storie; assert.equal(s.length, 1); assert.equal(s[0].sotto, 'mondo'); assert.equal(s[0].fonti, 1);
});
test('ciò che è bloccato non compare da nessuna parte', async () => {
  const f = await vai({ 'https://uno.it/rss': feed(['Alfa', 'https://uno.it/a'], ['Beta', 'https://uno.it/b']) }, await nuova(), adesso, { persone: [], contenuti: ['https://uno.it/a'] });
  assert.deepEqual(titoli(f), ['Beta']); assert.ok(!JSON.stringify(f['avvisi.json']).includes('Alfa'));
});
