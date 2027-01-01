import { XMLParser } from 'fast-xml-parser';
import { codice, dataCerta, estratto, https, pulisci, senzaTracce } from '../testo.js';

const MASSIMO = 40;
const lettore = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@', processEntities: false, parseTagValue: false, parseAttributeValue: false, cdataPropName: false });

export const elenco = x => x == null ? [] : Array.isArray(x) ? x : [x];
export function testoDi(n) {
  if (n == null) return '';
  if (typeof n !== 'object') return String(n);
  if (Array.isArray(n)) return testoDi(n[0]);
  return '#text' in n ? String(n['#text']) : Object.entries(n).filter(([k]) => k[0] !== '@').map(([, v]) => testoDi(v)).join(' ');
}

export function voci(testo) {
  const inizio = testo.indexOf('<');
  let x = {};
  try { x = inizio < 0 ? {} : lettore.parse(testo.slice(inizio)); } catch { /* pagina non valida: nessuna voce */ }
  const trovate = elenco(x.rss?.channel?.item ?? x['rdf:RDF']?.item ?? x.feed?.entry);
  if (!trovate.length) throw new Error('nessun contenuto');
  return trovate;
}

export function collegamento(n) {
  const link = elenco(n.link);
  const scelto = link.find(l => l?.['@rel'] === 'alternate') ?? link.find(l => !l?.['@rel']) ?? link[0];
  const url = scelto?.['@href'] ?? testoDi(scelto);
  return senzaTracce(url || (/^https?:/.test(testoDi(n.guid)) ? testoDi(n.guid) : ''));
}

function foto(n, html, base) {
  const gruppo = elenco(n['media:group']);
  const media = [...elenco(n['media:content']), ...gruppo.flatMap(g => elenco(g['media:content'])), ...elenco(n['media:thumbnail'])]
    .filter(m => m?.['@url'] && !/^(?:video|audio)/.test(m['@type'] ?? m['@medium'] ?? ''))
    .sort((a, b) => (Number(b['@width']) || 0) - (Number(a['@width']) || 0))[0];
  if (media) return { url: https(media['@url'], base), larghezza: Number(media['@width']) || 0, altezza: Number(media['@height']) || 0 };
  const allegato = elenco(n.enclosure).find(e => e?.['@url'] && (/^image/.test(e['@type'] ?? '') || /\.(?:jpe?g|png|webp)(?:\?|$)/i.test(e['@url'])));
  const url = allegato?.['@url'] ?? html.match(/(?:<|&lt;)img[^>]+?src=(?:"|'|&quot;)(.+?)(?:"|'|&quot;)/i)?.[1];
  return url ? { url: https(url, base), larghezza: 0, altezza: 0 } : null;
}

export async function leggi(fonte, { prendi, adesso }) {
  const { testo } = await prendi(fonte.url);
  const esito = [];
  for (const n of voci(testo).slice(0, MASSIMO)) {
    const titolo = pulisci(testoDi(n.title)), url = collegamento(n);
    const data = dataCerta(testoDi(n.pubDate ?? n.published ?? n.updated ?? n['dc:date']), adesso);
    if (!titolo || !url || !data) continue;
    const corpo = testoDi(n.description ?? n.summary), lungo = testoDi(n['content:encoded'] ?? n.content);
    const f = foto(n, corpo + lungo, url);
    esito.push({ id: `${fonte.id}:${codice(url)}`, fonte: fonte.id, nome: fonte.nome, tipo: 'testata', sotto: fonte.sotto, titolo, estratto: estratto(corpo || lungo), url, data, foto: f?.url ? f : null, video: null });
  }
  if (!esito.length) throw new Error('nessun contenuto leggibile');
  return esito;
}
