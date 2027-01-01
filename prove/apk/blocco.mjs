// Prova il blocco dell'app sul telefono virtuale, con un PIN di prova messo e tolto qui.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const APP = 'io.github.massimolaurenzi83.socialconnect', PIN = '2580', male = [], fuori = process.argv[2];
if (!process.env.ANDROID_SERIAL?.startsWith('emulator')) throw new Error('solo sul telefono virtuale');
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(), sh = c => adb('shell', c), attendi = ms => new Promise(r => setTimeout(r, ms));
const foto = n => writeFileSync(`${fuori}/${n}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 5e7 }));
const davanti = () => sh('dumpsys window').match(/mCurrentFocus=.*?\{([^}]*)\}/)?.[1] ?? '';
async function pagina() {
  adb('forward', 'tcp:9346', 'localabstract:webview_devtools_remote_' + sh('pidof ' + APP));
  const p = (await (await fetch('http://127.0.0.1:9346/json')).json()).find(x => x.url.startsWith('https://localhost')), ws = new WebSocket(p.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let n = 0; const q = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); q.get(m.id)?.(m); q.delete(m.id); };
  const valuta = expression => new Promise(r => { q.set(++n, m => r(m.result?.result?.value)); ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true, userGesture: true } })); });
  return { valuta, chiudi: () => ws.close(), finche: async (che, cosa, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await valuta(che) === true) return true; await attendi(250); } male.push(cosa); return false; } };
}
const scriviPin = async () => { await attendi(2500); const f = davanti(); sh('input text ' + PIN); await attendi(600); sh('input keyevent KEYCODE_ENTER'); await attendi(2500); return f; };
const blocco = 'JSON.parse(localStorage.getItem("sc.v2")).impostazioni.blocco === true', chiusa = 'document.getElementById("lk").classList.contains("on")';
try {
  sh('locksettings set-pin ' + PIN); sh(`am force-stop ${APP}`); sh(`am start -n ${APP}/.MainActivity`); await attendi(4000);
  let p = await pagina(); await p.finche('document.querySelectorAll(".k h2").length > 5', 'flusso vuoto', 20000);
  await p.valuta('document.querySelector("[data-v=segui]").click()'); await p.finche('!!document.querySelector("#segui [data-a=impostazioni]")', 'segui'); await p.valuta('document.querySelector("[data-a=impostazioni]").click()'); await p.finche('!!document.querySelector("[data-a=blocco]:not(:disabled)")', 'interruttore spento con PIN presente');
  await p.valuta('document.querySelector("[data-a=blocco]").click(); 1'); await attendi(2000); foto('8-verifica'); const richiesta = await scriviPin(); await p.finche(blocco, 'blocco non attivato'); p.chiudi();
  sh(`am force-stop ${APP}`); sh(`am start -n ${APP}/.MainActivity`); await attendi(4500); p = await pagina(); await p.finche(chiusa, 'app non bloccata alla riapertura');
  await attendi(1500); sh('input keyevent KEYCODE_BACK'); await attendi(1200); if (/Biometric/.test(davanti())) sh('input keyevent KEYCODE_BACK'); await p.finche('document.querySelector("#lk p").textContent.length > 5', 'nessun messaggio dopo l\'annullamento', 6000); foto('9-bloccata'); if (!await p.valuta(chiusa)) male.push('annullando la verifica l\'app si apre');
  await p.valuta('document.querySelector("[data-a=sblocca]").click(); 1'); const seconda = await scriviPin(); if (!/Biometric/.test(seconda)) male.push('la seconda richiesta non compare: ' + seconda); await p.finche('!' + chiusa, 'non si sblocca con il PIN'); p.chiudi();
  console.log(JSON.stringify({ richiesta, male }));
} finally { try { sh('locksettings clear --old ' + PIN); } catch { /* già tolto */ } }
