import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { costruisci } from '../src/uscita.js';
import { offerta, sottoDaIndirizzo } from '../src/regole.js';

const catalogo = JSON.parse(readFileSync(new URL('../catalogo.json', import.meta.url)));
const adesso = Date.parse('2027-01-01T21:00:00Z');
const contenuto = (n, extra = {}) => ({ id: 'ansa:' + n, fonte: 'ansa', nome: 'ANSA', tipo: 'testata', sotto: 'tennis', titolo: 'Titolo ' + n, estratto: 'E', url: 'https://ansa.it/' + n, data: new Date(adesso - n * 6e4).toISOString(), foto: null, video: null, ...extra });
const storia = (n, extra = {}) => { const p = contenuto(n, extra); return { id: 's_' + n, principale: p, altri: [], membri: [p], fonti: 1, data: p.data }; };
const file = (storie, altro = {}) => costruisci({ catalogo, storie, stato: {}, blocchi: { persone: [], contenuti: [] }, adesso, ...altro });

test('struttura dei file come nel progetto', () => {
  const f = file([storia(1)]);
  assert.deepEqual(Object.keys(f).filter(k => !k.startsWith('argomenti/')).sort(), ['avvisi.json', 'blocchi.json', 'indice.json', 'stato.json']);
  assert.equal(Object.keys(f).filter(k => k.startsWith('argomenti/')).length, 14);
  assert.equal(f['indice.json'].versione, 1); assert.equal(f['indice.json'].aggiornato, new Date(adesso).toISOString());
  const [s] = f['argomenti/sport.json'].storie;
  assert.deepEqual(s, { id: 's_1', argomento: 'sport', sotto: 'tennis', titolo: 'Titolo 1', estratto: 'E', data: s.data, aggiornata: s.data, foto: null, video: null, fonti: 1, principale: { tipo: 'testata', fonte: 'ANSA', url: 'https://ansa.it/1' }, altri: [] });
});
test('le altre fonti portano titolo, link e data', () => {
  const s = storia(1), v = contenuto(2, { id: 'yt:2', fonte: 'skytg24', nome: 'Sky TG24', tipo: 'video', video: { youtube: 'abcdefghijk' }, url: 'https://www.youtube.com/watch?v=abcdefghijk' });
  s.altri = [v]; s.membri.push(v); s.fonti = 2;
  const [x] = file([s])['argomenti/sport.json'].storie;
  assert.deepEqual(x.altri, [{ tipo: 'video', fonte: 'Sky TG24', titolo: 'Titolo 2', url: v.url, data: v.data, video: { youtube: 'abcdefghijk' } }]);
});
test('l\'argomento preciso vince su quello generico', () => {
  const s = storia(1, { sotto: 'notizie' }); s.membri.push(contenuto(2, { sotto: 'notizie' }), contenuto(3, { sotto: 'calcio' }));
  assert.equal(file([s])['argomenti/calcio.json'].storie.length, 1);
});
test('60 storie per argomento, e ogni sotto-argomento ha il suo posto', () => {
  const molte = Array.from({ length: 200 }, (_, n) => storia(n + 1, { sotto: 'sport' })), poche = [storia(900), storia(901)];
  const s = file([...molte, ...poche])['argomenti/sport.json'].storie;
  assert.equal(s.length, 60); assert.equal(s.filter(x => x.sotto === 'tennis').length, 2);
  assert.ok(s.every((x, i) => !i || s[i - 1].data >= x.data));
});
test('video e post hanno posti riservati anche se le testate sono più recenti', () => {
  const testate = Array.from({ length: 200 }, (_, n) => storia(n + 1, { sotto: 'calcio' }));
  const video = Array.from({ length: 20 }, (_, n) => storia(500 + n, { sotto: 'calcio', tipo: 'video', video: { youtube: 'abcdefghijk' } })), post = Array.from({ length: 20 }, (_, n) => storia(600 + n, { sotto: 'calcio', tipo: 'post', rete: 'telegram' }));
  const s = file([...testate, ...video, ...post])['argomenti/calcio.json'].storie;
  assert.equal(s.length, 60); assert.equal(s.filter(x => x.video).length, 12); assert.equal(s.filter(x => x.principale.tipo === 'post').length, 8);
});
test('avvisi sotto i 40 KB anche con 2.000 storie, prima quelle con più fonti', () => {
  const storie = Array.from({ length: 2000 }, (_, n) => ({ ...storia(n % 1400 + 1, { titolo: 'Un titolo lungo come quelli veri delle testate, numero ' + n }), id: 's_' + n, fonti: n === 1399 ? 5 : 1 }));
  const a = file(storie)['avvisi.json'];
  assert.ok(Buffer.byteLength(JSON.stringify(a)) < 40000); assert.deepEqual(a.campi, ['id', 'titolo', 'sotto', 'fonti', 'minuto']);
  assert.equal(a.storie[0][0], 's_1399'); assert.equal(a.storie[0][3], 5); assert.ok(a.storie.length > 280, String(a.storie.length));
});
test('le offerte commerciali si riconoscono, le notizie sui prezzi no', () => {
  for (const t of ['Nuova VPN senza limiti: c\'è Surfshark in promo a 2,09 euro', 'Ravensburger Labyrinth Super Mario, due giochi a soli 41,35€', 'Echo Dot al minimo storico su Amazon', 'Cuffie Sony in offerta: sconto del 40%', 'UGREEN NASync DH2300 con UPS a 274,03€ per proteggere i file', 'Fonti preferite di Google: aggiungi subito FcInterNews.it', 'Le notizie sul tuo telefono: iscriviti al canale WhatsApp di FcInterNews', 'Seguici su Telegram per non perdere le novità']) assert.ok(offerta(t), t);
  for (const t of ['Bollette, sconto in arrivo: 200 euro per le famiglie', 'Dazi al 35% sulle auto dal Canada', 'Juve, offerta di 40 milioni per Bernasconi', 'Sciopero dei treni: cosa sapere', 'Benzina, il self torna sotto 1,80 euro', 'WhatsApp cambia i canali: cosa succede', 'Meta chiude la newsletter dei giornalisti']) assert.ok(!offerta(t), t);
});
test('l\'indirizzo dell\'articolo dice l\'argomento', () => {
  assert.equal(sottoDaIndirizzo('https://www.ansa.it/sito/notizie/sport/tennis/2027/01/01/x.html', 'notizie'), 'tennis');
  assert.equal(sottoDaIndirizzo('https://www.repubblica.it/esteri/2027/01/01/news/x', 'notizie'), 'mondo');
  assert.equal(sottoDaIndirizzo('https://www.repubblica.it/cronaca/sport-e-salute', 'notizie'), 'cronaca');
  assert.equal(sottoDaIndirizzo('https://www.ansa.it/x.html', 'notizie'), 'notizie');
  assert.equal(sottoDaIndirizzo('https://www.hdblog.it/sport/x', 'tecnologia'), 'tecnologia');
});
