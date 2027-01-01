// "Cosa dicono le persone": post pubblici di Bluesky che parlano davvero di quella notizia.
import { piatto } from './testo.js';

const VUOTE = new Set('della delle dello degli dalla dalle nella nelle sulla sulle questo questa quello quella come cosa dopo prima anche ancora sono essere stato stata perche quando dove tutto tutti tutte ecco oggi ieri anni anno contro senza verso alla alle agli allo loro mentre molto ogni solo nuovo nuova nuovi video foto diretta live ufficiale italia italiano italiana capodanno'.split(' '));
const parole = t => t.match(/[\p{L}\d]{4,}/gu) ?? [];

// Prima i nomi, poi le parole più lunghe del titolo.
export function chiavi(titolo) {
  const p = parole(titolo).filter(x => !VUOTE.has(piatto(x))), nomi = p.filter((x, i) => i > 0 && /^\p{Lu}/u.test(x));
  const prima = p[0] && /^\p{Lu}/u.test(p[0]) ? [p[0]] : [];
  return [...new Set([...nomi, ...prima, ...p.sort((a, b) => b.length - a.length)])].slice(0, 6);
}
export const testoDi = p => String(p.record?.text ?? '').replace(/https?:\S+/g, '').trim();

// Sotto lutti e violenze i commenti di sconosciuti non ci vanno.
const DELICATE = /(?<![\p{L}])(?:mort[oaie]|morir\p{L}*|muor\p{L}*|lutto|addio|decedut\p{L}*|funeral\p{L}*|ucci[sd]\p{L}*|omicid\p{L}*|femminicid\p{L}*|suicid\p{L}*|stupr\p{L}*|molest\p{L}*|violent\p{L}*|abus[oi]|strage|vittim\p{L}*|accoltell\p{L}*|pedofil\p{L}*|scompars[oaie]|ferit[oaie])(?![\p{L}])/iu;

// Serve parlare della notizia, non solo di una persona: due parole del titolo lontane tra loro, oppure tre.
function parlaDi(testo, titolo) {
  const t = piatto(testo), posto = new Map(parole(titolo).map((x, i) => [piatto(x), i]));
  const trovate = [...new Set(chiavi(titolo).map(piatto))].filter(x => t.includes(x)).map(x => posto.get(x)).sort((a, b) => a - b);
  return trovate.length >= 3 || (trovate.length === 2 && trovate[1] - trovate[0] > 1);
}

export function pertinenti(post, { titolo, data }, nascoste = [], adesso = Date.now()) {
  if (DELICATE.test(titolo)) return [];
  const da = Math.max(Date.parse(data) - 12 * 36e5, adesso - 14 * 864e5);
  return post.filter(p => {
    const testo = testoDi(p), lingue = p.record?.langs;
    return !(p.labels ?? []).length && !(p.author?.labels ?? []).some(l => l.val === '!no-unauthenticated') && p.likeCount >= 3 && testo.length > 30 && !nascoste.includes(p.author?.handle)
      && (!lingue?.length || lingue.some(l => l.startsWith('it'))) && Date.parse(p.record.createdAt) >= da && parlaDi(testo, titolo);
  }).sort((a, b) => b.likeCount - a.likeCount).slice(0, 4);
}

const CERCA = 'https://api.bsky.app/xrpc/app.bsky.feed.searchPosts?limit=40&sort=top&lang=it';
export async function cerca(storia, nascoste, segnale) {
  if (DELICATE.test(storia.titolo)) return [];
  const da = '&since=' + encodeURIComponent(new Date(Date.parse(storia.data) - 12 * 36e5).toISOString()), q = chiavi(storia.titolo).slice(0, 2).join(' ');
  if (!q) return [];
  const r = await fetch(`${CERCA}${da}&q=${encodeURIComponent(q)}`, { signal: segnale });
  return r.ok ? pertinenti((await r.json()).posts ?? [], storia, nascoste) : [];
}
