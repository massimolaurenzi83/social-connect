import test from 'node:test';
import assert from 'node:assert/strict';
import { scegliFoto } from '../src/foto.js';

// Intestazione PNG minima con le misure volute.
const png = (l, a) => { const b = Buffer.alloc(33); Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').copy(b); b.writeUInt32BE(l, 16); b.writeUInt32BE(a, 20); b[24] = 8; b[25] = 6; return b; };
const c = (n, foto, extra = {}) => ({ id: 'f:' + n, fonte: 'f', tipo: 'testata', url: `https://a.it/${n}`, data: '2027-01-01T10:00:00Z', foto: foto && { url: foto, larghezza: 0, altezza: 0 }, video: null, ...extra });
const rete = (immagini, pagine = {}) => { const chieste = []; return { chieste,
  prendiByte: async u => { chieste.push(u); if (!immagini[u]) throw new Error('404'); return { byte: png(...immagini[u]) }; },
  prendi: async u => { chieste.push(u); return { testo: pagine[u] ?? '' }; } }; };
const vuota = () => ({ immagini: {}, anteprime: {} });
const poi = Date.now() + 60000;

test('accetta le foto grandi e orizzontali, rifiuta piccole e verticali', async () => {
  const r = rete({ 'https://a.it/ok.png': [1200, 675], 'https://a.it/p.png': [400, 300], 'https://a.it/v.png': [675, 1200] });
  const x = [c(1, 'https://a.it/ok.png'), c(2, 'https://a.it/p.png'), c(3, 'https://a.it/v.png')];
  await scegliFoto(x, { ...r, memoria: vuota(), scadenza: poi });
  assert.deepEqual(x.map(i => i.foto), [{ url: 'https://a.it/ok.png', larghezza: 1200, altezza: 675 }, null, null]);
});
test('la stessa foto su due articoli diversi sparisce da entrambi', async () => {
  const x = [c(1, 'https://a.it/ok.png'), c(2, 'https://a.it/ok.png')];
  await scegliFoto(x, { ...rete({ 'https://a.it/ok.png': [1200, 675] }), memoria: vuota(), scadenza: poi });
  assert.deepEqual(x.map(i => i.foto), [null, null]);
});
test('senza foto, o con una foto inadatta, usa l\'anteprima della pagina', async () => {
  const x = [c(1, null), c(2, 'https://a.it/p.png')];
  const pagine = { 'https://a.it/1': '<meta property="og:image" content="/og1.png">', 'https://a.it/2': "<meta content='https://a.it/og2.png?a=1&amp;b=2' property='og:image'>" };
  await scegliFoto(x, { ...rete({ 'https://a.it/p.png': [100, 100], 'https://a.it/og1.png': [1200, 630], 'https://a.it/og2.png?a=1&b=2': [1200, 630] }, pagine), memoria: vuota(), scadenza: poi });
  assert.deepEqual(x.map(i => i.foto?.url), ['https://a.it/og1.png', 'https://a.it/og2.png?a=1&b=2']);
});
test('quello che è già noto non si riscarica, nemmeno i rifiuti', async () => {
  const memoria = vuota(), immagini = { 'https://a.it/ok.png': [1200, 675], 'https://a.it/p.png': [10, 10] };
  await scegliFoto([c(1, 'https://a.it/ok.png'), c(2, 'https://a.it/p.png')], { ...rete(immagini), memoria, scadenza: poi });
  const r = rete(immagini), x = [c(1, 'https://a.it/ok.png'), c(2, 'https://a.it/p.png')];
  await scegliFoto(x, { ...r, memoria, scadenza: poi });
  assert.deepEqual(r.chieste, []); assert.equal(x[0].foto.larghezza, 1200); assert.equal(x[1].foto, null);
});
test('video YouTube: se manca la copertina grande prova le altre', async () => {
  const x = [c(1, 'https://i.ytimg.com/vi/abcdefghijk/maxresdefault.jpg', { tipo: 'video', video: { youtube: 'abcdefghijk' } })];
  await scegliFoto(x, { ...rete({ 'https://i.ytimg.com/vi/abcdefghijk/hq720.jpg': [1280, 720] }), memoria: vuota(), scadenza: poi });
  assert.equal(x[0].foto.url, 'https://i.ytimg.com/vi/abcdefghijk/hq720.jpg');
});
test('alla scadenza si ferma e non ricorda come rifiutate le foto non viste', async () => {
  const memoria = vuota(), x = [c(1, 'https://a.it/ok.png')];
  await scegliFoto(x, { ...rete({ 'https://a.it/ok.png': [1200, 675] }), memoria, scadenza: Date.now() - 1 });
  assert.equal(x[0].foto, null); assert.deepEqual(memoria.immagini, {});
});
