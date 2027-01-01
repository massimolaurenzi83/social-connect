// Prova i gesti principali e cerca testi tagliati, con l app aperta. Si carica con un elemento script; il risultato è in window.__esito.
window.__esito = (async () => {
  const male = [], ok = (c, t) => { if (!c) male.push(t); }, $ = i => document.getElementById(i), w = ms => new Promise(r => setTimeout(r, ms));
  const F = $('flusso'), S = $('sh'), largo = innerWidth >= 900, prefs = () => JSON.parse(localStorage.getItem('sc.v2'));
  const premi = s => { const e = typeof s === 'string' ? document.querySelector(s) : s; if (!e) { male.push('manca ' + s); return; } e.click(); };
  premi('[data-v=flusso]'); F.style.scrollBehavior = 'auto'; F.scrollTop = 0; await w(700);
  // misure delle schede
  for (const k of F.children) {
    const co = k.querySelector('.co').getBoundingClientRect(), h = k.getBoundingClientRect(), t = k.querySelector('h2'), vd = k.querySelector('.vd')?.getBoundingClientRect(), g = k.querySelector('.ac').getBoundingClientRect();
    ok(co.top >= h.top - 47, 'testo fuori in alto: ' + t.textContent.slice(0, 50)); ok(g.bottom <= h.bottom + 47, 'pulsanti fuori: ' + t.textContent.slice(0, 50));
    if (vd) { ok(vd.width >= 200 && vd.height >= 200, `video ${Math.round(vd.width)}x${Math.round(vd.height)}`); const primo = (k.querySelector('.fo') ?? t).getBoundingClientRect(), moto = k.classList.contains('on') ? 0 : 46; ok(primo.top - moto >= vd.bottom - 1, `testo sul video di ${Math.round(vd.bottom - primo.top + moto)}: ` + t.textContent.slice(0, 40)); ok(vd.top - h.top >= 56, 'video sotto gli argomenti'); }
  }
  ok(document.documentElement.scrollWidth <= innerWidth, 'pagina più larga dello schermo');
  // salva dal flusso, poi togli e annulla
  const storia = [...F.children].find(k => k.dataset.id), id = storia.dataset.id; premi(storia.querySelector('[data-a=salva]')); await w(400);
  ok(prefs().salvati[0]?.id === id, 'salvataggio'); ok(storia.querySelector('.sv').classList.contains('on'), 'segno salvata');
  premi('[data-v=salvati]'); await w(200); ok($('salvati').querySelectorAll('.cella').length === 1, 'elenco salvati'); premi('[data-a=togli]'); await w(100); ok(!$('salvati').querySelector('.cella'), 'togli'); premi('#avviso button'); await w(400); ok($('salvati').querySelector('.cella') && prefs().salvati.length === 1, 'annulla'); premi('[data-a=togli]'); await w(400);
  history.back(); await w(300); ok(F.classList.contains('on'), 'Indietro dal menu torna al flusso');
  // scheda e tasto Indietro
  premi(storia.querySelector('[data-a=apri]')); await w(500); ok(S.classList.contains('on') && S.querySelector('h2').textContent === storia.querySelector('h2').textContent, 'apertura scheda');
  ok([...S.querySelectorAll('a[href]')].every(a => a.href.startsWith('https://')), 'link non sicuri');
  if (!largo) { const altra = S.querySelector('[data-o]'); if (altra) { premi(altra); await w(300); ok(S.dataset.id === altra.dataset.o, 'scheda vicina'); history.back(); await w(300); ok(S.dataset.id === id, 'Indietro alla scheda prima'); } history.back(); await w(500); ok(!S.classList.contains('on') && F.classList.contains('on'), 'Indietro chiude la scheda'); } else { premi('[data-a=chiudi]'); await w(200); ok(!S.classList.contains('on'), 'chiusura su computer'); }
  // ricerca, parola seguita
  premi('[data-v=esplora]'); await w(200); const q = $('q'); q.value = 'roma'; q.dispatchEvent(new Event('input', { bubbles: true })); await w(400); ok($('mz').querySelectorAll('.t').length > 2, 'ricerca'); premi('[data-a=segui-ricerca]'); await w(400); ok(prefs().parole.includes('roma'), 'segui parola');
  for (const t of ['video', 'telegram', 'bluesky', 'mastodon', 'testate']) { premi(`[data-tipo=${t}]`); await w(120); q && ($('q').value = ''); $('q').dispatchEvent(new Event('input', { bubbles: true })); await w(250); ok($('mz').querySelectorAll('.t').length > 0, 'filtro vuoto: ' + t); }
  q.value = ''; premi('[data-tipo=tutto]');
  premi('[data-v=flusso]'); await w(600); const par = [...$('rail').children].find(b => b.dataset.c === 'p:roma'); ok(par, 'parola tra gli argomenti'); par && premi(par); await w(400); ok(F.children.length > 2, 'flusso della parola');
  premi('[data-v=segui]'); await w(200); premi('[data-a=togli-parola]'); await w(300); ok(!prefs().parole.length, 'togli parola');
  // argomenti
  premi('[data-f=calcio]'); await w(400); ok(!prefs().seguiti.includes('calcio'), 'togli argomento'); premi('[data-v=flusso]'); await w(500); ok(![...$('rail').children].some(b => b.dataset.c === 'calcio'), 'argomento tolto dalla barra'); premi('[data-v=segui]'); await w(150); premi('[data-f=calcio]'); await w(400); ok(prefs().seguiti === null, 'tutti gli argomenti');
  // impostazioni
  premi('[data-a=impostazioni]'); await w(500); premi('[data-g=aspetto] button:nth-child(3)'); ok(document.documentElement.dataset.theme === 'light', 'aspetto chiaro'); premi('[data-g=testo] button:nth-child(3)'); await w(350); ok(prefs().impostazioni.testo === 2, 'testo grande'); premi('[data-g=aspetto] button:nth-child(1)'); premi('[data-g=testo] button:nth-child(2)'); await w(350);
  premi('[data-a=chiudi]'); await w(400); ok(!S.classList.contains('on'), 'chiudi impostazioni'); premi('[data-v=flusso]'); await w(300);
  return JSON.stringify({ misura: innerWidth + 'x' + innerHeight, schede: F.children.length, male });
})();
