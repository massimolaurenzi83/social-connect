import test from 'node:test';
import assert from 'node:assert/strict';
import * as rss from '../src/fonti/rss.js';
import * as youtube from '../src/fonti/youtube.js';
import * as telegram from '../src/fonti/telegram.js';
import * as bluesky from '../src/fonti/bluesky.js';
import * as mastodon from '../src/fonti/mastodon.js';

const adesso = Date.parse('2027-01-01T21:00:00Z');
const risposte = mappa => async url => {
  const chiave = Object.keys(mappa).find(k => String(url).includes(k));
  if (!chiave) throw new Error('404 ' + url);
  return { stato: 200, testo: mappa[chiave], url: String(url) };
};
const leggi = (modulo, fonte, mappa, memoria = { canali: {} }) =>
  modulo.leggi({ id: 'f', nome: 'Fonte', sotto: 'mondo', ...fonte }, { prendi: risposte(mappa), memoria, adesso });

const RSS = `\n<?xml version="1.0"?><rss xmlns:media="http://search.yahoo.com/mrss/"><channel>
<item><title><![CDATA[L&#39;accordo sul clima]]></title><link>http://a.it/1</link><pubDate>ven, 01 gen 2027 20:00:00 GMT</pubDate>
 <description>&lt;p&gt;Testo breve&lt;/p&gt;</description><media:content url="https://a.it/1.jpg" width="1200" height="675"/></item>
<item><title>Con allegato</title><link>https://a.it/2</link><pubDate>Fri, 01 Jan 2027 19:00:00 GMT</pubDate><enclosure url="https://a.it/2.jpg" type="image/jpeg"/></item>
<item><title>Foto nel testo</title><link>https://a.it/3</link><pubDate>Fri, 01 Jan 2027 18:00:00 GMT</pubDate><description><![CDATA[<img src="https://a.it/3.jpg?a=1&amp;b=2">Ciao]]></description></item>
<item><title></title><link>https://a.it/4</link></item><item><title>Senza data</title><link>https://a.it/5</link></item></channel></rss>`;

test('RSS: titolo, link, data italiana e foto dai tre posti possibili', async () => {
  const r = await leggi(rss, { url: 'https://a.it/rss' }, { 'a.it/rss': RSS });
  assert.deepEqual(r.map(x => x.titolo), ["L'accordo sul clima", 'Con allegato', 'Foto nel testo']);
  assert.deepEqual(r.map(x => x.foto?.url), ['https://a.it/1.jpg', 'https://a.it/2.jpg', 'https://a.it/3.jpg?a=1&b=2']);
  assert.equal(r[0].url, 'https://a.it/1'); assert.equal(r[0].data, '2027-01-01T20:00:00.000Z');
  assert.equal(r[0].estratto, 'Testo breve'); assert.equal(r[0].tipo, 'testata'); assert.equal(r[0].foto.larghezza, 1200);
});
test('Atom: sceglie il link alternativo', async () => {
  const atom = `<feed xmlns="http://www.w3.org/2005/Atom"><entry><title type="html">Uno</title><link rel="self" href="https://a.it/s"/><link rel="alternate" href="https://a.it/u"/><updated>2027-01-01T10:00:00Z</updated><summary>S</summary></entry></feed>`;
  const [x] = await leggi(rss, { url: 'https://a.it/atom' }, { atom });
  assert.equal(x.url, 'https://a.it/u'); assert.equal(x.data, '2027-01-01T10:00:00.000Z');
});
test('RSS: una pagina senza articoli è un errore', async () => {
  await assert.rejects(leggi(rss, { url: 'https://a.it/rss' }, { 'a.it/rss': '<html><body>Manutenzione</body></html>' }), /nessun contenuto/);
  await assert.rejects(leggi(rss, { url: 'https://a.it/rss' }, { 'a.it/rss': '' }), /nessun contenuto/);
});

const YT = `<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/"><entry><yt:videoId>6k27vHspv9Q</yt:videoId><title>Il ponte</title><link rel="alternate" href="https://www.youtube.com/watch?v=6k27vHspv9Q"/><published>2027-01-01T10:00:00+00:00</published><media:group><media:description>Come è fatto</media:description></media:group></entry>
<entry><yt:videoId>abcdefghijk</yt:videoId><title>Corto</title><link rel="alternate" href="https://www.youtube.com/shorts/abcdefghijk"/><published>2027-01-01T11:00:00+00:00</published></entry></feed>`;
test('YouTube: trova il canale, lo ricorda e legge i video', async () => {
  const memoria = { canali: {} };
  const r = await leggi(youtube, { canale: '@geopop' }, { '/@geopop': '"externalId":"UC1234567890123456789012"', 'channel_id=UC1234567890123456789012': YT }, memoria);
  assert.equal(memoria.canali['@geopop'], 'UC1234567890123456789012');
  assert.equal(r[0].video.youtube, '6k27vHspv9Q'); assert.equal(r[0].tipo, 'video');
  assert.equal(r[0].foto.url, 'https://i.ytimg.com/vi/6k27vHspv9Q/maxresdefault.jpg');
});
test('YouTube: i video verticali brevi sono segnati', async () => {
  const r = await leggi(youtube, { canale: '@g' }, { channel_id: YT }, { canali: { '@g': 'UC1234567890123456789012' } });
  assert.deepEqual(r.map(x => !!x.video.breve), [false, true]);
});

const TG = `<div class="tgme_widget_message_wrap"><div class="tgme_widget_message" data-post="canale/10">
<a class="tgme_widget_message_photo_wrap" style="width:800px;background-image:url('https://cdn4.telesco.pe/file/x.jpg')"></a>
<div class="tgme_widget_message_text js-message_text">🔴 <b>Titolo della notizia</b><br/><br/>Il resto del testo con i dettagli.<br/><a href="https://testata.it/articolo?utm_source=tg">Leggi</a></div>
<time datetime="2027-01-01T20:00:00+00:00" class="time">20:00</time></div></div>
<div class="tgme_widget_message_wrap"><div class="tgme_widget_message" data-post="canale/11"><time datetime="2027-01-01T20:10:00+00:00" class="time">20:10</time></div></div>`;
test('Telegram: titolo, testo, link, foto; i messaggi vuoti si saltano', async () => {
  const r = await leggi(telegram, { canale: 'canale' }, { 't.me/s/canale': TG });
  assert.equal(r.length, 1);
  assert.equal(r[0].titolo, 'Titolo della notizia'); assert.equal(r[0].estratto, 'Il resto del testo con i dettagli.');
  assert.equal(r[0].url, 'https://t.me/canale/10'); assert.equal(r[0].articolo, 'https://testata.it/articolo');
  assert.equal(r[0].foto.url, 'https://cdn4.telesco.pe/file/x.jpg'); assert.equal(r[0].rete, 'telegram');
});
test('Telegram: canale senza anteprima pubblica è un errore', () =>
  assert.rejects(leggi(telegram, { canale: 'x' }, { 't.me/s/x': '<html></html>' }), /nessun contenuto/));

const post = (testo, extra = {}) => ({ post: { uri: 'at://did/app.bsky.feed.post/abc' + testo.length, author: { handle: 'ilpost.it', displayName: 'il Post' }, record: { text: testo, createdAt: '2027-01-01T18:00:00Z', ...extra.record }, embed: extra.embed }, ...extra.feed });
test('Bluesky: scheda con articolo collegato, niente ripubblicazioni', async () => {
  const feed = JSON.stringify({ feed: [
    post('Perché il ponte è chiuso da tre mesi, spiegato bene', { embed: { external: { uri: 'https://ilpost.it/a', title: 'Il ponte chiuso', description: 'D', thumb: 'https://cdn.bsky.app/t.jpg' } } }),
    post('Ripubblicato da altri, non deve entrare nel flusso', { feed: { reason: {} } }), post('Ciao')] });
  const r = await leggi(bluesky, { profilo: 'ilpost.it' }, { getAuthorFeed: feed });
  assert.equal(r.length, 1); assert.equal(r[0].articolo, 'https://ilpost.it/a');
  assert.equal(r[0].url, 'https://bsky.app/profile/ilpost.it/post/abc51'); assert.equal(r[0].tipo, 'post');
});
test('Mastodon: usa la riserva e scarta le conversazioni', async () => {
  const stato = (content, extra = {}) => ({ id: '1' + content.length, created_at: '2027-01-01T18:00:00Z', url: 'https://mastodon.uno/@ambiente/1', content, mentions: [], media_attachments: [], sensitive: false, spoiler_text: '', ...extra });
  const visti = [];
  const prendi = async url => {
    visti.push(url);
    if (url.includes('//mastodon.uno/')) throw new Error('fermo');
    if (url.includes('lookup')) return { stato: 200, testo: '{"id":"9"}', url };
    return { stato: 200, url, testo: JSON.stringify([stato('<p>Nuovo parco eolico in mare al largo della Sardegna</p>'), stato('<p>Ciao a tutti e grazie per i messaggi di oggi</p>', { mentions: [{}] }), stato('<p>Contenuto delicato con avviso davanti al testo</p>', { sensitive: true })]) };
  };
  const r = await mastodon.leggi({ id: 'm', nome: 'Ambiente', sotto: 'ambiente', profilo: 'ambiente@mastodon.uno' }, { prendi, memoria: { canali: {} }, adesso });
  assert.equal(r.length, 1); assert.ok(visti.some(u => u.includes('//mastodon.social/')));
  assert.equal(r[0].titolo, 'Nuovo parco eolico in mare al largo della Sardegna');
});
