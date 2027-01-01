// Costruisce l'app Android da zero: app web + Capacitor + il nostro modulo per gli avvisi. Si lancia sull'HP.
// Uso: node costruisci.mjs [prova | rilascio]
import { execFileSync } from 'node:child_process';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const modo = process.argv[2] ?? 'prova', qui = new URL('.', import.meta.url), P = f => new URL(f, qui);
const { version } = JSON.parse(await readFile(P('package.json'))), [a, b, c] = version.split('.').map(Number), codice = a * 10000 + b * 100 + c;
const esegui = (cmd, args, cwd = '.') => execFileSync(cmd, args, { cwd: P(cwd), stdio: 'inherit', env: { ...process.env, CI: '1' } });
async function cambia(file, coppie) {
  let t = await readFile(P(file), 'utf8');
  for (const [da, in_] of coppie) { if (t.split(da).length !== 2) throw new Error(`${file}: il modello è cambiato, non trovo "${da.slice(0, 60)}"`); t = t.replace(da, () => in_); }
  await writeFile(P(file), t);
}

// 1. L'app web, senza il file dell'uso fuori rete: nell'APK i file ci sono già.
await rm(P('www/'), { recursive: true, force: true });
await cp(P('../app/'), P('www/'), { recursive: true, filter: f => !f.endsWith('sw.js') });

// 2. Progetto Android nuovo.
await rm(P('android/'), { recursive: true, force: true });
esegui('npx', ['cap', 'add', 'android']);

// 3. Il nostro codice e le sue prove.
const pacchetto = 'io/github/massimolaurenzi83/socialconnect/', main = 'android/app/src/main/';
await rm(P('android/app/src/androidTest/'), { recursive: true, force: true });
await rm(P('android/app/src/test/'), { recursive: true, force: true });
await mkdir(P('android/app/src/test/java/' + pacchetto), { recursive: true });
await cp(P('nativo/java/'), P(main + 'java/' + pacchetto), { recursive: true });
await cp(P('nativo/prove/'), P('android/app/src/test/java/' + pacchetto), { recursive: true });
await cp(P('nativo/res/'), P(main + 'res/'), { recursive: true });

// 4. Permessi: solo quelli che servono. Quelli aggiunti di nascosto dai componenti si tolgono.
await cambia(main + 'AndroidManifest.xml', [
  ['<manifest xmlns:android="http://schemas.android.com/apk/res/android">', '<manifest xmlns:android="http://schemas.android.com/apk/res/android" xmlns:tools="http://schemas.android.com/tools">'],
  ['android:allowBackup="true"', 'android:allowBackup="false"\n        android:dataExtractionRules="@xml/niente_copie"\n        android:usesCleartextTraffic="false"'],
  ['<uses-permission android:name="android.permission.INTERNET" />', '<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />']
]);
await writeFile(P(main + 'res/xml/niente_copie.xml'), '<?xml version="1.0" encoding="utf-8"?>\n<data-extraction-rules>\n    <cloud-backup><exclude domain="root" /><exclude domain="file" /><exclude domain="database" /><exclude domain="sharedpref" /></cloud-backup>\n</data-extraction-rules>\n');
await cambia('android/app/build.gradle', [
  ['minifyEnabled true', 'minifyEnabled false'], // il rilascio resta identico a ciò che è stato provato
  ['versionCode 1\n', `versionCode ${codice}\n`], ['versionName "1.0"', `versionName "${version}"`],
  ["    implementation project(':capacitor-android')", "    implementation project(':capacitor-android')\n    implementation 'androidx.work:work-runtime:2.12.0'"]
]);
await writeFile(P(main + 'res/values/nostri.xml'), '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="canale_notizie">Notizie</string>\n    <color name="fondo">#0a0d26</color>\n</resources>\n');

// 5. Icona a strati e schermata di avvio, ricavate dal disegno.
const svg = await readFile(P('../app/icone/icona.svg'), 'utf8'), fondi = ['bg', 'g1', 'g2'].map(x => `<rect width="512" height="512" fill="url(#${x})"/>`);
for (const f of fondi) if (!svg.includes(f)) throw new Error('icona.svg è cambiata: manca ' + f);
const difese = svg.match(/<defs>[\s\S]*?<\/defs>/)[0], LATO = 432;
const fondo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${difese}${fondi.join('')}</svg>`, rete = fondi.reduce((t, f) => t.replace(f, ''), svg);
const disegna = (t, n) => sharp(Buffer.from(t), { density: 150 }).resize(n, n).png().toBuffer();
for (const d of await readdir(P(main + 'res/'))) if (/^(?:mipmap-(?!anydpi)|drawable-(?:land|port|v24))/.test(d)) await rm(P(main + 'res/' + d + '/'), { recursive: true });
await rm(P(main + 'res/drawable/splash.png'), { force: true });
await mkdir(P(main + 'res/mipmap-xxxhdpi/'), { recursive: true });
await writeFile(P(main + 'res/mipmap-xxxhdpi/ic_launcher_background.png'), await disegna(fondo, LATO));
const dentro = Math.round(LATO * 0.71);
await writeFile(P(main + 'res/mipmap-xxxhdpi/ic_launcher_foreground.png'), await sharp({ create: { width: LATO, height: LATO, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: await disegna(rete, dentro), gravity: 'centre' }]).png().toBuffer());
await writeFile(P(main + 'res/drawable/ic_sagoma.xml'), '<?xml version="1.0" encoding="utf-8"?>\n<inset xmlns:android="http://schemas.android.com/apk/res/android" android:drawable="@drawable/ic_avviso" android:inset="20%" />\n');
const strati = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@mipmap/ic_launcher_background" />\n    <foreground android:drawable="@mipmap/ic_launcher_foreground" />\n    <monochrome android:drawable="@drawable/ic_sagoma" />\n</adaptive-icon>\n';
for (const n of ['ic_launcher', 'ic_launcher_round']) await writeFile(P(`${main}res/mipmap-anydpi-v26/${n}.xml`), strati);
await cambia(main + 'res/values/styles.xml', [
  ['<item name="android:background">@drawable/splash</item>', '<item name="windowSplashScreenBackground">@color/fondo</item>\n        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>\n        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>'],
  ['<item name="android:background">@null</item>', '<item name="android:background">@null</item>\n        <item name="android:windowBackground">@color/fondo</item>']]);

// 6. Prove e costruzione.
const compiti = modo === 'rilascio' ? ['testDebugUnitTest', 'assembleRelease', 'bundleRelease'] : ['testDebugUnitTest', 'assembleDebug'];
esegui('./gradlew', ['--no-daemon', '--console=plain', '-q', ...compiti], 'android/');
console.log(`costruita la versione ${version} (${codice}), modo ${modo}`);
