// Costruisce i file che leggono sito e APK.
import { editore } from './storie.js';
import { accorcia } from './testo.js';

export const VERSIONE = 1;
const PER_ARGOMENTO = 60, PER_SOTTO = 8, PER_TIPO = { video: 12, post: 8 }, AVVISI = 39000, ORA = 36e5;
const GENERICI = { notizie: 0.1, sport: 0.5, tecnologia: 0.5, motori: 0.5, scienza: 0.5, economia: 0.5 };

function sottoDi(s) {
  const voti = {};
  for (const c of s.membri) voti[c.sotto] = (voti[c.sotto] ?? 0) + (GENERICI[c.sotto] ?? 1);
  const massimo = Math.max(...Object.values(voti));
  return voti[s.principale.sotto] === massimo ? s.principale.sotto : Object.keys(voti).find(k => voti[k] === massimo);
}

const extra = c => ({ ...(c.rete && { rete: c.rete }), ...(c.video && { video: c.video }) });

function scheda(s, argomentoDi) {
  const p = s.principale, sotto = sottoDi(s);
  return {
    id: s.id, argomento: argomentoDi.get(sotto), sotto, titolo: p.titolo, estratto: p.estratto, data: p.data, aggiornata: s.data,
    foto: p.foto ?? s.altri.find(a => a.foto && editore(a) === editore(p))?.foto ?? null, video: p.video ?? null, fonti: s.fonti,
    principale: { tipo: p.tipo, fonte: p.nome, url: p.url, ...(p.rete && { rete: p.rete }), ...(p.articolo && { articolo: p.articolo }) },
    altri: s.altri.slice(0, 12).map(a => ({ tipo: a.tipo, fonte: a.nome, titolo: a.titolo, url: a.url, data: a.data, ...extra(a) }))
  };
}

// Prima un posto per ogni sotto-argomento, per i video e per i post, poi le più recenti; più fonti valgono qualche ora.
function scegli(storie) {
  const peso = s => Date.parse(s.data) + Math.min(s.fonti - 1, 5) * 3 * ORA;
  const ordine = [...storie].sort((a, b) => peso(b) - peso(a)), prese = new Set(), conta = {};
  for (const s of ordine) if ((conta[s.sotto] = (conta[s.sotto] ?? 0) + 1) <= PER_SOTTO) prese.add(s);
  for (const [tipo, quanti] of Object.entries(PER_TIPO)) {
    let n = ordine.filter(s => prese.has(s) && s.principale.tipo === tipo).length;
    for (const s of ordine) { if (n >= quanti) break; if (s.principale.tipo === tipo && !prese.has(s)) { prese.add(s); n++; } }
  }
  for (const s of ordine) { if (prese.size >= PER_ARGOMENTO) break; prese.add(s); }
  return [...prese].sort((a, b) => b.data.localeCompare(a.data) || a.id.localeCompare(b.id));
}

function avvisi(schede, adesso) {
  const recenti = schede.filter(s => adesso - Date.parse(s.aggiornata) <= 24 * ORA).sort((a, b) => b.fonti - a.fonti || b.data.localeCompare(a.data));
  const scelte = []; let peso = 0;
  for (const s of recenti) {
    const v = [s.id, accorcia(s.titolo, 100), s.sotto, s.fonti, Math.floor(Date.parse(s.data) / 6e4)];
    peso += Buffer.byteLength(JSON.stringify(v)) + 1;
    if (peso > AVVISI) break;
    scelte.push(v);
  }
  return scelte;
}

export function costruisci({ catalogo, storie, stato, blocchi, adesso }) {
  const argomentoDi = new Map(catalogo.argomenti.flatMap(a => a.sotto.map(s => [s.id, a.id])));
  const schede = storie.map(s => scheda(s, argomentoDi)), testa = { versione: VERSIONE, aggiornato: new Date(adesso).toISOString() };
  const file = {
    'indice.json': { ...testa, argomenti: catalogo.argomenti, fonti: catalogo.fonti.map(({ id, nome, tipo, sotto, home }) => ({ id, nome, tipo, sotto, home })) },
    'avvisi.json': { ...testa, campi: ['id', 'titolo', 'sotto', 'fonti', 'minuto'], storie: avvisi(schede, adesso) },
    'stato.json': { ...testa, fonti: catalogo.fonti.map(f => ({ id: f.id, nome: f.nome, limite: f.limite, ok: false, ...stato[f.id] })) },
    'blocchi.json': { ...testa, ...blocchi }
  };
  for (const a of catalogo.argomenti) file[`argomenti/${a.id}.json`] = { ...testa, argomento: a.id, storie: scegli(schede.filter(s => s.argomento === a.id)) };
  return file;
}
