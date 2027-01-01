// Riunisce i contenuti che raccontano la stessa storia. Nel dubbio non unisce.
import { codice } from './testo.js';

export const SOGLIA = 0.35; // scelta su 228 coppie vere: 97 unioni giuste su 100
const DEBOLE = 0.85, ORE = 36e5, FINESTRA = 72 * ORE;
const VUOTE = new Set(`a ad ai al alla alle allo agli anche ancora avere aveva c che chi ci co col come con contro cosa così cui d da dai dal dalla dalle dallo dagli de degli dei del dell della delle dello di dopo dove due e è ecco ed era erano essere fa fare fino fra fu gli ha hai hanno ho i il in io l la le lei li lo loro lui ma mai me meno mi mentre molto ne nei nel nell nella nelle nello negli no noi non nostro o ogni oggi ieri domani ora ore oltre per perché pero piu più poi prima primo qual quale quando quanto quasi quattro quella quelle quelli quello questa queste questi questo qui s se sei senza si sia sono sopra sotto sta stato stata stati su sua sue sui sul sulla sulle sullo suo suoi te ti tra tre tu tutta tutte tutti tutto un una uno va verso vi via voi
  anno anni giorno giorni mese mesi settimana nuovo nuova nuovi nuove grande diretta live video foto news notizie ultime ultima ultimo ultim aggiornamenti aggiornamento dice dicono detto parla spiega arriva arrivano torna fatto punto cosa vero caso guida migliori ecco the of and to in for is on gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre lunedi martedi mercoledi giovedi venerdi sabato domenica`.split(/\s+/).map(piatta));

function piatta(p) { return p.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
const radice = p => { const x = piatta(p); return x.length > 4 && !/\d/.test(x) ? x.replace(/[aeiou]{1,2}$/, '') : x; };

function parole(testo) {
  return [...String(testo).matchAll(/[\p{L}\p{N}]+/gu)].map(m => m[0])
    .filter(p => (p.length > 2 || /\d/.test(p)) && !VUOTE.has(piatta(p)));
}
// Un titolo Tutto Con Le Maiuscole non dice quali parole sono nomi.
const maiuscole = testo => { const p = [...testo.matchAll(/\p{L}{3,}/gu)].map(m => m[0]); return p.filter(x => /^\p{Lu}/u.test(x)).length / (p.length || 1) > 0.6; };

export const editore = c => {
  if (c.editore) return c.editore;
  const host = new URL(c.articolo ?? c.url).hostname.split('.').slice(-2).join('.');
  return /^(?:youtube\.com|t\.me|bsky\.app|mastodon\.)/.test(host) || c.tipo !== 'testata' && !c.articolo ? piatta(c.nome).replace(/\.\w+$|[^a-z0-9]/g, '') : host;
};

// Conta quanto è rara ogni parola e quali sono nomi, guardando tutti i contenuti insieme.
export function analizza(contenuti) {
  const quante = new Map(), nomi = new Map();
  const schede = contenuti.map(c => {
    const titolo = new Set(parole(c.titolo).map(radice)), estratto = new Set(parole(c.estratto).map(radice));
    for (const r of new Set([...titolo, ...estratto])) quante.set(r, (quante.get(r) ?? 0) + 1);
    for (const testo of [c.titolo, c.estratto]) {
      if (!testo || maiuscole(testo)) continue;
      for (const m of testo.matchAll(/(?<=[\p{L}\p{N},]['’\s]\s*)\p{L}{3,}/gu)) {
        const r = radice(m[0]), n = nomi.get(r) ?? [0, 0];
        n[/^\p{Lu}/u.test(m[0]) ? 0 : 1]++; nomi.set(r, n);
      }
    }
    return { c, titolo, estratto, editore: editore(c), t: Date.parse(c.data) };
  });
  const N = contenuti.length, limite = Math.max(6, N * 0.012);
  const peso = r => Math.log((N + 1) / (quante.get(r) ?? 1));
  const rara = r => (quante.get(r) ?? 0) <= limite;
  const nome = r => { const [su, giu] = nomi.get(r) ?? [0, 0]; return su > 0 && su / (su + giu) >= 0.7; };
  for (const s of schede) {
    s.pesi = new Map();
    for (const r of s.estratto) s.pesi.set(r, peso(r) * 0.4);
    for (const r of s.titolo) s.pesi.set(r, peso(r));
    s.norma = Math.sqrt([...s.pesi.values()].reduce((a, x) => a + x * x, 0)) || 1;
  }
  return { schede, rara, nome };
}

export function somiglianza(a, b) {
  let somma = 0;
  for (const [r, p] of a.pesi) { const q = b.pesi.get(r); if (q) somma += p * q; }
  return somma / (a.norma * b.norma);
}

// Le coppie che potrebbero essere la stessa storia: almeno 2 parole rare comuni nel titolo, una è un nome.
export function candidate({ schede, rara, nome }) {
  const indice = new Map(), coppie = [];
  schede.forEach((s, i) => { for (const r of s.titolo) if (rara(r)) (indice.get(r) ?? indice.set(r, []).get(r)).push(i); });
  schede.forEach((a, i) => {
    const comuni = new Map();
    for (const r of a.titolo) for (const j of indice.get(r) ?? []) if (j > i) (comuni.get(j) ?? comuni.set(j, []).get(j)).push(r);
    for (const [j, insieme] of comuni) {
      const b = schede[j];
      if (insieme.length < 2 || RUBRICA.test(a.c.titolo) || RUBRICA.test(b.c.titolo) || a.editore === b.editore || Math.abs(a.t - b.t) > FINESTRA || !insieme.some(r => nome(r) && !/^\d+$/.test(r)) || insieme.every(r => /^\d+$/.test(r))) continue;
      const s = somiglianza(a, b);
      // Con due sole parole in comune serve una prova più forte.
      coppie.push({ i, j, comuni: insieme, s: insieme.length > 2 ? s : s * DEBOLE });
    }
  });
  return coppie.sort((x, y) => y.s - x.s);
}

// Rubriche che ogni testata pubblica con lo stesso nome: non sono la stessa storia.
const RUBRICA = /\b(?:oroscopo|almanacco|accadde oggi|santo del giorno|prime pagine|rassegna stampa|cruciverba|estrazioni?|lotto|programmi tv|stasera in tv)\b/i;

const VALORE = c => (c.tipo === 'testata' ? 4 : c.tipo === 'video' ? 3 : 0) + (c.foto ? 2 : 0);

export function raggruppa(contenuti, memoria = { storie: {} }, adesso = Date.now(), soglia = SOGLIA) {
  const analisi = analizza(contenuti), { schede } = analisi;
  const gruppo = schede.map((_, i) => [i]), dove = schede.map((_, i) => i);
  const unisci = (a, b) => { for (const i of gruppo[b]) { dove[i] = a; gruppo[a].push(i); } gruppo[b] = []; };
  // Stesso articolo, da più parti: stessa storia di sicuro.
  const indirizzi = new Map();
  contenuti.forEach((c, i) => {
    for (const u of new Set([c.url, c.articolo].filter(Boolean))) {
      if (indirizzi.has(u)) { const a = dove[indirizzi.get(u)]; if (a !== dove[i]) unisci(a, dove[i]); } else indirizzi.set(u, i);
    }
  });
  for (const { i, j, s } of candidate(analisi)) {
    const a = dove[i], b = dove[j];
    if (a === b) continue;
    const prima = memoria.storie?.[contenuti[i].id];
    const serve = prima && prima === memoria.storie?.[contenuti[j].id] ? soglia * 0.85 : soglia;
    if (s < serve) break;
    let somma = 0, n = 0;
    for (const x of gruppo[a]) for (const y of gruppo[b]) { somma += somiglianza(schede[x], schede[y]); n++; }
    if (somma / n >= serve * 0.8) unisci(a, b);
  }
  const usati = new Set();
  return gruppo.filter(g => g.length).map(g => {
    const membri = g.map(i => contenuti[i]).sort((x, y) => VALORE(y) - VALORE(x) || x.data.localeCompare(y.data) || x.id.localeCompare(y.id));
    const visti = new Set(), tenuti = membri.filter(c => { const k = `${editore(c)}|${c.tipo}`; return !visti.has(k) && visti.add(k); });
    return { principale: tenuti[0], altri: tenuti.slice(1), membri, fonti: new Set(membri.map(editore)).size, data: membri.map(c => c.data).sort().at(-1) };
  }).sort((x, y) => x.principale.data.localeCompare(y.principale.data)).map(s => {
    // Il codice di una storia è il primo che le è stato dato, anche se cambia la fonte principale.
    const vecchi = s.membri.map(c => memoria.storie?.[c.id]).filter(x => x && !usati.has(x));
    const conteggio = {}; for (const v of vecchi) conteggio[v] = (conteggio[v] ?? 0) + 1;
    const id = Object.entries(conteggio).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? 's_' + codice(s.principale.id).slice(0, 10);
    usati.add(id);
    return { id, ...s };
  });
}
