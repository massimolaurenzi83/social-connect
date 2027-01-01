// Avvio, navigazione e gesti. La logica sta negli altri moduli.
import { ARGOMENTI, argomento } from './argomenti.js';
import { alTocco, permesso, sincronizza } from './avvisi.js';
import * as blocco from './blocco.js';
import { cerca } from './commenti.js';
import { indirizzoSegnalazione } from './contatti.js';
import { basi, creaDati } from './dati.js';
import { barre, condividi, finestra, nativo } from './nativo.js';
import { componi, contieneParola, filtra, mescola, punteggio, testiDi, tipoDi } from './ordine.js';
import { MAX_PAROLE, MAX_SALVATI, apri as apriPreferenze, azzera, salva as scriviPreferenze } from './stato.js';
import { T, lingua } from './testi.js';
import { fa, piatto, video as codiceVideo } from './testo.js';
import * as video from './video.js';
import * as viste from './viste.js';

const $ = id => document.getElementById(id), A = $('app'), F = $('flusso'), S = $('sh');
const largo = matchMedia('(min-width:900px)'), chiaro = matchMedia('(prefers-color-scheme:light)'), dati = creaDati({ basi: basi(nativo()) });
const BLOCCO_CARTE = 12, MEZZORA = 18e5, CINQUE_MINUTI = 3e5;

const p = apriPreferenze();
const st = { storie: [], fonti: [], aggiornato: null, vista: 'flusso', scelta: 'perTe', lista: [], rese: 0, carta: null, aperta: null, audio: false, q: '', tipo: 'tutto', pronte: null, senzaRete: false, tolta: null };

let scrittura;
let azzerato = false; // dopo "Ripristina" non si riscrive nulla
const scrivi = () => azzerato || scriviPreferenze(p);
const ricorda = () => { clearTimeout(scrittura); scrittura = setTimeout(scrivi, 250); };
const salvate = () => new Set(p.salvati.map(s => s.id));
const trova = id => st.storie.find(s => s.id === id) ?? p.salvati.find(s => s.id === id);

/* ---------- aspetto ---------- */
function aspetto() {
  const i = p.impostazioni, t = i.aspetto === 0 ? (chiaro.matches ? 'light' : 'dark') : i.aspetto === 2 ? 'light' : 'dark';
  document.documentElement.dataset.theme = t; document.documentElement.lang = lingua;
  A.style.setProperty('--z', [0.88, 1, 1.18][i.testo]); coloraBarre();
}
// Orario e batteria: chiari sulle foto del flusso, scuri sulle schermate chiare. Dove l'app non arriva ai bordi lo sfondo è sempre scuro.
let aiBordi;
function coloraBarre() {
  if (!nativo()) return;
  aiBordi ??= parseFloat(getComputedStyle($('bar')).paddingTop) > 17;
  barre(!aiBordi || st.vista === 'flusso' || document.documentElement.dataset.theme === 'dark');
}
function tinta(id) { st.tinta = id; viste.colora($('dock'), id); viste.colora($('bar'), id); }

/* ---------- flusso ---------- */
function voci() {
  const segue = a => !p.seguiti || a.sotto.some(s => p.seguiti.includes(s));
  return [{ id: 'perTe', nome: T('perTe') }, ...p.parole.map(x => ({ id: 'p:' + x, nome: x })), ...ARGOMENTI.filter(a => segue(a) && st.storie.some(s => s.argomento === a.id)).map(a => ({ id: a.id, nome: viste.nomeArgomento(a) }))];
}
function disponibili() {
  if (st.scelta.startsWith('p:')) return filtra(st.storie, p, true).filter(s => contieneParola(testiDi(s), st.scelta.slice(2)));
  const l = filtra(st.storie, p);
  return st.scelta === 'perTe' ? l : l.filter(s => s.argomento === st.scelta);
}
const occhio = new IntersectionObserver(v => v.forEach(e => e.isIntersecting && attiva(e.target)), { root: F, threshold: 0.6 });

function flusso() {
  if (!voci().some(v => v.id === st.scelta)) st.scelta = 'perTe';
  const perTe = st.scelta === 'perTe', l = disponibili();
  st.lista = l.length ? componi(l, perTe ? p : { ...p, invito: false }, { ultimaVisita: perTe ? p.ultimaVisita : 0 }) : [{ tipo: 'vuoto', testo: st.scelta.startsWith('p:') ? T('vuotoParola') : undefined }];
  video.ferma(); occhio.disconnect(); st.carta = null; st.rese = 0; F.innerHTML = ''; F.scrollTop = 0;
  altre(); binario();
}
function altre() {
  const s = salvate(), pezzo = st.lista.slice(st.rese, st.rese + BLOCCO_CARTE);
  if (!pezzo.length) return;
  const t = document.createElement('template');
  t.innerHTML = pezzo.map((x, i) => viste.carta(x, st.rese + i, s)).join('');
  const nuove = [...t.content.children];
  st.rese += pezzo.length; F.append(t.content); nuove.forEach(e => occhio.observe(e));
}
function binario() {
  $('rail').innerHTML = viste.binario(voci(), st.scelta);
  const on = $('rail').querySelector('.on');
  on?.scrollIntoView({ inline: 'center', block: 'nearest' });
}
let vista1, pannello;
function attiva(e) {
  if (st.carta === e) return;
  st.carta?.classList.remove('on'); video.ferma(); clearTimeout(vista1); clearTimeout(pannello);
  st.carta = e; e.classList.add('on');
  if ([...F.children].indexOf(e) >= st.rese - 4) altre();
  const s = trova(e.dataset.id);
  if (!s) return tinta(e.dataset.t === 'invito' ? 'scienza' : 'tecnologia');
  tinta(s.argomento);
  vista1 = setTimeout(() => { p.viste[s.id] = Date.now(); ricorda(); }, 1000);
  if (largo.matches && !st.impostazioni) pannello = setTimeout(() => riempi(s, false), 220);
  avviaVideo(e, s);
}
function avviaVideo(e, s) {
  if (!s.video || p.impostazioni.video !== 0 || st.vista !== 'flusso' || $('lk').classList.contains('on') || (st.aperta && !largo.matches)) return;
  const v = e.querySelector('.vd'), id = codiceVideo(s.video.youtube);
  if (v && id) video.inFlusso(v, id, s.titolo, { parte() { v.classList.add('ok'); if (st.audio) video.comando('unMute'); }, negato() { e.classList.add('nov'); } });
}

/* ---------- scheda ---------- */
let domanda;
function riempi(s, suona) {
  st.impostazioni = false;
  const vicine = st.storie.filter(x => x.argomento === s.argomento && x.id !== s.id).sort((a, b) => (b.sotto === s.sotto) - (a.sotto === s.sotto) || b.data.localeCompare(a.data)).slice(0, 5);
  S.dataset.id = s.id; S.setAttribute('aria-label', s.titolo); viste.colora(S, s.argomento);
  S.innerHTML = viste.scheda(s, { vicine, salvata: salvate().has(s.id), lettore: true }); S.scrollTop = 0;
  const id = codiceVideo(s.video?.youtube);
  if (id && suona) suonaInScheda(id, s.titolo); else if (id) $('vs').innerHTML = `<button class="parti" data-a="parti" aria-label="${T('guarda')}">${viste.ic('play')}</button>`;
  domanda?.abort(); domanda = new AbortController();
  setTimeout(() => S.dataset.id === s.id && cerca(s, p.nascosti.persone, domanda.signal).then(l => { if (S.dataset.id === s.id && $('talk')) { st.commenti = l; $('talk').innerHTML = viste.commenti(l); } }).catch(() => {}), suona ? 0 : 500);
}
function suonaInScheda(id, titolo) {
  const v = $('vs'); v.hidden = false; v.innerHTML = '';
  video.inScheda(v, id, titolo, () => { S.querySelector('.nota').hidden = false; S.querySelector('.cta').hidden = false; });
}
let prima;
function mostraPannello(etichetta) {
  if (!S.classList.contains('on')) prima = document.activeElement;
  S.classList.add('on'); $('sc').classList.add('on');
  if (!largo.matches) { S.setAttribute('role', 'dialog'); S.setAttribute('aria-modal', 'true'); S.querySelector('.chiudi')?.focus({ preventScroll: true }); }
}
function apri(id, spingi = true) {
  const s = trova(id); if (!s) return;
  p.affinita[s.sotto] = Math.min(30, (p.affinita[s.sotto] ?? 0) + 1); p.viste[s.id] = Date.now(); ricorda();
  if (spingi && !largo.matches) history.pushState({ v: st.vista, s: id }, '');
  st.aperta = id; riempi(s, !!s.video); mostraPannello();
}
function nascondi() {
  st.aperta = null; st.impostazioni = false; domanda?.abort();
  if (S.querySelector('iframe')) video.ferma();
  S.classList.remove('on'); $('sc').classList.remove('on'); S.removeAttribute('aria-modal');
  prima?.focus?.({ preventScroll: true }); prima = null;
  const s = st.carta && trova(st.carta.dataset.id);
  if (s && st.vista === 'flusso') { avviaVideo(st.carta, s); if (largo.matches) riempi(s, false); }
}
const chiudi = () => history.state?.s || history.state?.i ? history.back() : nascondi();

/* ---------- altre schermate ---------- */
function esplora() { $('esplora').innerHTML = viste.esplora(st.q, st.tipo); griglia(); }
function griglia() {
  const w = piatto(st.q).trim(), tipo = s => st.tipo === 'tutto' || (st.tipo === 'video' ? !!s.video : st.tipo === 'testate' ? s.principale.tipo === 'testata' : s.principale.rete === st.tipo || s.altri.some(a => a.rete === st.tipo));
  const ora = Date.now(), l = filtra(st.storie, p, true).filter(s => tipo(s) && (!w || piatto([testiDi(s), s.principale.fonte, ...s.altri.map(a => a.fonte), argomento(s.argomento).nome, viste.nomeSotto(s.sotto)].join(' ')).includes(w)));
  const trovate = mescola(l.map(s => [punteggio(s, p, ora), s]).sort((a, b) => b[0] - a[0]).map(x => x[1])).slice(0, 84);
  $('mz').innerHTML = trovate.length ? trovate.map(viste.riquadro).join('') : `<div class="no"></div>`;
  if (!trovate.length) $('mz').firstChild.textContent = T('nessuno', { q: st.q.trim() || $('esplora').querySelector('.filtri .on').textContent });
  const q = st.q.trim(), gia = p.parole.some(x => piatto(x) === piatto(q));
  $('par').innerHTML = '';
  if (q.length >= 3) { const b = document.createElement('button'); b.className = 'ch' + (gia ? '' : ' on'); b.style.marginBottom = '16px'; b.dataset.a = 'segui-ricerca'; b.disabled = gia; b.textContent = T(gia ? 'seguita' : 'seguiParola', { q }); $('par').append(b); }
  osserva($('mz'));
}
function segui() { $('segui').innerHTML = viste.segui({ prefs: p, storie: st.storie, fonti: st.fonti }); osserva($('segui')); }
function salvatiVista() { $('salvati').innerHTML = viste.salvati(p.salvati); osserva($('salvati')); }
const RIEMPI = { esplora, segui, salvati: salvatiVista };
function vai(v, spingi = true) {
  if (spingi && v !== st.vista) v === 'flusso' && history.state?.v ? history.replaceState({ v }, '') : history.pushState({ v }, '');
  if (spingi && v === st.vista) v === 'flusso' ? F.scrollTo({ top: 0, behavior: 'smooth' }) : $(v).scrollTo({ top: 0, behavior: 'smooth' });
  st.vista = v;
  if (v !== 'flusso') { viste.colora($(v), st.tinta ?? 'tecnologia'); video.ferma(); RIEMPI[v](); }
  document.querySelectorAll('.view').forEach(e => e.classList.toggle('on', e.id === v));
  $('bar').classList.toggle('on', v === 'flusso'); $('dock').innerHTML = viste.barra(v); coloraBarre();
  if (v === 'flusso') { if (st.daRifare) { st.daRifare = false; flusso(); } else if (st.carta?.isConnected) { const c = st.carta; st.carta = null; attiva(c); } }
}
async function impostazioni(spingi = true) {
  if (spingi && !largo.matches) history.pushState({ v: st.vista, i: true }, '');
  st.impostazioni = true; domanda?.abort(); if (S.querySelector('iframe')) video.ferma();
  const impronta = await blocco.disponibile();
  delete S.dataset.id; S.setAttribute('aria-label', T('impostazioni')); viste.colora(S, st.tinta ?? 'tecnologia');
  S.innerHTML = viste.impostazioni(p.impostazioni, { nativa: nativo(), impronta }); S.scrollTop = 0; mostraPannello();
}

/* ---------- salva, condividi, nascondi ---------- */
let tempoAvviso;
function avviso(testo, azione) {
  const e = $('avviso'); e.textContent = testo;
  if (azione) { const b = document.createElement('button'); b.textContent = azione.nome; b.onclick = () => { e.classList.remove('on'); azione.fai(); }; e.append(b); }
  e.classList.add('on'); clearTimeout(tempoAvviso); tempoAvviso = setTimeout(() => e.classList.remove('on'), azione ? 5000 : 2200);
}
async function conservaFoto(s) { if (s.foto) try { await (await caches.open('sc-foto')).add(new Request(s.foto.url, { mode: 'no-cors', referrerPolicy: 'no-referrer' })); } catch { /* la foto resta solo online */ } }
function salva(id, festa = false) {
  const s = trova(id), era = p.salvati.findIndex(x => x.id === id);
  if (era >= 0) {
    const [tolta] = p.salvati.splice(era, 1);
    avviso(T('tolto'), { nome: T('annulla'), fai() { p.salvati.splice(era, 0, tolta); ricorda(); dopoSalva(id); } });
  } else if (s) {
    p.salvati.unshift(s); p.salvati.length = Math.min(p.salvati.length, MAX_SALVATI); p.affinita[s.sotto] = Math.min(30, (p.affinita[s.sotto] ?? 0) + 2); conservaFoto(s);
    if (festa && st.carta) { const e = document.createElement('div'); e.className = 'pop'; e.innerHTML = viste.ic('salvati'); st.carta.append(e); setTimeout(() => e.remove(), 720); } else avviso(T('salvato'));
  }
  ricorda(); dopoSalva(id);
}
function dopoSalva(id) {
  const on = salvate().has(id), segna = b => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
  F.querySelectorAll(`.k[data-id="${CSS.escape(id)}"] .sv`).forEach(segna);
  if (S.dataset.id === id) S.querySelectorAll('.sv').forEach(segna);
  if (st.vista === 'salvati') salvatiVista();
}
const mandaLink = async s => { if (await condividi(s.titolo, s.principale.articolo ?? s.principale.url).catch(() => '') === 'copiato') avviso(T('copiato')); };
function preferenzeCambiate() { ricorda(); st.daRifare = true; sincronizza(p); if (largo.matches && st.vista === 'flusso') { st.daRifare = false; flusso(); } }
function aggiungiParola(testo) {
  const x = testo.trim().replace(/\s+/g, ' ').slice(0, 40);
  if (x.length < 2 || p.parole.some(y => piatto(y) === piatto(x))) return false;
  if (p.parole.length >= MAX_PAROLE) { avviso(T('troppe', { n: MAX_PAROLE })); return false; }
  p.parole.push(x); preferenzeCambiate(); return true;
}
function cambiaSotto(elenco, acceso) {
  const tutti = ARGOMENTI.flatMap(a => a.sotto), ora = new Set(p.seguiti ?? tutti);
  for (const s of elenco) acceso ? ora.add(s) : ora.delete(s);
  p.seguiti = ora.size === tutti.length ? null : tutti.filter(s => ora.has(s)); p.invito = false; preferenzeCambiate();
}

/* ---------- blocco ---------- */
let uscita = 0;
function blocca() {
  if (!p.impostazioni.blocco || $('lk').classList.contains('on')) return;
  video.ferma(); const L = $('lk');
  L.setAttribute('aria-label', T('bloccata'));
  L.innerHTML = `<img src="icone/icona.svg" alt=""><b>${T('bloccata')}</b><button data-a="sblocca">${viste.ic('dito')}${T('sblocca')}</button><p role="alert"></p>`;
  L.classList.add('on'); L.querySelector('button').focus(); sblocca();
}
// Ogni tocco su "Sblocca" apre una verifica nuova: una richiesta annullata non deve lasciare nessuno chiuso fuori.
let tentativo = 0;
async function sblocca() {
  const questo = ++tentativo, m0 = $('lk').querySelector('p'); if (m0) m0.textContent = '';
  const ok = await blocco.verifica(p.impostazioni.credenziale, T('sblocca'));
  if (!ok && questo !== tentativo) return;
  if (!$('lk').classList.contains('on')) return;
  if (!ok) { const m = $('lk').querySelector('p'); if (m) m.textContent = T('bloccoFallito'); return; }
  $('lk').classList.remove('on'); $('lk').innerHTML = '';
  const s = st.carta && trova(st.carta.dataset.id); if (s) avviaVideo(st.carta, s);
}
async function cambiaBlocco(b) {
  const i = p.impostazioni;
  if (i.blocco) { if (!await blocco.verifica(i.credenziale, T('blocco'))) return avviso(T('bloccoFallito')); i.blocco = false; delete i.credenziale; }
  else try { i.credenziale = await blocco.attiva(T('blocco')); i.blocco = true; } catch { return avviso(T('bloccoFallito')); }
  b.setAttribute('aria-checked', i.blocco); scrivi(); sincronizza(p);
}

/* ---------- dati ---------- */
function stato() {
  const e = $('stato'); e.innerHTML = '';
  const metti = (tag, testo, azione) => { const x = document.createElement(tag); x.textContent = testo; if (azione) x.dataset.a = azione; e.append(x); };
  if (st.pronte) metti('button', st.pronte.n === 1 ? T('nuova') : T('nuove', { n: st.pronte.n }), 'mostra-nuove');
  else if (st.senzaRete) metti('span', T('senzaRete'));
  else if (st.aggiornato && Date.now() - Date.parse(st.aggiornato) > 36e5) metti('span', T('aggiornato', { q: fa(st.aggiornato, Date.now(), lingua) }));
}
function usa(d, rifai = true) { st.storie = d.storie; st.fonti = d.fonti ?? st.fonti; st.aggiornato = d.aggiornato; st.pronte = null; if (rifai) { flusso(); if (st.vista !== 'flusso') RIEMPI[st.vista](); } stato(); }
let scaricando = false;
async function controllaNuove() {
  if (scaricando || document.visibilityState !== 'visible' || !st.storie.length) return;
  scaricando = true;
  try {
    const i = await dati.indice(); st.senzaRete = false;
    if (i.aggiornato !== (st.pronte?.d.aggiornato ?? st.aggiornato)) {
      const d = await dati.scarica(), note = new Set(st.storie.map(s => s.id)), n = filtra(d.storie, p).filter(s => !note.has(s.id) && !p.viste[s.id]).length;
      if (n) st.pronte = { d, n }; else { st.aggiornato = d.aggiornato; }
    }
  } catch { st.senzaRete = !navigator.onLine; } finally { scaricando = false; stato(); }
}
function mostraNuove() { const d = st.pronte?.d; if (!d) return; p.ultimaVisita = Math.max(p.ultimaVisita, ...st.storie.map(s => Date.parse(s.aggiornata ?? s.data))); st.scelta = 'perTe'; usa(d); }

const velo = $('ld');
const apriVelo = () => { velo.style.opacity = 0; setTimeout(() => { velo.hidden = true; velo.style.display = 'none'; }, 420); };
function velatura(html) { velo.hidden = false; velo.style.display = ''; velo.style.opacity = 1; velo.innerHTML = html; }
async function avvia() {
  velatura(''); fetch('icone/icona.svg').then(r => r.text()).then(t => { if (!st.storie.length && !velo.firstChild) velo.innerHTML = t; }).catch(() => {});
  const ora = Date.now();
  if (ora - (p.ultimaAttivita ?? 0) > MEZZORA) p.ultimaVisita = p.ultimaAttivita ?? 0;
  p.ultimaAttivita = ora; ricorda();
  const copia = await dati.copia(), inizio = performance.now();
  if (copia?.storie?.length) { usa(copia); apriVelo(); }
  try {
    const d = await dati.scarica(), fermo = !copia || (performance.now() - inizio < 4000 && F.scrollTop < 10 && !st.aperta);
    if (!copia || fermo) { usa(d); apriVelo(); } else { const note = new Set(st.storie.map(s => s.id)), n = filtra(d.storie, p).filter(s => !note.has(s.id)).length; if (n) st.pronte = { d, n }; else st.aggiornato = d.aggiornato; stato(); }
  } catch (e) {
    if (e.daAggiornare) return velatura(`<p>${T('daAggiornare')}</p><button data-a="ricarica">${T('riprova')}</button>`);
    if (!copia) return velatura(`<p>${T('nonCarica')}</p><button data-a="riprova">${T('riprova')}</button>`);
    st.senzaRete = true; stato();
  }
}

/* ---------- gesti ---------- */
const AZIONI = {
  apri: (b, k) => apri(k.dataset.id), salva: (b, k) => salva(k.dataset.id), condividi: (b, k) => mandaLink(trova(k.dataset.id)),
  audio() { st.audio = !st.audio; video.comando(st.audio ? 'unMute' : 'mute'); document.querySelectorAll('[data-a=audio]').forEach(x => x.innerHTML = viste.ic(st.audio ? 'audio' : 'muto')); },
  avanti: () => F.scrollBy({ top: F.clientHeight, behavior: 'smooth' }), scegli: () => vai('segui'),
  'invito-no'() { p.invito = false; ricorda(); F.scrollBy({ top: F.clientHeight, behavior: 'smooth' }); },
  chiudi, impostazioni: () => impostazioni(), 'salva-scheda': () => salva(S.dataset.id), 'condividi-scheda': () => mandaLink(trova(S.dataset.id)),
  parti() { const s = trova(S.dataset.id); suonaInScheda(codiceVideo(s.video.youtube), s.titolo); },
  video(b) { const id = codiceVideo(b.dataset.y), c = S.querySelector('.cta'); if (!id) return; c.href = b.dataset.u; c.textContent = T('apriVideo'); c.hidden = true; S.scrollTo({ top: 0, behavior: 'smooth' }); suonaInScheda(id, b.textContent); },
  'nascondi-storia'() { const id = S.dataset.id; p.nascosti.contenuti = [id, ...p.nascosti.contenuti].slice(0, 500); ricorda(); avviso(T('nascosta')); togliCarta(id); chiudi(); },
  'nascondi-persona'(b) { p.nascosti.persone = [...new Set([b.dataset.h, ...p.nascosti.persone])].slice(0, 500); ricorda(); st.commenti = (st.commenti ?? []).filter(c => c.author.handle !== b.dataset.h); $('talk').innerHTML = viste.commenti(st.commenti); avviso(T('nascosta')); },
  segnala(b) {
    const u = b.dataset.u; finestra(indirizzoSegnalazione(u), colore());
    if (b.dataset.h) b.closest('.cm').remove(); else if (u) AZIONI['nascondi-storia']();
  },
  togli: b => salva(b.dataset.id), aggiungi() { if (aggiungiParola($('np').value)) segui(); $('np')?.focus(); }, 'togli-parola'(b) { p.parole = p.parole.filter(x => x !== b.dataset.p); preferenzeCambiate(); segui(); },
  'segui-ricerca'() { if (aggiungiParola(st.q)) griglia(); }, 'mostra-nuove': mostraNuove, riprova: avvia, ricarica: () => location.reload(), sblocca, blocco: cambiaBlocco,
  ripristina() { $('conf').innerHTML = `<p class="nota" style="margin-top:16px">${T('ripristinaTesto')}</p><div class="fine" style="margin:0;border:0;padding:0"><button data-a="ripristina-si">${T('si')}</button><button data-a="ripristina-no">${T('no')}</button></div>`; $('conf').scrollIntoView({ behavior: 'smooth' }); },
  'ripristina-no': () => { $('conf').innerHTML = ''; },
  async 'ripristina-si'() { clearTimeout(scrittura); azzerato = true; azzera(); await Promise.all(['sc-dati', 'sc-foto'].map(n => caches.delete(n).catch(() => {}))); location.reload(); }
};
function togliCarta(id) { st.lista = st.lista.filter((x, i) => i < st.rese || x.s?.id !== id); const e = F.querySelector(`.k[data-id="${CSS.escape(id)}"]`); if (e) { const c = e.nextElementSibling; e.remove(); st.rese--; st.lista = st.lista.filter(x => x.s?.id !== id); if (c) { st.carta = null; attiva(c); } } }
const colore = () => argomento(trova(S.dataset.id)?.argomento ?? st.tinta).colore;

async function scegliOpzione(b) {
  const g = b.closest('.sg'), n = [...g.children].indexOf(b), nome = g.dataset.g, i = p.impostazioni;
  if (nome === 'notifiche') { if (n && !await permesso()) { $('nt').textContent = T('ntNo'); return; } $('nt').textContent = T('nt' + n); }
  i[nome] = n; ricorda(); aspetto(); if (nome === 'notifiche') sincronizza(p);
  if (nome === 'video') { const s = st.carta && trova(st.carta.dataset.id); n ? video.ferma() : s && avviaVideo(st.carta, s); }
  [...g.children].forEach((x, j) => { x.classList.toggle('on', j === n); x.setAttribute('aria-pressed', j === n); });
}

let tocco = 0, attesa;
A.addEventListener('click', e => {
  const b = e.target.closest('button'), k = e.target.closest('.k'), a = e.target.closest('a[href]');
  if (e.target.id === 'sc') return chiudi();
  if (a) { if (nativo() && !('dentro' in a.dataset)) { e.preventDefault(); video.comando('pauseVideo'); finestra(a.href, colore()); } return; }
  if (b) {
    const d = b.dataset;
    if (d.v) { if (S.classList.contains('on') && largo.matches) nascondi(); return vai(d.v); }
    if (d.c) { st.scelta = d.c; return flusso(); }
    if (d.o) return apri(d.o);
    if (d.tipo) { st.tipo = d.tipo; return esplora(); }
    if (d.f) { const x = argomento(d.f), on = !b.classList.contains('on'); cambiaSotto(x.sotto, on); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); return $('segui').querySelectorAll('.ch[data-s]').forEach(c => { if (x.sotto.includes(c.dataset.s)) { c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); } }); }
    if (d.s) { const on = !b.classList.contains('on'); cambiaSotto([d.s], on); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); const x = ARGOMENTI.find(y => y.sotto.includes(d.s)), f = $('segui').querySelector(`[data-f="${x.id}"]`), acceso = !p.seguiti || x.sotto.some(y => p.seguiti.includes(y)); f.classList.toggle('on', acceso); f.setAttribute('aria-pressed', acceso); return; }
    if (d.fonte) { const on = !b.classList.contains('on'); p.fontiTolte = on ? p.fontiTolte.filter(x => x !== d.fonte) : [...p.fontiTolte, d.fonte]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.textContent = T(on ? 'seguitaBtn' : 'seguiBtn'); return preferenzeCambiate(); }
    if (b.closest('.sg')) return scegliOpzione(b);
    return AZIONI[d.a]?.(b, k);
  }
  // Un tocco apre, due salvano.
  if (k?.dataset.id) {
    const ora = Date.now(), id = k.dataset.id;
    if (ora - tocco < 300) { clearTimeout(attesa); tocco = 0; if (!salvate().has(id)) salva(id, true); } else { tocco = ora; attesa = setTimeout(() => apri(id), 300); }
  }
});
A.addEventListener('input', e => { if (e.target.id === 'q') { st.q = e.target.value; clearTimeout(attesa); attesa = setTimeout(griglia, 160); } });
addEventListener('keydown', e => {
  const scrive = /^(?:INPUT|TEXTAREA)$/.test(e.target.tagName);
  if (e.key === 'Enter' && e.target.id === 'np') return AZIONI.aggiungi();
  if (e.key === 'Escape' && !$('lk').classList.contains('on')) return chiudi();
  if (scrive || st.vista !== 'flusso' || $('lk').classList.contains('on') || (S.classList.contains('on') && !largo.matches) || e.ctrlKey || e.metaKey || e.altKey) return;
  const id = st.carta?.dataset.id;
  if (/^(?:ArrowDown|ArrowUp|PageDown|PageUp)$/.test(e.key) && !S.contains(e.target)) { e.preventDefault(); F.scrollBy({ top: (/Down$/.test(e.key) ? 1 : -1) * F.clientHeight, behavior: 'smooth' }); }
  else if (e.key.toLowerCase() === 's' && id) salva(id, true);
  else if (e.key === 'Enter' && id && !e.target.closest?.('button,a')) apri(id);
});
// Foto che non si carica: la scheda resta leggibile, di sole parole.
document.addEventListener('error', e => {
  const i = e.target; if (i.tagName !== 'IMG') return;
  const k = i.closest('.k'); if (k && i.closest('.ph')) { i.closest('.ph').remove(); k.classList.add('testo', 'parole'); return; }
  if (i.closest('.t,.f,.l,.cm')) i.style.visibility = 'hidden';
}, true);
A.addEventListener('pointermove', e => { const t = e.target.closest?.('.t,.f'); if (!t) return; const q = t.getBoundingClientRect(); t.style.setProperty('--mx', e.clientX - q.left + 'px'); t.style.setProperty('--my', e.clientY - q.top + 'px'); }, { passive: true });
// Sul telefono si anima il riquadro che passa al centro.
const dito = matchMedia('(hover:none)');
const centro = new IntersectionObserver(v => v.forEach(e => e.target.classList.toggle('hit', e.isIntersecting && dito.matches)), { rootMargin: '-46% 0px -46% 0px' });
const entra = new IntersectionObserver(v => v.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); entra.unobserve(e.target); } }));
function osserva(dove) { centro.disconnect(); dove.querySelectorAll('.t,.f').forEach(t => { centro.observe(t); if (t.matches('.t')) entra.observe(t); }); }

addEventListener('popstate', e => {
  const s = e.state ?? { v: 'flusso' };
  if (s.s) { if (s.v !== st.vista) vai(s.v, false); return apri(s.s, false); }
  if (s.i) return impostazioni(false);
  if (S.classList.contains('on')) nascondi();
  if (s.v !== st.vista) vai(s.v, false);
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { uscita = Date.now(); p.ultimaAttivita = uscita; clearTimeout(scrittura); scrivi(); video.comando('pauseVideo'); return; }
  if (uscita && Date.now() - uscita > 60000) blocca();
  controllaNuove(); stato();
});
largo.addEventListener('change', () => { S.classList.remove('on'); $('sc').classList.remove('on'); const s = st.carta && trova(st.carta.dataset.id); if (s && largo.matches) riempi(s, false); });
chiaro.addEventListener('change', aspetto);
addEventListener('online', controllaNuove); addEventListener('offline', () => { st.senzaRete = true; stato(); });
setInterval(controllaNuove, CINQUE_MINUTI);

history.replaceState({ v: 'flusso' }, '');
aspetto(); tinta('notizie'); vai('flusso', false); blocca(); alTocco(id => trova(id) ? apri(id) : (st.daAprire = id));
avvia().then(() => { if (st.daAprire) apri(st.daAprire); sincronizza(p); });
if ('serviceWorker' in navigator && location.protocol === 'https:' && !nativo()) navigator.serviceWorker.register('sw.js').catch(() => {});
