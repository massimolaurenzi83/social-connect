import test from 'node:test';
import assert from 'node:assert/strict';
import { ARGOMENTI, argomentoDi } from '../../app/js/argomenti.js';
import { componi, filtra, mescola, punteggio, tipoDi, contieneParola } from '../../app/js/ordine.js';
import { iniziali, migra } from '../../app/js/stato.js';
import { chiavi, pertinenti } from '../../app/js/commenti.js';
import { creaDati } from '../../app/js/dati.js';
import { esc, sicuro, fa } from '../../app/js/testo.js';
import { LINGUE } from '../../app/js/testi.js';
import { readFileSync } from 'node:fs';

const adesso = Date.parse('2027-01-01T20:00:00Z');
let n = 0;
const s = (extra = {}) => ({ id: 's_' + ++n, argomento: 'notizie', sotto: 'mondo', titolo: 'Titolo ' + n, estratto: '', data: new Date(adesso - n * 6e4).toISOString(), aggiornata: new Date(adesso - n * 6e4).toISOString(), foto: { url: 'https://a.it/f.jpg', larghezza: 900, altezza: 500 }, video: null, fonti: 1, principale: { tipo: 'testata', fonte: 'F' + n, url: 'https://a.it/' + n }, altri: [], ...extra });
const video = e => s({ video: { youtube: 'abcdefghijk' }, principale: { tipo: 'video', fonte: 'V' + n, url: 'https://y' }, ...e });
const post = e => s({ principale: { tipo: 'post', rete: 'telegram', fonte: 'P' + n, url: 'https://t.me/x/1' }, ...e });
const parole = e => s({ foto: null, ...e });

const luce = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrasto = (a, b) => { const [x, y] = [luce(a), luce(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
test('colori: 14 argomenti, testo leggibile su entrambi i toni, nessuna coppia uguale', () => {
  assert.equal(ARGOMENTI.length, 14);
  for (const a of ARGOMENTI) for (const t of [a.colore, a.colore2]) assert.ok(contrasto(t, a.testo) >= 4.5, `${a.id} ${t} ${contrasto(t, a.testo).toFixed(2)}`);
  assert.equal(new Set(ARGOMENTI.map(a => a.colore)).size, 14);
});
test('argomenti dell\'app uguali a quelli della raccolta', () => {
  const c = JSON.parse(readFileSync(new URL('../../raccolta/catalogo.json', import.meta.url)));
  assert.deepEqual(ARGOMENTI.map(a => [a.id, a.sotto]), c.argomenti.map(a => [a.id, a.sotto.map(x => x.id)]));
  assert.equal(argomentoDi('tennis'), 'sport');
});
test('mescola: una scheda su tre è video o post, mai due argomenti o due schede di sole parole di fila', () => {
  const l = mescola([...Array.from({ length: 30 }, (_, i) => s({ argomento: ['notizie', 'sport', 'calcio'][i % 3] })), ...Array.from({ length: 10 }, () => parole({ argomento: 'viaggi' })), ...Array.from({ length: 14 }, (_, i) => video({ argomento: ['cinema', 'scienza'][i % 2] })), ...Array.from({ length: 6 }, () => post({ argomento: 'tecnologia' }))]);
  assert.equal(l.length, 60); assert.equal(new Set(l.map(x => x.id)).size, 60);
  const primi = l.slice(0, 45);
  for (let i = 1; i < primi.length; i++) { assert.notEqual(primi[i].argomento, primi[i - 1].argomento); assert.ok(!(tipoDi(primi[i]) === 'parole' && tipoDi(primi[i - 1]) === 'parole')); }
  const speciali = primi.filter(x => ['video', 'post'].includes(tipoDi(x))).length; assert.ok(speciali >= 14 && speciali <= 20, String(speciali));
});
test('punteggio: contano novità, fonti, parole seguite e argomenti aperti', () => {
  const p = iniziali(), base = s({ data: new Date(adesso - 36e5).toISOString() });
  const v = (x, q = p) => punteggio({ ...base, ...x }, q, adesso);
  assert.ok(v({}) > v({ data: new Date(adesso - 30 * 36e5).toISOString() })); assert.ok(v({ fonti: 5 }) > v({}));
  assert.ok(v({ titolo: 'La Roma vince' }, { ...p, parole: ['Roma'] }) > v({})); assert.ok(v({}, { ...p, affinita: { mondo: 9 } }) > v({}));
});
test('filtro: argomenti, fonti tolte, persone e contenuti nascosti', () => {
  const a = s({ sotto: 'tennis', argomento: 'sport' }), b = s(), p = iniziali();
  assert.equal(filtra([a, b], p).length, 2);
  assert.deepEqual(filtra([a, b], { ...p, seguiti: ['tennis'] }), [a]);
  assert.deepEqual(filtra([a, b], { ...p, fontiTolte: [b.principale.fonte] }), [a]);
  assert.deepEqual(filtra([a, b], { ...p, nascosti: { persone: [], contenuti: [a.id] } }), [b]);
  const c = s({ principale: { tipo: 'testata', fonte: 'Tolta', url: 'https://x' }, altri: [{ tipo: 'testata', fonte: 'Resta', titolo: 'Altro titolo', url: 'https://r', data: a.data }] });
  const [r] = filtra([c], { ...p, fontiTolte: ['Tolta'] }); assert.equal(r.principale.fonte, 'Resta'); assert.equal(r.titolo, 'Altro titolo'); assert.equal(r.foto, null);
});
test('componi: nuove, "sei in pari", poi le precedenti; alla prima visita l\'invito è la terza scheda', () => {
  const nuove = [s(), s(), s()], vecchie = [s({ data: '2027-01-01T01:00:00Z', aggiornata: '2027-01-01T01:00:00Z' }), s({ data: '2027-01-01T02:00:00Z', aggiornata: '2027-01-01T02:00:00Z' })];
  const r = componi([...vecchie, ...nuove], { ...iniziali(), invito: false }, { adesso, ultimaVisita: Date.parse('2027-01-01T10:00:00Z') });
  assert.deepEqual(r.map(x => x.tipo), ['storia', 'storia', 'storia', 'pari', 'storia', 'storia']);
  assert.ok(r.slice(0, 3).every(x => nuove.includes(x.s)));
  assert.equal(componi(nuove, iniziali(), { adesso, ultimaVisita: 0 })[2].tipo, 'invito');
  assert.ok(!componi(nuove, iniziali(), { adesso, ultimaVisita: 0 }).some(x => x.tipo === 'pari'));
  assert.equal(componi(nuove, { ...iniziali(), invito: false }, { adesso, ultimaVisita: adesso })[0].tipo, 'pari');
});
test('parole seguite: senza accenti e maiuscole, solo parole intere', () => {
  assert.ok(contieneParola('Perché l\'AS Roma vince', 'as roma')); assert.ok(contieneParola('Città in festa', 'citta'));
  assert.ok(!contieneParola('Il romanzo dell\'anno', 'roma')); assert.ok(!contieneParola('Ciao', '  '));
});
test('preferenze del sito attuale conservate', () => {
  const p = migra({ onboarded: true, topics: ['tennis', 'social', 'notizie', 'inesistente'], interests: ['AS Roma'], affinity: { categories: { tennis: 4, social: 2 } }, lock: { credentialId: 'x' },
    saved: [{ id: 'geopop:1', title: 'Il ponte', url: 'https://youtube.com/watch?v=abcdefghijk', videoId: 'abcdefghijk', image: 'https://i.ytimg.com/a.jpg', source: 'Geopop', category: 'scienza', date: '2026-12-01T00:00:00Z', summary: 'x' }, { id: 'rotto' }] });
  assert.deepEqual(p.seguiti, ['tennis', 'notizie']); assert.deepEqual(p.parole, ['AS Roma']); assert.deepEqual(p.affinita, { tennis: 4 }); assert.equal(p.impostazioni.blocco, false);
  assert.equal(p.salvati.length, 1); assert.equal(p.salvati[0].argomento, 'scienza'); assert.equal(p.salvati[0].video.youtube, 'abcdefghijk'); assert.equal(p.invito, false);
  assert.equal(migra({}).seguiti, null); assert.deepEqual(migra(null), iniziali());
});
test('commenti: solo pertinenti, apprezzati, senza avvisi e senza persone nascoste', () => {
  const p = (text, e = {}) => ({ uri: 'at://d/app.bsky.feed.post/' + text.length, author: { handle: 'a.it', displayName: 'A' }, record: { text, createdAt: new Date(adesso - 36e5).toISOString() }, likeCount: 5, labels: [], ...e });
  const t = { titolo: 'Musetti batte Djokovic e vince il Six Kings Slam', data: new Date(adesso - 2 * 36e5).toISOString() }; assert.ok(chiavi(t.titolo).includes('Djokovic'));
  const ok = p('Che partita Musetti contro Djokovic, mai visto giocare così');
  const r = pertinenti([ok, p('Buon anno a tutti da Djokovic'), p('Musetti Djokovic spettacolo vero davvero', { likeCount: 1 }), p('Musetti Djokovic con avviso sul contenuto', { labels: [{}] }), p('Musetti Djokovic commento di persona nascosta', { author: { handle: 'via.it' } }), p('Musetti Djokovic vecchio commento di un mese fa', { record: { text: 'Musetti Djokovic vecchio commento di un mese fa', createdAt: '2026-11-01T00:00:00Z' } })], t, ['via.it'], adesso);
  assert.deepEqual(r, [ok]);
  const su = (titolo, testo) => pertinenti([p(testo)], { titolo, data: t.data }, [], adesso).length;
  assert.equal(su('Salvini attacca il governo: il discorso di Matteo Salvini a Pontida', 'Non sopporto più Matteo Salvini e le sue uscite'), 0, 'nome e cognome non bastano');
  assert.equal(su('Salvini attacca il governo: il discorso di Matteo Salvini a Pontida', 'Il discorso di Salvini a Pontida è stato lunghissimo'), 1);
  for (const x of ['È morto Ettore Salvini, il padre di Matteo aveva 81 anni', 'Milano, molestata dopo il concerto in Duomo', 'Cagliari, uccide la moglie e chiama il 112', 'Strage di migranti al largo della Tunisia']) assert.equal(su(x, x + ' ' + x), 0, x);
  assert.equal(pertinenti([p('Musetti Djokovic, post uscito ben prima della notizia', { record: { text: 'Musetti Djokovic, post uscito ben prima della notizia', createdAt: new Date(adesso - 40 * 36e5).toISOString() } })], t, [], adesso).length, 0);
});
const magazzino = () => { const m = new Map(); return { m, leggi: async k => m.get(k) ?? null, scrivi: async (k, v) => void m.set(k, v) }; };
const indice = { versione: 1, aggiornato: '2027-01-01T20:00:00Z', argomenti: [], fonti: [] };
test('dati: prova la riserva, ricorda la copia e la usa senza rete', async () => {
  const chieste = [], dep = magazzino();
  const rete = async u => { chieste.push(u); if (u.startsWith('uno/')) return { ok: false, status: 404 }; return { ok: true, json: async () => u.includes('indice') ? indice : { versione: 1, aggiornato: indice.aggiornato, storie: [s({ argomento: u.match(/argomenti\/(\w+)/)[1] })] } }; };
  const d = creaDati({ basi: ['uno/', 'due/'], rete, magazzino: dep });
  const r = await d.scarica(); assert.equal(r.storie.length, 14); assert.equal(r.aggiornato, indice.aggiornato);
  const senza = creaDati({ basi: ['uno/', 'due/'], rete: async () => { throw new Error('offline'); }, magazzino: dep });
  await assert.rejects(senza.scarica()); assert.equal((await senza.copia()).storie.length, 14);
});
test('dati: versione più nuova segnalata, un argomento mancante non blocca gli altri', async () => {
  const nuova = creaDati({ basi: ['a/'], rete: async () => ({ ok: true, json: async () => ({ ...indice, versione: 2 }) }), magazzino: magazzino() });
  await assert.rejects(nuova.scarica(), e => e.daAggiornare === true);
  const d = creaDati({ basi: ['a/'], rete: async u => u.includes('sport') ? { ok: false, status: 500 } : { ok: true, json: async () => u.includes('indice') ? indice : { storie: [s()] } }, magazzino: magazzino() });
  assert.equal((await d.scarica()).storie.length, 13);
});
test('testi: niente codice, solo https, tempi leggibili, stesse voci in ogni lingua', () => {
  assert.equal(esc('<img onerror="x">\''), '&#60;img onerror=&#34;x&#34;&#62;&#39;'); assert.equal(sicuro('javascript:alert(1)'), ''); assert.equal(sicuro('http://a.it/x'), 'https://a.it/x');
  assert.equal(fa(new Date(adesso - 5 * 6e4), adesso, 'it'), '5 min fa'); assert.equal(fa(new Date(adesso - 3 * 36e5), adesso, 'it'), '3 h fa');
  assert.deepEqual(Object.keys(LINGUE.en).sort(), Object.keys(LINGUE.it).sort());
});
