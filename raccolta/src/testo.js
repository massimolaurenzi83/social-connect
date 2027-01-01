// Testo, date e indirizzi che arrivano da fuori: tutto diventa testo semplice o si scarta.
import { createHash } from 'node:crypto';
import { decodeHTML } from 'entities';

const IN_LINEA = /<\/?(?:a|b|i|u|s|em|strong|span|font|small|sup|sub|mark|wbr|tg-emoji)(?:\s[^>]*)?\/?>/gi;
const SEGNI = /<\/?[a-z!][^>]*>/gi;
const INVISIBILI = /[\u0000-\u001f\u007f\u00ad\u200b\u200e\u200f\u202a-\u202e\u2060\ufeff]/g;

export function pulisci(html) {
  let t = String(html ?? '');
  for (let giro = 0; giro < 3; giro++) {
    t = t.replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ').replace(IN_LINEA, '').replace(SEGNI, ' ');
    t = decodeHTML(t);
  }
  return t.replace(SEGNI, ' ').replace(INVISIBILI, ' ').replace(/\s+/g, ' ').trim();
}

const CODE = [
  /\s*(?:L['’]articolo|Il post|The post|Questo articolo)\s.{0,300}?\s(?:proviene da|è apparso|appeared first on|sembra essere il primo su|è tratto da)\s.*$/i,
  /\s*(?:Continua a leggere|Leggi tutto|Leggi anche|Read more)\b.{0,160}$/i,
  /\s*\[(?:…|\.{3}|&hellip;)\]\s*$/
];

export function accorcia(testo, max) {
  if (testo.length <= max) return testo;
  const taglio = testo.slice(0, max - 1), spazio = taglio.lastIndexOf(' ');
  return (spazio > max / 2 ? taglio.slice(0, spazio) : taglio).replace(/[\s,;:.–-]+$/, '') + '…';
}

export function estratto(html, max = 200) {
  let t = pulisci(html);
  for (const coda of CODE) t = t.replace(coda, '');
  return accorcia(t.trim(), max);
}

// Divide un post in titolo (prima riga o prima frase) e resto.
export function dividi(testo, maxTitolo = 180) {
  const righe = testo.split('\n').map(r => pulisci(r)).filter(Boolean);
  if (!righe.length) return { titolo: '', resto: '' };
  let [titolo, ...altre] = righe;
  titolo = titolo.replace(/^[^\p{L}\p{N}"'“‘«(#]+/u, '').trim();
  if (titolo.length > maxTitolo) {
    const frase = titolo.match(/^.{30,}?[.!?…](?=\s)/u)?.[0];
    if (frase && frase.length <= maxTitolo) { altre.unshift(titolo.slice(frase.length)); titolo = frase; }
    else titolo = accorcia(titolo, maxTitolo);
  }
  return { titolo, resto: altre.join(' ').trim() };
}

const MESI = { gen: 'Jan', feb: 'Feb', mar: 'Mar', apr: 'Apr', mag: 'May', giu: 'Jun', lug: 'Jul', ago: 'Aug', set: 'Sep', ott: 'Oct', nov: 'Nov', dic: 'Dec' };
const ROMA = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });

// Differenza tra ora italiana e ora universale in quell'istante.
function scartoRoma(ms) {
  const p = Object.fromEntries(ROMA.formatToParts(ms).map(x => [x.type, Number(x.value)]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
}

export function dataCerta(testo, adesso = Date.now()) {
  let t = String(testo ?? '').trim();
  if (!/\d{4}|\d{2}:\d{2}/.test(t)) return null;
  t = t.replace(/^\p{L}+,?\s+(?=\d)/u, '')
    .replace(/(\d{1,2})\s+(gen|feb|mar|apr|mag|giu|lug|ago|set|ott|nov|dic)\p{L}*\.?\s+(\d{4})/iu, (_, g, m, a) => `${g} ${MESI[m.toLowerCase()]} ${a}`);
  const conFuso = /(?:Z|GMT|UTC?|[A-Z]{3,4}|[+-]\d{2}:?\d{2})$/i.test(t);
  let ms = Date.parse(conFuso ? t : /^\d{4}-\d{2}-\d{2}[T ]/.test(t) ? t.replace(' ', 'T') + 'Z' : t + ' UTC');
  if (Number.isNaN(ms)) return null;
  if (!conFuso) ms -= scartoRoma(ms);
  if (ms < Date.UTC(2000, 0)) return null;
  return new Date(ms > adesso + 6e5 ? adesso : ms).toISOString();
}

const TRACCE = /^(?:utm_|fbclid|gclid|ref$|refresh_ce|cmp$|mc_|src$|igsh|at_medium|at_campaign)/i;

export function https(url, base) {
  try {
    const u = new URL(decodeHTML(String(url ?? '').trim()), base);
    if (u.protocol === 'http:') { u.protocol = 'https:'; if (u.port === '80') u.port = ''; }
    if (u.protocol !== 'https:' || u.username || u.password || !u.hostname.includes('.')) return null;
    return u.href;
  } catch { return null; }
}

// Lo stesso articolo ha lo stesso indirizzo, senza le code di tracciamento.
export function senzaTracce(url) {
  const pulito = https(url);
  if (!pulito) return null;
  const u = new URL(pulito);
  for (const k of [...u.searchParams.keys()]) if (TRACCE.test(k)) u.searchParams.delete(k);
  u.hash = '';
  return u.href;
}

export const codice = testo => createHash('sha1').update(String(testo)).digest('hex').slice(0, 12);
