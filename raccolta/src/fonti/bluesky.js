import { dataCerta, dividi, estratto, https, senzaTracce } from '../testo.js';

export async function leggi(fonte, { prendi, adesso }) {
  const { testo } = await prendi(`https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?actor=${encodeURIComponent(fonte.profilo)}&limit=30&filter=posts_no_replies`);
  const { feed } = JSON.parse(testo);
  if (!Array.isArray(feed) || !feed.length) throw new Error('nessun contenuto');
  const esito = [];
  for (const { post: p, reason } of feed) {
    if (reason || p.labels?.length) continue;
    const esterno = p.embed?.external ?? p.embed?.media?.external, immagine = (p.embed?.images ?? p.embed?.media?.images)?.[0];
    const { titolo, resto } = dividi(String(p.record?.text ?? '').replace(/(?:https?:\/\/|www\.)\S+/g, ''));
    const data = dataCerta(p.record?.createdAt, adesso);
    if (titolo.length < 30 || !data) continue;
    const foto = https(immagine?.fullsize ?? immagine?.thumb ?? esterno?.thumb), codicePost = p.uri.split('/').pop();
    const articolo = senzaTracce(esterno?.uri);
    esito.push({
      id: `${fonte.id}:${codicePost}`, fonte: fonte.id, nome: fonte.nome, tipo: 'post', rete: 'bluesky', sotto: fonte.sotto,
      titolo, estratto: estratto(resto || esterno?.description), url: `https://bsky.app/profile/${p.author.handle}/post/${codicePost}`,
      ...(articolo && { articolo }), data, foto: foto ? { url: foto, larghezza: immagine?.aspectRatio?.width ?? 0, altezza: immagine?.aspectRatio?.height ?? 0 } : null, video: null
    });
  }
  return esito;
}
