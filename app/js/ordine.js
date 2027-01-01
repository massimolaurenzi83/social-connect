// Ordine del flusso. Solo funzioni pure: stessi dati, stesso risultato.
import { piatto } from './testo.js';

const ORA = 36e5;
export const tipoDi = s => s.video ? 'video' : s.principale.tipo === 'post' ? 'post' : s.foto ? 'foto' : 'parole';
const speciale = t => t === 'video' || t === 'post';

export function contieneParola(testo, parola) {
  const p = piatto(parola).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  return !!p && new RegExp(`(?<![\\p{L}\\p{N}])${p}(?![\\p{L}\\p{N}])`, 'u').test(piatto(testo));
}
export const testiDi = s => [s.titolo, s.estratto, ...s.altri.map(a => a.titolo)].join(' \n ');

// Toglie una fonte dalla storia: se era la principale, la storia passa alla successiva.
function senzaFonti(s, tolte) {
  if (!tolte.size) return s;
  const altri = s.altri.filter(a => !tolte.has(a.fonte));
  if (!tolte.has(s.principale.fonte)) return altri.length === s.altri.length ? s : { ...s, altri };
  const p = altri.find(a => a.titolo);
  if (!p) return null;
  const { titolo, data, video = null, ...principale } = p;
  return { ...s, titolo, data, video, estratto: '', foto: null, principale, altri: altri.filter(a => a !== p), fonti: Math.max(1, s.fonti - 1) };
}

export function filtra(storie, prefs, tutti = false) {
  const seguiti = !tutti && prefs.seguiti ? new Set(prefs.seguiti) : null, tolte = new Set(prefs.fontiTolte), nascosti = new Set(prefs.nascosti.contenuti);
  return storie.filter(s => !nascosti.has(s.id) && (!seguiti || seguiti.has(s.sotto) || prefs.parole.some(p => contieneParola(s.titolo, p)))).map(s => senzaFonti(s, tolte)).filter(Boolean);
}

export function punteggio(s, prefs, adesso = Date.now()) {
  const ore = Math.max(0, (adesso - Date.parse(s.data)) / ORA);
  return 100 * Math.exp(-ore / 16) + Math.min(s.fonti - 1, 6) * 9 + Math.min(prefs.affinita[s.sotto] ?? 0, 20) * 0.6
    + (prefs.parole.some(p => contieneParola(s.titolo, p)) ? 30 : 0) + (s.foto || s.video ? 6 : 0);
}

// Varia argomenti e formati: ogni terza scheda è un video o un post, se ce ne sono.
export function mescola(ordinate) {
  const resto = [...ordinate], esito = [], VISTA = 300;
  let speciali = 0;
  while (resto.length) {
    const ultimi = k => esito.slice(-k).map(s => s.argomento), prima = esito.at(-1), vuole = esito.length % 3 === 1;
    const giusto = s => speciale(tipoDi(s)) === vuole, nonParole = s => !(prima && tipoDi(prima) === 'parole' && tipoDi(s) === 'parole');
    const atteso = s => tipoDi(s) === (speciali % 3 === 2 ? 'post' : 'video');
    const regole = [
      ...(vuole ? [s => atteso(s) && !ultimi(2).includes(s.argomento)] : []),
      s => giusto(s) && nonParole(s) && !ultimi(3).includes(s.argomento),
      s => giusto(s) && nonParole(s) && !ultimi(1).includes(s.argomento),
      s => nonParole(s) && !ultimi(1).includes(s.argomento),
      s => nonParole(s) && s.principale.fonte !== prima?.principale.fonte, nonParole
    ];
    let n = -1;
    for (const r of regole) { n = resto.findIndex((s, i) => i < VISTA && r(s)); if (n >= 0) break; }
    const [scelta] = resto.splice(Math.max(0, n), 1);
    if (speciale(tipoDi(scelta))) speciali++;
    esito.push(scelta);
  }
  return esito;
}

const ordina = (l, prefs, adesso) => mescola(l.map(s => [punteggio(s, prefs, adesso), s]).sort((a, b) => b[0] - a[0]).map(x => x[1]));

// Prima le novità dall'ultima visita, poi "Sei in pari", poi le precedenti.
export function componi(storie, prefs, { adesso = Date.now(), ultimaVisita = 0 } = {}) {
  const viste = prefs.viste ?? {}, nuova = s => Date.parse(s.aggiornata ?? s.data) > ultimaVisita && !viste[s.id];
  const carte = l => ordina(l, prefs, adesso).map(s => ({ tipo: 'storia', s }));
  const nuove = storie.filter(nuova), vecchie = storie.filter(s => !nuova(s));
  const esito = carte(nuove);
  if (ultimaVisita && storie.length) esito.push({ tipo: 'pari', nuove: nuove.length }, ...carte(vecchie.filter(s => !viste[s.id])), ...carte(vecchie.filter(s => viste[s.id])));
  else esito.push(...carte(vecchie));
  if (prefs.invito && esito.length > 2) esito.splice(2, 0, { tipo: 'invito' });
  return esito;
}
