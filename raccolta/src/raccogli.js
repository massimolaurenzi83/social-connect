// Un giro completo: legge le fonti, pulisce, raggruppa e scrive i file.
// Uso: node src/raccogli.js <cartella memoria> <cartella uscita>
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import * as rss from './fonti/rss.js';
import * as youtube from './fonti/youtube.js';
import * as telegram from './fonti/telegram.js';
import * as bluesky from './fonti/bluesky.js';
import * as mastodon from './fonti/mastodon.js';
import { scegliFoto } from './foto.js';
import { insieme, prendi, prendiByte } from './rete.js';
import { offerta, sottoDaIndirizzo } from './regole.js';
import { editore, raggruppa } from './storie.js';
import { costruisci } from './uscita.js';

const MODULI = { rss, youtube, telegram, bluesky, mastodon };
const GIORNO = 864e5, PER_FONTE = 60, TEMPO_FOTO = 70000;
const MEMORIA = () => ({ versione: 1, contenuti: {}, storie: {}, canali: {}, immagini: {}, anteprime: {}, stato: {} });

export async function leggiMemoria(cartella) {
  try {
    const m = JSON.parse(gunzipSync(await readFile(join(cartella, 'memoria.json.gz'))));
    return m.versione === 1 ? { ...MEMORIA(), ...m } : MEMORIA();
  } catch { return MEMORIA(); }
}
export async function scriviMemoria(cartella, memoria) {
  await mkdir(cartella, { recursive: true });
  await writeFile(join(cartella, 'memoria.json.gz'), gzipSync(JSON.stringify(memoria)));
}

// Nuovi e vecchi insieme: la data resta la prima vista, così una notizia ripubblicata non torna in cima.
function fondi(vecchi = [], nuovi, limite, adesso) {
  const tutti = new Map(vecchi.map(c => [c.id, c]));
  for (const c of nuovi) { const v = tutti.get(c.id); tutti.set(c.id, v && v.data < c.data ? { ...c, data: v.data } : c); }
  return [...tutti.values()].filter(c => adesso - Date.parse(c.data) <= limite * GIORNO).sort((a, b) => b.data.localeCompare(a.data)).slice(0, PER_FONTE);
}

function unici(contenuti) {
  const perIndirizzo = new Map();
  for (const c of contenuti) {
    const v = perIndirizzo.get(c.url);
    if (!v) { perIndirizzo.set(c.url, c); continue; }
    const preciso = v.sotto === 'notizie' || (v.sotto === 'sport' && c.sotto !== 'notizie') ? c : v, altro = preciso === c ? v : c;
    perIndirizzo.set(c.url, { ...preciso, data: v.data < c.data ? v.data : c.data, foto: preciso.foto ?? altro.foto, estratto: preciso.estratto || altro.estratto });
  }
  return [...perIndirizzo.values()];
}

export async function giro({ catalogo, blocchi, memoria, adesso, prendi, prendiByte, tempoFoto = TEMPO_FOTO }) {
  const ora = new Date(adesso).toISOString();
  const letture = await insieme(catalogo.fonti, 24, f => MODULI[f.tipo].leggi(f, { prendi, memoria, adesso }));
  if (letture.every(l => l.errore)) throw new Error('nessuna fonte leggibile: non pubblico niente');

  const fonti = new Map(catalogo.fonti.map(f => [f.id, f]));
  for (const id of Object.keys(memoria.contenuti)) if (!fonti.has(id)) delete memoria.contenuti[id];
  const stato = {};
  letture.forEach(({ valore, errore }, i) => {
    const f = catalogo.fonti[i], prima = memoria.stato[f.id];
    memoria.contenuti[f.id] = fondi(memoria.contenuti[f.id], valore ?? [], Math.max(7, f.limite), adesso);
    const ultimaNovita = [...(valore ?? []).map(c => c.data), prima?.ultimaNovita].filter(Boolean).sort().at(-1) ?? null;
    stato[f.id] = { ok: !errore, contenuti: memoria.contenuti[f.id].length, ultimaNovita, ...(errore && { errore: String(errore.message).slice(0, 120), guastaDa: prima?.guastaDa ?? ora }) };
  });
  memoria.stato = stato;

  const fuori = new Set(blocchi.contenuti), persone = new Set(blocchi.persone);
  const contenuti = unici(Object.entries(memoria.contenuti).flatMap(([id, elenco]) => elenco.map(c => {
    const f = fonti.get(id);
    return { ...c, nome: f.nome, sotto: sottoDaIndirizzo(c.articolo ?? c.url, f.sotto), ...(f.editore && { editore: f.editore }), foto: f.foto === false ? null : c.foto };
  }))).filter(c => !fuori.has(c.id) && !fuori.has(c.url) && !fuori.has(c.articolo) && !persone.has(fonti.get(c.fonte).profilo ?? fonti.get(c.fonte).canale) && !offerta(c.titolo));

  await scegliFoto(contenuti, { prendi, prendiByte, memoria, scadenza: Date.now() + tempoFoto });
  const storie = raggruppa(contenuti, memoria, adesso).filter(s => !fuori.has(s.id));
  memoria.storie = Object.fromEntries(storie.flatMap(s => s.membri.map(c => [c.id, s.id])));
  const limite = Math.floor(Date.now() / GIORNO) - 20;
  for (const [u, v] of Object.entries(memoria.immagini)) if (v[2] < limite) delete memoria.immagini[u];
  for (const [u, v] of Object.entries(memoria.anteprime)) if (v[1] < limite) delete memoria.anteprime[u];
  return costruisci({ catalogo, storie, stato, blocchi, adesso });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cartellaMemoria, uscita] = process.argv.slice(2), inizio = performance.now();
  if (!cartellaMemoria || !uscita) throw new Error('Uso: node src/raccogli.js <cartella memoria> <cartella uscita>');
  const leggi = async nome => JSON.parse(await readFile(new URL(`../${nome}`, import.meta.url)));
  const memoria = await leggiMemoria(cartellaMemoria);
  const file = await giro({ catalogo: await leggi('catalogo.json'), blocchi: await leggi('blocchi.json'), memoria, adesso: Date.now(), prendi, prendiByte });
  for (const [nome, dati] of Object.entries(file)) {
    const dove = join(uscita, nome);
    await mkdir(dirname(dove), { recursive: true });
    await writeFile(dove, JSON.stringify(dati));
  }
  await scriviMemoria(cartellaMemoria, memoria);
  const storie = Object.entries(file).filter(([n]) => n.startsWith('argomenti/')).flatMap(([, f]) => f.storie), guaste = file['stato.json'].fonti.filter(f => !f.ok);
  console.log(JSON.stringify({ secondi: Math.round((performance.now() - inizio) / 1000), storie: storie.length, conFoto: storie.filter(s => s.foto).length, piuFonti: storie.filter(s => s.fonti > 1).length, avvisi: file['avvisi.json'].storie.length, guaste: guaste.map(f => `${f.id}: ${f.errore}`) }));
  process.exit(0); // non aspetta le connessioni lente rimaste aperte
}
