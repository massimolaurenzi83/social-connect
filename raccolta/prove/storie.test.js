import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { SOGLIA, analizza, candidate, raggruppa } from '../src/storie.js';

const { coppie, contenuti } = JSON.parse(gunzipSync(readFileSync(new URL('./coppie.json.gz', import.meta.url))));
const c = (id, titolo, extra = {}) => ({ id, fonte: id.split(':')[0], nome: id.split(':')[0], tipo: 'testata', sotto: 'notizie', titolo, estratto: '', url: `https://${id.split(':')[0]}.it/${id.split(':')[1]}`, data: '2027-01-01T10:00:00.000Z', foto: null, video: null, ...extra });
const storiaDi = (storie, id) => storie.find(s => s.membri.some(m => m.id === id));

test('coppie controllate a mano: almeno 95 unioni giuste su 100 e almeno 7 storie vere su 10 trovate', () => {
  const s = new Map(candidate(analizza(contenuti)).map(x => [[contenuti[x.i].id, contenuti[x.j].id].sort().join(), x.s]));
  const unite = coppie.filter(x => (s.get([x.a, x.b].sort().join()) ?? 0) >= SOGLIA);
  const giuste = unite.filter(x => x.stessa).length, vere = coppie.filter(x => x.stessa).length;
  assert.ok(coppie.length >= 200); assert.ok(giuste / unite.length >= 0.95, `precisione ${giuste}/${unite.length}`);
  assert.ok(giuste / vere >= 0.7, `trovate ${giuste}/${vere}`);
});
test('due trattative diverse della stessa squadra restano separate', () => {
  const r = raggruppa([...contenuti, c('uno:1', 'Napoli, trattativa con il Brighton per Mitoma: le cifre'), c('due:1', 'Napoli, trattativa con il Lione per Fofana: le cifre')]);
  assert.notEqual(storiaDi(r, 'uno:1').id, storiaDi(r, 'due:1').id);
});
test('rubriche con lo stesso nome non diventano una storia', () => {
  const r = raggruppa([...contenuti, c('uno:1', 'Oroscopo di Paolo Fox, sabato 2 gennaio 2027'), c('due:1', 'Oroscopo Paolo Fox oggi 2 gennaio 2027: Ariete in forma')]);
  assert.notEqual(storiaDi(r, 'uno:1').id, storiaDi(r, 'due:1').id);
});
test('stesso articolo da testata e canale: una storia sola, conta una fonte', () => {
  const r = raggruppa([...contenuti, c('uno:1', 'Un titolo qualsiasi'), c('canale:9', 'Parole del tutto diverse', { tipo: 'post', url: 'https://t.me/canale/9', articolo: 'https://uno.it/1' })]);
  const s = storiaDi(r, 'uno:1');
  assert.equal(s, storiaDi(r, 'canale:9')); assert.equal(s.fonti, 1); assert.equal(s.principale.id, 'uno:1'); assert.equal(s.altri.length, 1);
});
test('il codice della storia resta quando arrivano altre fonti e cambia la principale', () => {
  const a = c('uno:1', 'Gelsomina Vezzanotti eletta sindaca di Borgorosso'), b = c('due:1', 'Borgorosso, Gelsomina Vezzanotti eletta nuova sindaca', { foto: { url: 'https://due.it/f.jpg', larghezza: 900, altezza: 500 } });
  const prima = storiaDi(raggruppa([...contenuti, a]), 'uno:1');
  const dopo = storiaDi(raggruppa([...contenuti, a, b], { storie: { 'uno:1': prima.id } }), 'uno:1');
  assert.equal(dopo.id, prima.id); assert.equal(dopo.principale.id, 'due:1'); assert.equal(dopo.fonti, 2);
});
test('nessun codice ripetuto e nessun contenuto perso', () => {
  const r = raggruppa(contenuti);
  assert.equal(new Set(r.map(s => s.id)).size, r.length);
  assert.equal(r.reduce((n, s) => n + s.membri.length, 0), contenuti.length);
});
