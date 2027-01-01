// Preferenze e notizie salvate: restano solo su questo dispositivo.
import { argomentoDi } from './argomenti.js';
import { sicuro, video } from './testo.js';

const CHIAVE = 'sc.v2', VECCHIA = 'socialconnect.prefs.v1';
export const MAX_PAROLE = 30, MAX_SALVATI = 200;

export const iniziali = () => ({
  versione: 2, seguiti: null, parole: [], fontiTolte: [], salvati: [], viste: {}, ultimaVisita: 0, affinita: {}, invito: true,
  nascosti: { persone: [], contenuti: [] },
  impostazioni: { notifiche: 0, video: 0, aspetto: 0, testo: 1, blocco: false }
});

function salvatoVecchio(i) {
  const url = sicuro(i?.url), argomento = argomentoDi(i?.category);
  if (!url || !i.title || !argomento) return null;
  const y = video(i.videoId), foto = sicuro(i.image);
  return { id: 'v_' + i.id, argomento, sotto: i.category, titolo: i.title, estratto: i.summary ?? '', data: i.date, aggiornata: i.date, foto: foto ? { url: foto, larghezza: 0, altezza: 0 } : null, video: y ? { youtube: y } : null, fonti: 1,
    principale: { tipo: y ? 'video' : i.platform === 'rss' || !i.platform ? 'testata' : 'post', fonte: i.source ?? i.author ?? '', url }, altri: [] };
}

// Passaggio dalla versione di prima del sito.
export function migra(v) {
  const p = iniziali();
  if (!v || typeof v !== 'object') return p;
  const seguiti = (v.topics ?? []).filter(argomentoDi);
  if (v.onboarded && seguiti.length) { p.seguiti = seguiti; p.invito = false; }
  p.parole = (v.interests ?? []).filter(x => typeof x === 'string').slice(0, MAX_PAROLE);
  p.affinita = Object.fromEntries(Object.entries(v.affinity?.categories ?? {}).filter(([k]) => argomentoDi(k)));
  p.salvati = (v.saved ?? []).map(salvatoVecchio).filter(Boolean).slice(0, MAX_SALVATI);
  return p;
}

const leggi = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
export function apri() {
  const salvate = leggi(CHIAVE), base = iniziali();
  if (!salvate) return migra(leggi(VECCHIA));
  return { ...base, ...salvate, nascosti: { ...base.nascosti, ...salvate.nascosti }, impostazioni: { ...base.impostazioni, ...salvate.impostazioni } };
}
export function salva(p) {
  const limite = Date.now() - 10 * 864e5;
  for (const [id, quando] of Object.entries(p.viste)) if (quando < limite) delete p.viste[id];
  try { localStorage.setItem(CHIAVE, JSON.stringify(p)); return true; } catch { return false; }
}
export const azzera = () => { localStorage.removeItem(CHIAVE); localStorage.removeItem(VECCHIA); };
