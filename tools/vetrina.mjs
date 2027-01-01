// Prepara le immagini per Google Play dal sito, senza foto delle testate. Uso: node tools/vetrina.mjs <indirizzo> <cartella>
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [indirizzo, fuori] = process.argv.slice(2), profilo = mkdtempSync(join(tmpdir(), 'sc-vetrina-')), attendi = ms => new Promise(r => setTimeout(r, ms));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=9338', `--user-data-dir=${profilo}`, '--lang=it-IT', '--no-first-run', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
try {
  let pagina; for (let i = 0; i < 40 && !pagina; i++) { await attendi(250); pagina = await fetch('http://127.0.0.1:9338/json').then(r => r.json()).then(l => l.find(p => p.type === 'page')).catch(() => null); }
  const ws = new WebSocket(pagina.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let n = 0; const q = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); q.get(m.id)?.(m.result); q.delete(m.id); };
  const invia = (method, params = {}) => new Promise(r => { q.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); }), valuta = async x => (await invia('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result?.value;
  const foto = async nome => { writeFileSync(join(fuori, nome + '.png'), Buffer.from((await invia('Page.captureScreenshot')).data, 'base64')); };
  for (const d of ['Page', 'Runtime', 'Network']) await invia(d + '.enable');
  await invia('Emulation.setLocaleOverride', { locale: 'it-IT' }); await invia('Emulation.setDeviceMetricsOverride', { width: 400, height: 800, deviceScaleFactor: 2.7, mobile: true });
  await invia('Network.setBlockedURLs', { urls: ['*.jpg*', '*.jpeg*', '*.webp*', '*.avif*', '*ytimg*', '*telesco*', '*cdn.bsky*', '*image*', '*youtube*'] });
  await invia('Page.navigate', { url: indirizzo }); for (let i = 0; i < 60 && !(await valuta('document.querySelectorAll(".k h2").length > 8')); i++) await attendi(250); await attendi(2500);
  const scheda = async arg => { await valuta(`(()=>{const F=document.getElementById('flusso');[...document.querySelectorAll('#rail button')].find(b=>b.dataset.c==='${arg}').click();})()`); await attendi(700); await valuta(`(()=>{const F=document.getElementById('flusso'),i=[...F.children].findIndex(k=>k.classList.contains('parole')&&!/mort|ucci|lutto|strage|molest|feri|guerra|attacco/i.test(k.textContent)&&k.querySelector('h2').textContent.length<95);F.scrollTo({top:Math.max(0,i)*F.clientHeight,behavior:'instant'})})()`); await attendi(1800); };
  await scheda('scienza'); await foto('1-scienza'); await scheda('cucina'); await foto('2-cucina'); await scheda('sport'); await foto('3-sport');
  await valuta('document.head.append(Object.assign(document.createElement("style"),{textContent:".f img{display:none}"}))'); await valuta('document.querySelector("[data-v=segui]").click()'); await attendi(1500); await foto('4-segui');
  await valuta('document.querySelector("[data-a=impostazioni]").click()'); await attendi(1500); await foto('5-impostazioni');
  const icona = Buffer.from(readFileSync(new URL('../app/icone/icona.svg', import.meta.url))).toString('base64'), font = readFileSync(new URL('../app/font/archivo.woff2', import.meta.url)).toString('base64');
  await invia('Network.setBlockedURLs', { urls: [] }); await invia('Emulation.setDeviceMetricsOverride', { width: 1024, height: 500, deviceScaleFactor: 1, mobile: false });
  const html = `<style>@font-face{font-family:A;src:url(data:font/woff2;base64,${font});font-weight:100 900;font-stretch:62% 125%}body{margin:0;width:1024px;height:500px;display:flex;align-items:center;gap:56px;padding:0 80px;box-sizing:border-box;font-family:A;color:#fff;background:radial-gradient(60% 90% at 100% 0,#ff4a36cc,transparent),radial-gradient(60% 90% at 75% 100%,#c22fb8cc,transparent),radial-gradient(70% 100% at 0 0,#3a4bff,transparent),#0a0d26}img{width:270px;filter:drop-shadow(0 24px 44px #0008)}h1{margin:0;font-size:92px;line-height:.92;font-stretch:78%;font-weight:900;letter-spacing:-.02em}p{margin:18px 0 0;font-size:31px;font-weight:600;line-height:1.25}</style><img src="data:image/svg+xml;base64,${icona}"><div><h1>Social Connect</h1><p>Una notizia per schermata,<br>tutte le fonti in una storia</p></div>`;
  const { frameTree } = await invia('Page.getFrameTree'); await invia('Page.navigate', { url: 'about:blank' }); await attendi(400); await invia('Page.setDocumentContent', { frameId: frameTree.frame.id, html }); await attendi(900); await foto('0-copertina-1024x500'); ws.close();
} finally { chrome.kill(); await attendi(700); try { rmSync(profilo, { recursive: true, force: true }); } catch { /* lo toglie Windows */ } }
