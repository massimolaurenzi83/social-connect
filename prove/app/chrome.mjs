// Prova il sito pubblicato in un Chrome separato: uso senza rete, tempo della prima notizia in 4G, freccia giù, video.
// Uso: node prove/app/chrome.mjs <indirizzo> <cartella schermate>
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [indirizzo, fuori = '.'] = process.argv.slice(2), profilo = mkdtempSync(join(tmpdir(), 'sc-chrome-')), PORTA = 9337;
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${profilo}`, '--window-size=390,844', '--no-first-run', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
const attendi = ms => new Promise(r => setTimeout(r, ms));
try {
  let pagina; for (let i = 0; i < 40 && !pagina; i++) { await attendi(250); pagina = await fetch(`http://127.0.0.1:${PORTA}/json`).then(r => r.json()).then(l => l.find(p => p.type === 'page')).catch(() => null); }
  const ws = new WebSocket(pagina.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let n = 0; const attesa = new Map(), errori = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); attesa.get(m.id)?.(m); attesa.delete(m.id); if (m.method === 'Runtime.exceptionThrown') errori.push(m.params.exceptionDetails.exception?.description?.slice(0, 200)); };
  const invia = (method, params = {}) => new Promise(r => { attesa.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  const valuta = async expression => (await invia('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;
  const foto = async nome => writeFileSync(join(fuori, nome + '.png'), Buffer.from((await invia('Page.captureScreenshot')).result.data, 'base64'));
  const rete = (offline, latenza = 0, mega = -1) => invia('Network.emulateNetworkConditions', { offline, latency: latenza, downloadThroughput: mega < 0 ? -1 : mega * 125000, uploadThroughput: mega < 0 ? -1 : mega * 60000 });
  for (const d of ['Page', 'Runtime', 'Network']) await invia(d + '.enable');
  await invia('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await rete(false, 70, 9);
  const prima = performance.now(); await invia('Page.navigate', { url: indirizzo });
  const schede = () => valuta('document.querySelectorAll(".k h2").length');
  while (!(await schede()) && performance.now() - prima < 15000) await attendi(50);
  const primaVolta = Math.round(performance.now() - prima);
  await rete(false); await attendi(3000); await foto('1-flusso');
  const guscio = await valuta('navigator.serviceWorker.ready.then(r => r.active?.state)');
  await valuta('document.body.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowDown",bubbles:true}))'); await attendi(1500);
  const freccia = await valuta('document.getElementById("flusso").scrollTop / document.getElementById("flusso").clientHeight');
  await valuta('(()=>{const F=document.getElementById("flusso"),i=[...F.children].findIndex(k=>k.classList.contains("vid"));F.scrollTo({top:i*F.clientHeight,behavior:"instant"})})()'); await attendi(5000);
  const video = await valuta('!!document.querySelector(".k.on .vd.ok iframe")'); await foto('2-video');
  const seconda = performance.now(); await rete(false, 70, 9); await invia('Page.reload'); await attendi(150); while (!(await schede()) && performance.now() - seconda < 15000) await attendi(30);
  const giaAperta = Math.round(performance.now() - seconda);
  await rete(true); await invia('Page.reload'); await attendi(4000);
  const senzaRete = { schede: await schede(), avviso: await valuta('document.getElementById("stato").innerText') }; await foto('3-senza-rete');
  console.log(JSON.stringify({ primaVolta, giaAperta, guscio, freccia, video, senzaRete, errori }, null, 1)); ws.close();
} finally { chrome.kill(); await attendi(800); try { rmSync(profilo, { recursive: true, force: true }); } catch { /* lo toglie Windows */ } }
