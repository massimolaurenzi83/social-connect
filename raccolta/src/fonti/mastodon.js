import { dataCerta, dividi, estratto, https, senzaTracce } from '../testo.js';

const RISERVA = 'mastodon.social';

async function stati(profilo, istanza, prendi, memoria) {
  const [utente, casa] = profilo.split('@'), chiave = `${profilo}|${istanza}`;
  const nome = istanza === casa ? utente : profilo;
  if (!memoria.canali[chiave]) {
    const { id } = JSON.parse((await prendi(`https://${istanza}/api/v1/accounts/lookup?acct=${encodeURIComponent(nome)}`)).testo);
    if (!/^\d+$/.test(id ?? '')) throw new Error(`profilo non trovato: ${profilo}`);
    memoria.canali[chiave] = id;
  }
  const elenco = JSON.parse((await prendi(`https://${istanza}/api/v1/accounts/${memoria.canali[chiave]}/statuses?limit=30&exclude_replies=true&exclude_reblogs=true`)).testo);
  if (!Array.isArray(elenco) || !elenco.length) throw new Error('nessun contenuto');
  return elenco;
}

export async function leggi(fonte, { prendi, memoria, adesso }) {
  let elenco;
  try { elenco = await stati(fonte.profilo, fonte.profilo.split('@')[1], prendi, memoria); }
  catch { elenco = await stati(fonte.profilo, RISERVA, prendi, memoria); }
  const esito = [];
  for (const s of elenco) {
    if (s.sensitive || s.spoiler_text || s.mentions?.length) continue;
    const testo = s.content.replace(/<\/p>|<br\s*\/?>/gi, '\n').replace(/<a\b[^>]*>(?:(?!<\/a>)[\s\S])*https?:\/\/[\s\S]*?<\/a>/gi, '');
    const { titolo, resto } = dividi(testo), data = dataCerta(s.created_at, adesso);
    if (titolo.length < 30 || !data) continue;
    const immagine = s.media_attachments?.find(m => m.type === 'image'), foto = https(immagine?.url ?? s.card?.image);
    const misure = immagine?.meta?.original ?? s.card, articolo = senzaTracce(s.card?.url);
    esito.push({
      id: `${fonte.id}:${s.id}`, fonte: fonte.id, nome: fonte.nome, tipo: 'post', rete: 'mastodon', sotto: fonte.sotto,
      titolo, estratto: estratto(resto), url: https(s.url), ...(articolo && { articolo }), data,
      foto: foto ? { url: foto, larghezza: misure?.width ?? 0, altezza: misure?.height ?? 0 } : null, video: null
    });
  }
  return esito;
}
