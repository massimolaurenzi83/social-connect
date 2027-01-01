// Prova l'APK su un telefono collegato all'HP, vero o virtuale: avvio, Indietro, finestra interna, avvisi, permessi.
// Uso: node prove/apk/telefono.mjs <file.apk> <cartella schermate>   (ANDROID_SERIAL sceglie il telefono)
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const [apk, fuori] = process.argv.slice(2), APP = 'io.github.massimolaurenzi83.socialconnect', PORTA = 9344, esiti = {}, male = [];
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 5e7 }).trim();
const sh = c => adb('shell', c), attendi = ms => new Promise(r => setTimeout(r, ms)), ok = (c, t) => { if (!c) male.push(t); };
mkdirSync(fuori, { recursive: true });
const foto = n => writeFileSync(`${fuori}/${n}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 5e7 }));
const davanti = () => sh('dumpsys window').match(/mCurrentFocus=.*?\{[^}]* ([^}\s]+)\}/)?.[1] ?? '';
async function pagina() {
  adb('forward', `tcp:${PORTA}`, `localabstract:webview_devtools_remote_${sh('pidof ' + APP)}`);
  const p = (await (await fetch(`http://127.0.0.1:${PORTA}/json`)).json()).find(x => x.type === 'page' && x.url.startsWith('https://localhost'));
  const ws = new WebSocket(p.webSocketDebuggerUrl); await new Promise((si, no) => { ws.onopen = si; ws.onerror = no; });
  let n = 0; const attesa = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); attesa.get(m.id)?.(m); attesa.delete(m.id); };
  return { chiudi: () => ws.close(), valuta: expression => new Promise(r => { attesa.set(++n, m => r(m.result?.result?.value ?? m.result?.exceptionDetails?.exception?.description)); ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true, userGesture: true } })); }) };
}
// Aspetta che una condizione della pagina sia vera: i telefoni virtuali sono lenti.
const finche = async (p, che, cosa, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.valuta(che) === true) return true; await attendi(250); } male.push(cosa); return false; };
const vista = v => `document.querySelector('.view.on').id === '${v}'`, schedaAperta = `document.getElementById('sh').classList.contains('on')`;
const avvia = (...extra) => sh(`am start -W -n ${APP}/.MainActivity ${extra.join(' ')}`);

try { adb('uninstall', APP); } catch { /* non c'era */ }
adb('install', '-r', apk);
const permessi = [...sh(`dumpsys package ${APP}`).split('install permissions:')[0].matchAll(/^\s+((?:android|com)\.[\w.]+)(?::|$)/gm)].map(x => x[1]).filter(x => /permission/i.test(x));
esiti.permessi = [...new Set(permessi)]; ok(!esiti.permessi.some(x => /LOCATION|EXACT_ALARM|STORAGE|CAMERA|CONTACTS|MICROPHONE/.test(x)), 'permessi di troppo');
esiti.avvio = Number(avvia().match(/TotalTime: (\d+)/)?.[1]);
await attendi(4000); let p = await pagina(); await finche(p, 'document.querySelectorAll(".k h2").length > 5', 'flusso vuoto', 20000); await attendi(2500);
esiti.schede = await p.valuta('document.querySelectorAll(".k h2").length'); foto('1-flusso');
esiti.sicurezza = await p.valuta('getComputedStyle(document.getElementById("app")).getPropertyValue("--su") + " | " + document.getElementById("rail").getBoundingClientRect().top');
// Indietro: chiude la scheda, torna al flusso, poi esce
await p.valuta('document.querySelector(".k [data-a=apri]").click()'); await finche(p, schedaAperta, 'la scheda non si apre'); await attendi(900); foto('2-scheda');
sh('input keyevent KEYCODE_BACK'); await finche(p, '!' + schedaAperta, 'Indietro non chiude la scheda');
await p.valuta('document.querySelector("[data-v=segui]").click()'); await finche(p, vista('segui'), 'Segui non si apre'); await attendi(1200); foto('3-segui'); sh('input keyevent KEYCODE_BACK'); await finche(p, vista('flusso'), 'Indietro non torna al flusso'); ok(davanti().includes(APP), 'Indietro esce troppo presto');
// Articolo nella finestra interna, e ritorno alla stessa scheda
await p.valuta('(()=>{const k=[...document.querySelectorAll(".k[data-id]")].find(k=>!k.classList.contains("vid"));k.querySelector("[data-a=apri]").click()})()'); await finche(p, schedaAperta, 'la seconda scheda non si apre'); const titolo = await p.valuta('document.querySelector("#sh h2").textContent');
await p.valuta('document.querySelector("#sh .cta").click()'); await attendi(6000); esiti.articolo = davanti(); foto('4-articolo'); sh('input keyevent KEYCODE_BACK'); await attendi(1500);
ok(davanti().includes(APP) && await p.valuta('document.querySelector("#sh h2").textContent') === titolo, 'non torna alla scheda dopo l\'articolo'); sh('input keyevent KEYCODE_BACK'); await attendi(600);
// Impronta disponibile o no, senza errori
esiti.impronta = await p.valuta('Capacitor.nativePromise("BiometricAuthNative","checkBiometry",{}).then(r=>JSON.stringify({disponibile:r.isAvailable,pin:r.deviceIsSecure}),e=>"errore "+e.message)'); ok(!/errore/.test(esiti.impronta), 'impronta: ' + esiti.impronta);
// Avvisi: permesso, prima attivazione senza raffica, poi un avviso vero; il tocco apre la storia
sh(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`); esiti.permesso = await p.valuta('Capacitor.nativePromise("Avvisi","permesso",{}).then(r=>r.concesso)'); ok(esiti.permesso === true, 'permesso avvisi');
await finche(p, '!' + schedaAperta, 'scheda ancora aperta'); await p.valuta('document.querySelector("[data-v=segui]").click()'); await finche(p, vista('segui') + ' && !!document.querySelector("#segui [data-a=impostazioni]")', 'Segui non si riapre'); await p.valuta('document.querySelector("[data-a=impostazioni]").click()'); await finche(p, '!!document.querySelector("[data-g=notifiche]")', 'impostazioni non aperte'); await attendi(900); foto('5-impostazioni'); await p.valuta('document.querySelector("[data-g=notifiche] button:nth-child(3)").click()'); await finche(p, 'document.querySelector("[data-g=notifiche] button:nth-child(3)").classList.contains("on")', 'scelta avvisi non accettata'); await attendi(1500);
// Il primo controllo parte subito da solo. Per il secondo si sposta avanti l'orologio (solo sul telefono virtuale).
const memoria = `/data/data/${APP}/shared_prefs/avvisi.xml`, leggiMemoria = () => { try { return sh(`run-as ${APP} cat ${memoria}`); } catch { return ''; } };
const avvisi = () => sh('dumpsys notification --noredact').split('NotificationRecord(').slice(1).filter(x => x.slice(0, 200).includes('pkg=' + APP)).length;
const virtuale = process.env.ANDROID_SERIAL?.startsWith('emulator');
async function forza() {
  sh(`cmd alarm set-time ${Date.now() + 16 * 6e4}`);
  const [, spazio, n] = sh(`dumpsys jobscheduler ${APP}`).match(/JOB (?:([\w.]+):)?#?u0a\d+\/(\d+)/) ?? [];
  ok(n, 'controllo periodico non programmato'); if (!n) return 'assente';
  adb('logcat', '-c'); sh(`cmd jobscheduler run -f ${spazio ? '-n ' + spazio : ''} ${APP} ${n}`); await attendi(7000);
  return adb('logcat', '-d', '-s', 'Avvisi').split('\n').at(-1);
}
sh('input keyevent KEYCODE_HOME'); for (let i = 0; i < 20 && !/pronto&quot;:true/.test(leggiMemoria()); i++) await attendi(500);
ok(/pronto&quot;:true/.test(leggiMemoria()), 'primo controllo non fatto'); ok(avvisi() === 0, 'raffica alla prima attivazione');
p.chiudi();
if (virtuale) {
sh('cmd alarm set-timezone America/New_York');
sh(`am force-stop ${APP}`); sh(`run-as ${APP} sed -i 's/&quot;avvisate&quot;:\\[[^]]*\\]/\\&quot;avvisate\\&quot;:[]/' ${memoria}`);
ok(/avvisate&quot;:\[\]/.test(leggiMemoria()), 'memoria di prova non azzerata');
avvia(); await attendi(3000); sh('input keyevent KEYCODE_HOME'); await attendi(500);
esiti.secondoControllo = await forza(); esiti.ora = sh('date +%H:%M'); esiti.avvisi = avvisi(); ok(esiti.avvisi >= 1, 'nessun avviso al secondo controllo'); sh('cmd statusbar expand-notifications'); await attendi(1500); foto('6-avviso'); sh('cmd statusbar collapse'); await attendi(500);
const storia = leggiMemoria().match(/avvisate&quot;:\[&quot;(s_[0-9a-f]+)/)?.[1];
if (storia) { sh(`am force-stop ${APP}`); avvia('--es', 'storia', storia); await attendi(4000); p = await pagina(); await finche(p, schedaAperta, 'nessuna scheda aperta dal tocco', 20000); esiti.apertaDaAvviso = await p.valuta('document.getElementById("sh").classList.contains("on") && document.getElementById("sh").dataset.id'); ok(esiti.apertaDaAvviso === storia, 'il tocco non apre la storia'); foto('7-da-avviso'); p.chiudi(); }
sh(`cmd alarm set-time ${Date.now()}`);
}
esiti.errori = adb('logcat', '-d', '-b', 'crash').split('\n').filter(x => x.includes(APP)).slice(0, 5); ok(!esiti.errori.length, 'chiusure improvvise');
console.log(JSON.stringify({ ...esiti, male }, null, 1));
