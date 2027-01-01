import test from 'node:test';
import assert from 'node:assert/strict';
import * as viste from '../../app/js/viste.js';
import { iniziali } from '../../app/js/stato.js';

const CATTIVO = `"><img src=x onerror=alert(1)>'</h2><script>alert(1)</script>`;
const storia = (extra = {}) => ({ id: CATTIVO, argomento: CATTIVO, sotto: CATTIVO, titolo: CATTIVO, estratto: CATTIVO, data: '2027-01-01T10:00:00Z', aggiornata: '2027-01-01T10:00:00Z', foto: { url: `https://a.it/x');background:url(https://spia.it/?'"><b>.jpg`, larghezza: 900, altezza: 500 }, video: null, fonti: `3${CATTIVO}`,
  principale: { tipo: 'post', rete: CATTIVO, fonte: CATTIVO, url: 'javascript:alert(1)' }, altri: [{ tipo: 'testata', fonte: CATTIVO, titolo: CATTIVO, url: 'javascript:alert(1)', data: 'x' }, { tipo: 'video', fonte: CATTIVO, titolo: CATTIVO, url: 'https://y', data: 'x', video: { youtube: CATTIVO } }], ...extra });
const pulita = (html, dove) => {
  assert.ok(!/<script|<b>\.jpg|<img src=x/.test(html), dove + ': codice nella pagina');
  assert.ok(!/javascript:/i.test(html), dove + ': link pericoloso');
  for (const [, stile] of html.matchAll(/style="([^"]*)"/g)) assert.ok((stile.replace(/&#39;/g, "'").match(/url\(/g) ?? []).length <= 1 && !/spia\.it[^%]*'\)/.test(stile.replace(/&#39;/g, "'").slice(0, -2)), dove + ': stile forzato ' + stile);
};
test('testi ostili restano testo in ogni schermata', () => {
  const foto = storia(), video = storia({ video: { youtube: CATTIVO, breve: CATTIVO } }), nude = storia({ foto: null }), salvate = new Set();
  for (const [n, s] of Object.entries({ foto, video, nude })) {
    pulita(viste.carta({ tipo: 'storia', s }, 0, salvate), 'carta ' + n); pulita(viste.riquadro(s, 0), 'riquadro ' + n); pulita(viste.salvata(s, 1), 'salvata ' + n);
    pulita(viste.scheda(s, { vicine: [foto, nude], salvata: false, lettore: true }), 'scheda ' + n);
  }
  pulita(viste.segui({ prefs: { ...iniziali(), parole: [CATTIVO] }, storie: [foto], fonti: [{ id: 'a', nome: CATTIVO, tipo: 'rss', sotto: CATTIVO }] }), 'segui');
  pulita(viste.esplora(CATTIVO, 'tutto'), 'esplora'); pulita(viste.binario([{ id: CATTIVO, nome: CATTIVO }], ''), 'binario');
  pulita(viste.commenti([{ uri: 'at://' + CATTIVO, likeCount: CATTIVO, author: { handle: CATTIVO, displayName: CATTIVO, avatar: 'javascript:alert(1)' }, record: { text: CATTIVO, createdAt: 'x' } }]), 'commenti');
});
