// Legge la pagina pubblica di anteprima di un canale: t.me/s/<canale>.
import { parse } from 'node-html-parser';
import { dataCerta, dividi, estratto, https, senzaTracce } from '../testo.js';

const SOCIAL = /(?:^|\.)(?:t\.me|telegram\.(?:me|org)|whatsapp\.com|facebook\.com|instagram\.com|tiktok\.com|x\.com|twitter\.com|apple\.com|play\.google\.com)$/;

export async function leggi(fonte, { prendi, adesso }) {
  const { testo } = await prendi(`https://t.me/s/${fonte.canale}`);
  const messaggi = parse(testo).querySelectorAll('.tgme_widget_message[data-post]');
  if (!messaggi.length) throw new Error('nessun contenuto: canale senza anteprima pubblica');
  const esito = [];
  for (const m of messaggi) {
    const corpo = m.querySelectorAll('.tgme_widget_message_text').at(-1);
    const data = dataCerta(m.querySelector('time.time[datetime]')?.getAttribute('datetime'), adesso);
    if (!corpo || !data) continue;
    const parole = corpo.innerHTML.replace(/<br\s*\/?>/gi, '\n').replace(/<a\b[^>]*>(?:https?:\/\/|www\.)[^<]*<\/a>/gi, '')
      .replace(/(?:https?:\/\/|www\.)[^\s<]+/gi, (x, i, t) => t[i - 1] === '"' ? x : '').split('\n')
      .filter(r => !/^\s*(?:<[^>]+>|[^\p{L}\p{N}<]|\s)*(?:leggi|segui|iscriviti|guarda|scopri|clicca|continua|abbonati)\b[^.]{0,80}$/iu.test(r.replace(/<[^>]+>/g, ''))).join('\n');
    const { titolo, resto } = dividi(parole);
    if (titolo.length < 25 && resto.length < 25) { if (titolo.length < 15) continue; }
    const articolo = [...corpo.querySelectorAll('a[href]'), ...m.querySelectorAll('a.tgme_widget_message_link_preview')]
      .map(a => senzaTracce(a.getAttribute('href'))).find(u => u && !SOCIAL.test(new URL(u).hostname.replace(/^www\./, '')));
    const stile = (m.querySelector('.tgme_widget_message_photo_wrap') ?? m.querySelector('.link_preview_image, .link_preview_right_image'))?.getAttribute('style') ?? '';
    const foto = https(stile.match(/background-image:\s*url\(['"]?([^'")]+)/)?.[1]);
    const id = m.getAttribute('data-post');
    esito.push({
      id: `${fonte.id}:${id.split('/')[1]}`, fonte: fonte.id, nome: fonte.nome, tipo: 'post', rete: 'telegram', sotto: fonte.sotto,
      titolo, estratto: estratto(resto), url: `https://t.me/${id}`, ...(articolo && { articolo }), data,
      foto: foto ? { url: foto, larghezza: 0, altezza: 0 } : null, video: null
    });
  }
  if (!esito.length) throw new Error('nessun contenuto leggibile');
  return esito;
}
