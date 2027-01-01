import { dataCerta, estratto, pulisci } from '../testo.js';
import { collegamento, elenco, testoDi, voci } from './rss.js';

async function canale(nome, prendi, memoria) {
  if (/^UC[\w-]{22}$/.test(nome)) return nome;
  if (memoria.canali[nome]) return memoria.canali[nome];
  const { testo } = await prendi(`https://www.youtube.com/${nome}`, { intestazioni: { Cookie: 'SOCS=CAI' } });
  const id = testo.match(/"externalId":"(UC[\w-]{22})"/)?.[1];
  if (!id) throw new Error(`canale non trovato: ${nome}`);
  return memoria.canali[nome] = id;
}

export async function leggi(fonte, { prendi, memoria, adesso }) {
  const id = await canale(fonte.canale, prendi, memoria);
  const { testo } = await prendi(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`);
  const esito = [];
  for (const n of voci(testo)) {
    const video = testoDi(n['yt:videoId']), titolo = pulisci(testoDi(n.title)), data = dataCerta(testoDi(n.published), adesso);
    if (!/^[\w-]{11}$/.test(video) || !titolo || !data) continue;
    esito.push({
      id: `${fonte.id}:${video}`, fonte: fonte.id, nome: fonte.nome, tipo: 'video', sotto: fonte.sotto, titolo,
      estratto: estratto(testoDi(elenco(n['media:group'])[0]?.['media:description'])), url: `https://www.youtube.com/watch?v=${video}`, data,
      foto: { url: `https://i.ytimg.com/vi/${video}/maxresdefault.jpg`, larghezza: 0, altezza: 0 },
      video: { youtube: video, ...(/\/shorts\//.test(collegamento(n) ?? '') && { breve: true }) }
    });
  }
  if (!esito.length) throw new Error('nessun contenuto leggibile');
  return esito;
}
