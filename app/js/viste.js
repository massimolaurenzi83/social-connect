// Le schermate come testo HTML. Ogni valore che arriva da fuori passa da esc() o sicuro().
import { ARGOMENTI, SOTTO, argomento } from './argomenti.js';
import { tipoDi } from './ordine.js';
import { T, lingua } from './testi.js';
import { esc, fa, perStile, sicuro, video as codiceVideo } from './testo.js';

const D = {
  flusso: '<path d="M5 4h14v11H5zM8 19h8"/>', esplora: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', segui: '<path d="M12 5v14M5 12h14"/>', salvati: '<path d="M7 4h10v16l-5-4-5 4z"/>',
  condividi: '<path d="M12 15V4m-4 4 4-4 4 4M5 13v7h14v-7"/>', impostazioni: '<path d="M4 7h9m5 0h2M4 17h2m5 0h9"/><circle cx="15.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>', ok: '<path d="m5 12 5 5 9-10"/>', play: '<path d="M8 5v14l11-7z"/>', muto: '<path d="M4 9v6h4l5 4V5L8 9zM17 9l4 6m0-6-4 6"/>', audio: '<path d="M4 9v6h4l5 4V5L8 9zM17 9q2 3 0 6"/>',
  dito: '<path d="M6 11a6 6 0 0 1 12 0v2M9 20q-1-3-1-6v-3a4 4 0 0 1 8 0v3q0 3-1 5M12 11v4q0 3 1 6M5 16q-.5-2-.5-4"/>', fonti: '<path d="M4 5h11v8H9l-3 3v-3H4zM18 9h2v8h-2v3l-3-3h-4v-1"/>'
};
export const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${D[n]}</svg>`;
const RETE = '<svg class="wv" viewBox="0 0 512 512" aria-hidden="true"><g fill="currentColor" stroke="currentColor" stroke-width="22" stroke-linecap="round"><path d="M256 264V96M256 264l148-102M256 264l136 128M256 264 120 392M256 264 108 162"/><g stroke="none"><circle cx="256" cy="264" r="70"/><circle cx="256" cy="96" r="40"/><circle cx="404" cy="162" r="46"/><circle cx="392" cy="392" r="50"/><circle cx="120" cy="392" r="46"/><circle cx="108" cy="162" r="50"/></g></g></svg>';

export const nomeArgomento = a => lingua === 'it' ? a.nome : a.en;
export const nomeSotto = s => SOTTO[s]?.[lingua === 'it' ? 0 : 1] ?? '';
export const tinte = id => { const a = argomento(id); return `style="--c:${a.colore};--c2:${a.colore2};--on:${a.testo};--go:${a.testo === '#ffffff' ? '#000' : '#fff'}"`; };
export const colora = (e, id) => { const a = argomento(id); e.style.setProperty('--c', a.colore); e.style.setProperty('--c2', a.colore2); e.style.setProperty('--on', a.testo); };

const RETI = new Set(['youtube', 'telegram', 'bluesky', 'mastodon']);
const logoDi = p => RETI.has(p.rete) ? p.rete : p.tipo === 'video' ? 'youtube' : null;
const numero = x => Math.max(0, Math.trunc(Number(x)) || 0);
const segno = p => logoDi(p) ? `<img src="loghi/${logoDi(p)}.svg" alt="">` : `<i class="fi" aria-hidden="true">${esc((p.fonte || '?')[0].toUpperCase())}</i>`;
const firma = (s, altre = true) => `<div class="by">${segno(s.principale)}<span>${esc(s.principale.fonte)}, ${fa(s.data, Date.now(), lingua)}${altre && numero(s.fonti) > 1 ? ` ${numero(s.fonti) === 2 ? T('fonteE1') : T('fonteE', { n: numero(s.fonti) - 1 })}` : ''}</span></div>`;
const foto = (u, pigra = true) => `<img src="${esc(sicuro(u))}" alt="" referrerpolicy="no-referrer" decoding="async" ${pigra ? 'loading="lazy"' : ''}>`;
const parole = t => esc(t).split(/\s+/).map((x, i) => `<span style="--i:${Math.min(i, 16)}">${x}</span>`).join(' ');
const corpo = t => t.length < 50 ? 42 : t.length < 80 ? 35 : t.length < 120 ? 30 : 25;

export function carta(x, n, salvate) {
  if (x.tipo !== 'storia') return avvisoFlusso(x);
  const { s } = x, tipo = tipoDi(s), pieno = !s.video && !s.foto, fonti = numero(s.fonti), copertina = perStile(s.foto?.url ?? (s.video ? `https://i.ytimg.com/vi/${codiceVideo(s.video.youtube)}/hqdefault.jpg` : ''));
  const sopra = tipo === 'video' ? `<div class="bl" style="background-image:url('${copertina}')"></div><div class="vd" style="background-image:url('${copertina}')"></div>` : s.foto ? `<div class="ph">${foto(s.foto.url, n > 1)}</div>` : '';
  return `<article class="k ${pieno ? `testo ${tipo}` : tipo === 'video' ? `vid ${s.video.breve ? 'alto' : ''}` : ''}" data-id="${esc(s.id)}" ${tinte(s.argomento)}>${sopra}<div class="co">${pieno ? RETE : ''}${fonti > 1 ? `<button class="fo" data-a="apri">${ic('fonti')}${T('fontiN', { n: fonti })}</button>` : ''}<h2 style="--f:${corpo(s.titolo)}px">${parole(s.titolo)}</h2>${pieno && s.estratto ? `<p>${esc(s.estratto)}</p>` : ''}${firma(s, false)}<div class="ac"><button class="go" data-a="apri">${tipo === 'video' ? T('guarda') : tipo === 'post' ? T('leggiPost') : T('leggi')}</button>${tipo === 'video' ? `<button data-a="audio" aria-label="${T('audio')}">${ic('muto')}</button>` : ''}<button class="sv ${salvate.has(s.id) ? 'on' : ''}" data-a="salva" aria-label="${T('salva')}" aria-pressed="${salvate.has(s.id)}">${ic('salvati')}</button><button data-a="condividi" aria-label="${T('condividi')}">${ic('condividi')}</button></div></div></article>`;
}
function avvisoFlusso(x) {
  const v = { pari: ['tecnologia', T('pariTitolo'), T('pariTesto'), `<button class="go" data-a="avanti">${T('pariNuove')}</button>`], invito: ['scienza', T('invitoTitolo'), T('invitoTesto'), `<button class="go" data-a="scegli">${T('invitoSi')}</button><button data-a="invito-no" style="width:auto;padding:0 16px">${T('invitoNo')}</button>`], vuoto: ['tecnologia', T('vuotoTitolo'), x.testo ?? T('vuotoTesto'), `<button class="go" data-a="scegli">${T('invitoSi')}</button>`] }[x.tipo];
  return `<article class="k testo avv" data-t="${x.tipo}" ${tinte(v[0])}><div class="co">${RETE}<h2 style="--f:46px">${parole(v[1])}</h2><p>${esc(v[2])}</p><div class="ac">${v[3]}</div></div></article>`;
}

export const binario = (voci, scelta) => voci.map(v => `<button data-c="${esc(v.id)}" class="${v.id === scelta ? 'on' : ''}" aria-pressed="${v.id === scelta}">${esc(v.nome)}</button>`).join('');
export const barra = scelta => `<div class="marca"><img src="icone/icona.svg" alt="">Social Connect</div>` + ['flusso', 'esplora', 'segui', 'salvati'].map(k => `<button data-v="${k}" class="${k === scelta ? 'on' : ''}" ${k === scelta ? 'aria-current="page"' : ''}>${ic(k)}${T(k)}</button>`).join('');

const forma = (s, n) => tipoDi(s) === 'post' || tipoDi(s) === 'parole' ? 'x' : n % 7 === 0 ? 'b' : n % 7 === 3 ? 'h' : '';
export const riquadro = (s, n) => `<button class="t ${forma(s, n)}" data-o="${esc(s.id)}" ${tinte(s.argomento)}>${s.foto ? foto(s.foto.url).replace('<img', '<img class="p"') : ''}${s.video ? `<span class="pv">${ic('play')}</span>` : ''}<div><b>${esc(s.titolo)}</b>${n % 7 === 0 || forma(s, n) === 'x' ? `<small>${esc(s.principale.fonte)}, ${fa(s.data, Date.now(), lingua)}</small>` : ''}</div></button>`;
export const salvata = (s, n) => `<div class="cella ${forma(s, n).replace('x', '')}">${riquadro(s, n)}<button class="via" data-a="togli" data-id="${esc(s.id)}" aria-label="${T('togli')}">${ic('x')}</button></div>`;

export const TIPI = [['tutto', null], ['video', 'youtube'], ['telegram', 'telegram'], ['bluesky', 'bluesky'], ['mastodon', 'mastodon'], ['testate', null]];
export const esplora = (q, tipo) => `<div class="pg"><header><h1>${T('esplora')}</h1></header><label class="q">${ic('esplora')}<input id="q" type="search" enterkeyhint="search" autocomplete="off" value="${esc(q)}" placeholder="${T('cerca')}" aria-label="${T('cerca')}"></label><div class="filtri">${TIPI.map(([id, logo]) => `<button class="ch ${id === tipo ? 'on' : ''}" aria-pressed="${id === tipo}" data-tipo="${id}">${logo ? `<img src="loghi/${logo}.svg" alt="">` : ''}${{ tutto: T('tutto'), video: T('video'), testate: T('testate') }[id] ?? id[0].toUpperCase() + id.slice(1)}</button>`).join('')}</div><div id="par"></div><div class="mz" id="mz"></div></div>`;

const TIPO_FONTE = { rss: 'testata', youtube: 'canaleYoutube', telegram: 'canaleTelegram', bluesky: 'profiloBluesky', mastodon: 'profiloMastodon' };
const APP = [['facebook', 'Facebook', 'https://www.facebook.com/'], ['instagram', 'Instagram', 'https://www.instagram.com/'], ['whatsapp', 'WhatsApp', 'https://web.whatsapp.com/'], ['x', 'X', 'https://x.com/'], ['tiktok', 'TikTok', 'https://www.tiktok.com/']];
export function segui({ prefs, storie, fonti }) {
  const acceso = s => !prefs.seguiti || prefs.seguiti.includes(s), tolte = new Set(prefs.fontiTolte);
  const immagine = id => storie.find(s => s.argomento === id && s.foto && !s.video)?.foto.url ?? storie.find(s => s.argomento === id && s.foto)?.foto.url;
  const gruppi = Object.entries(TIPO_FONTE).map(([tipo, nome]) => [tipo, nome, [...new Map(fonti.filter(f => f.tipo === tipo).map(f => [f.nome, f])).values()].sort((a, b) => a.nome.localeCompare(b.nome))]).filter(g => g[2].length);
  return `<div class="pg"><header><h1>${T('segui')}</h1><button class="sq" data-a="impostazioni" aria-label="${T('impostazioni')}">${ic('impostazioni')}</button></header><p class="sub">${T('seguiTesto')}</p>
<div class="fw">${ARGOMENTI.map(a => { const on = a.sotto.some(acceso), u = immagine(a.id); return `<button class="f ${on ? 'on' : ''}" aria-pressed="${on}" data-f="${a.id}" ${tinte(a.id)}>${u ? foto(u) : ''}<i>${ic('ok')}</i><b>${nomeArgomento(a)}</b></button>`; }).join('')}</div>
<details class="det"><summary>${T('dettaglio')}${ic('segui')}</summary>${ARGOMENTI.filter(a => a.sotto.length > 1).map(a => `<div class="gr" ${tinte(a.id)}><h4>${nomeArgomento(a)}</h4><div class="cs">${a.sotto.map(s => `<button class="ch ${acceso(s) ? 'on' : ''}" aria-pressed="${acceso(s)}" data-s="${s}">${nomeSotto(s)}</button>`).join('')}</div></div>`).join('')}</details>
<div class="sez"><h3>${T('paroleTitolo')}</h3><p class="sub">${T('paroleTesto')}</p><div class="agg"><input id="np" type="text" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="AS Roma" aria-label="${T('paroleTitolo')}"><button data-a="aggiungi">${T('aggiungi')}</button></div><div class="cs">${prefs.parole.map(p => `<button class="ch on" data-a="togli-parola" data-p="${esc(p)}" aria-label="${T('togli')} ${esc(p)}">${esc(p)}${ic('x')}</button>`).join('')}</div></div>
<div class="sez"><h3>${T('fontiTitolo')}</h3><p class="sub">${T('fontiTesto')}</p>${gruppi.map(([tipo, nome, elenco]) => `<details class="piu"><summary><span class="gn">${tipo === 'rss' ? '' : `<img src="loghi/${tipo}.svg" alt="">`}${tipo === 'rss' ? T('testate') : tipo[0].toUpperCase() + tipo.slice(1).replace('tube', 'Tube')} (${elenco.length})</span>${ic('segui')}</summary>${elenco.map(f => { const on = !tolte.has(f.nome); return `<div class="r">${segno({ fonte: f.nome, rete: tipo === 'rss' ? null : tipo })}<div>${esc(f.nome)}<small>${T(nome)}, ${nomeSotto(f.sotto)}</small></div><button data-fonte="${esc(f.nome)}" class="${on ? 'on' : ''}" aria-pressed="${on}">${on ? T('seguitaBtn') : T('seguiBtn')}</button></div>`; }).join('')}</details>`).join('')}</div>
<div class="sez"><h3>${T('app')}</h3><p class="sub">${T('appTesto')}</p><div class="app">${APP.map(([l, n, u]) => `<a href="${u}" target="_blank" rel="noopener"><img src="loghi/${l}.svg" alt="">${n}</a>`).join('')}</div></div></div>`;
}
export const salvati = l => `<div class="pg"><header><h1>${T('salvati')}</h1></header><div class="mz">${l.length ? l.map(salvata).join('') : `<div class="no">${T('salvatiVuoto')}</div>`}</div></div>`;

const riga = s => `<button class="l ${s.foto ? '' : 'pic'}" data-o="${esc(s.id)}">${s.foto ? foto(s.foto.url) : `<span class="lo">${segno(s.principale)}</span>`}<span>${esc(s.titolo)}<small>${esc(s.principale.fonte)}, ${fa(s.data, Date.now(), lingua)}</small></span></button>`;
const altro = a => { const dentro = `<span class="lo">${segno(a)}</span><span>${esc(a.titolo)}<small>${esc(a.fonte)}, ${fa(a.data, Date.now(), lingua)}</small></span>`; return a.video ? `<button class="l pic" data-a="video" data-y="${esc(a.video.youtube)}" data-u="${esc(sicuro(a.url))}">${dentro}</button>` : `<a class="l pic" href="${esc(sicuro(a.url))}" target="_blank" rel="noopener">${dentro}</a>`; };

export function scheda(s, { vicine, salvata, lettore }) {
  const a = argomento(s.argomento), tipo = tipoDi(s), indirizzo = esc(sicuro(s.principale.articolo ?? s.principale.url));
  const sopra = s.video ? `<div class="vs" id="vs" style="background-image:url('${perStile(s.foto?.url ?? '')}')"></div>` : `<div class="vs" id="vs" hidden></div>`;
  return `<div class="x"><span class="tag">${nomeArgomento(a)}</span><div><button class="sq sv ${salvata ? 'on' : ''}" data-a="salva-scheda" aria-label="${T('salva')}" aria-pressed="${salvata}">${ic('salvati')}</button><button class="sq" data-a="condividi-scheda" aria-label="${T('condividi')}">${ic('condividi')}</button><button class="sq chiudi" data-a="chiudi" aria-label="${T('chiudi')}">${ic('x')}</button></div></div>${sopra}<h2>${esc(s.titolo)}</h2>${firma(s)}${s.estratto ? `<p class="tx">${esc(s.estratto)}</p>` : ''}<p class="nota" hidden>${T('nota')}</p><a class="cta" ${s.video && lettore ? 'hidden' : ''} href="${indirizzo}" target="_blank" rel="noopener">${tipo === 'video' ? T('apriVideo') : tipo === 'post' && !s.principale.articolo ? T('apriPost') : T('apriArticolo')}</a>${s.altri.length ? `<div class="g"><h3>${T('altri')}</h3>${s.altri.map(altro).join('')}</div>` : ''}<div id="talk"></div>${vicine.length ? `<h3>${T('ancora', { a: nomeArgomento(a) })}</h3>${vicine.map(riga).join('')}` : ''}<div class="fine"><button data-a="nascondi-storia">${T('nascondiStoria')}</button><button data-a="segnala" data-u="${indirizzo}">${T('segnala')}</button></div>`;
}
export const commenti = l => !l.length ? '' : `<h3>${T('persone')}</h3>` + l.map(p => { const u = `https://bsky.app/profile/${encodeURIComponent(p.author.handle)}/post/${encodeURIComponent(p.uri.split('/').pop())}`; return `<div class="cm">${p.author.avatar ? foto(p.author.avatar) : '<i></i>'}<div><b>${esc(p.author.displayName || p.author.handle)}</b>${esc(String(p.record.text).replace(/https?:\S+/g, '').trim().slice(0, 190))}<small>Bluesky, ${fa(p.record.createdAt, Date.now(), lingua)}, ${T('miPiace', { n: numero(p.likeCount) })}</small><div class="az"><button data-a="segnala" data-u="${esc(u)}" data-h="${esc(p.author.handle)}">${T('segnala')}</button><button data-a="nascondi-persona" data-h="${esc(p.author.handle)}">${T('nascondiPersona')}</button></div></div></div>`; }).join('');

const scelta = (id, voci, attiva, ferme = []) => `<div class="sg" data-g="${id}">${voci.map((v, n) => `<button class="${n === attiva ? 'on' : ''}" aria-pressed="${n === attiva}" ${ferme.includes(n) ? 'disabled' : ''}>${v}</button>`).join('')}</div>`;
export function impostazioni(i, { nativa, impronta }) {
  return `<div class="x"><span style="font-size:24px;font-weight:850;font-stretch:80%">${T('impostazioni')}</span><div><button class="sq chiudi" data-a="chiudi" aria-label="${T('chiudi')}">${ic('x')}</button></div></div>
<div class="o"><b>${T('notifiche')}</b>${scelta('notifiche', [T('n0'), T('n1'), T('n2')], nativa ? i.notifiche : 0, nativa ? [] : [1, 2])}<p id="nt">${nativa ? T('nt' + i.notifiche) : T('ntWeb')}</p></div>
<div class="o"><b>${T('videoFlusso')}</b>${scelta('video', [T('v0'), T('v1')], i.video)}</div>
<div class="o"><b>${T('aspetto')}</b>${scelta('aspetto', [T('a0'), T('a1'), T('a2')], i.aspetto)}</div>
<div class="o"><b>${T('testo')}</b>${scelta('testo', [T('t0'), T('t1'), T('t2')], i.testo)}<p class="tx" style="color:var(--ink);margin:12px 0 0">${T('testoProva')}</p></div>
<div class="o"><button class="sw" role="switch" data-a="blocco" aria-checked="${i.blocco}" ${impronta || i.blocco ? '' : 'disabled'}><span>${T('blocco')}<small>${impronta || i.blocco ? T('bloccoTesto') : T('bloccoNo')}</small></span><i></i></button></div>
<div class="fine"><a href="privacy.html" data-dentro>${T('privacy')}</a><button data-a="segnala" data-u="">${T('contatti')}</button><button data-a="ripristina">${T('ripristina')}</button></div><div id="conf"></div>`;
}
