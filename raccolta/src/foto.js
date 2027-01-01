// Sceglie per ogni contenuto una foto adatta allo schermo intero, oppure nessuna.
import { imageSize } from 'image-size';
import { https } from './testo.js';
import { insieme } from './rete.js';

const LARGHEZZA = 460, oggi = () => Math.floor(Date.now() / 864e5);
const adatta = (l, a) => l >= LARGHEZZA && l >= a && l / a <= 3;

// In memoria: indirizzo → [larghezza, altezza, giorno, tentativi]. Larghezza 0 vuol dire rifiutata.
async function misura(url, { prendiByte, memoria }) {
  const nota = memoria.immagini[url];
  if (nota && (nota[0] || (nota[3] ?? 3) >= 3)) { nota[2] = oggi(); return nota; }
  let esito;
  try {
    const { byte } = await prendiByte(url, { max: 131072, tempo: 6000, intestazioni: { Accept: 'image/avif,image/webp,image/*' } });
    const { width = 0, height = 0, orientation = 1 } = imageSize(byte);
    esito = orientation >= 5 ? [height, width, oggi()] : [width, height, oggi()];
  } catch (e) {
    const passeggero = !/40\d|410/.test(e.message);
    esito = [0, 0, oggi(), passeggero ? (nota?.[3] ?? 0) + 1 : 3];
  }
  return memoria.immagini[url] = esito;
}

async function anteprima(pagina, { prendi, memoria }) {
  const nota = memoria.anteprime[pagina];
  if (nota) { nota[1] = oggi(); return nota[0]; }
  let url = null;
  try {
    const { testo } = await prendi(pagina, { max: 300000, tempo: 8000 });
    const segno = testo.match(/<meta[^>]+(?:property|name)=["']og:image(?::secure_url|:url)?["'][^>]*>/i)?.[0];
    url = https(segno?.match(/content=(["'])(.*?)\1/i)?.[2], pagina);
  } catch { /* pagina non leggibile: resta senza foto */ }
  memoria.anteprime[pagina] = [url, oggi()];
  return url;
}

export async function scegliFoto(contenuti, { prendi, prendiByte, memoria, scadenza }) {
  const rete = { prendi, prendiByte, memoria };
  const ordine = [...contenuti].sort((a, b) => b.data.localeCompare(a.data));
  await insieme(ordine, 40, async c => {
    const proposta = c.foto;
    c.foto = null;
    const prova = async url => {
      if (!url || (!memoria.immagini[url] && Date.now() > scadenza)) return false;
      const [larghezza, altezza] = await misura(url, rete);
      if (adatta(larghezza, altezza)) c.foto = { url, larghezza, altezza };
      return !!c.foto;
    };
    if (proposta?.url) {
      if (proposta.larghezza && proposta.altezza) { if (adatta(proposta.larghezza, proposta.altezza)) { c.foto = proposta; return; } }
      else if (await prova(proposta.url)) return;
    }
    if (c.video) {
      for (const nome of ['hq720', 'hqdefault']) if (await prova(`https://i.ytimg.com/vi/${c.video.youtube}/${nome}.jpg`)) return;
      return;
    }
    const pagina = c.articolo ?? (c.tipo === 'testata' ? c.url : null);
    if (!pagina || (!memoria.anteprime[pagina] && Date.now() > scadenza)) return;
    await prova(await anteprima(pagina, rete));
  });
  // Una foto usata da più articoli è un logo o un riempitivo: non racconta la notizia.
  const usi = new Map();
  for (const c of contenuti) if (c.foto) (usi.get(c.foto.url) ?? usi.set(c.foto.url, new Set()).get(c.foto.url)).add(c.articolo ?? c.url);
  for (const c of contenuti) if (c.foto && usi.get(c.foto.url).size > 1) c.foto = null;
}
