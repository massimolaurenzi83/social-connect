// Ricava tutte le icone dal disegno vettoriale. Uso: node tools/icone.mjs <svg> <cartella> (serve il pacchetto sharp)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const [svg, cartella] = process.argv.slice(2), disegno = await readFile(svg);
await mkdir(cartella, { recursive: true });
const png = n => sharp(disegno, { density: 72 * n / 512 * 2 }).resize(n, n).png({ compressionLevel: 9 }).toBuffer();
for (const n of [180, 192, 512]) await writeFile(join(cartella, `icona-${n}.png`), await png(n));
// Versione "piena": il disegno occupa l'80% centrale, così nessuna forma di Android taglia i punti della rete.
const fondo = await sharp(disegno, { density: 144 }).resize(512, 512).blur(60).png().toBuffer(), centro = await png(430);
await writeFile(join(cartella, 'icona-piena-512.png'), await sharp(fondo).flatten({ background: '#101a48' }).composite([{ input: centro, gravity: 'centre' }]).png().toBuffer());
// .ico per Windows: contiene direttamente i PNG.
const misure = [16, 32, 48, 256], parti = await Promise.all(misure.map(png)), testa = Buffer.alloc(6 + 16 * misure.length);
testa.writeUInt16LE(1, 2); testa.writeUInt16LE(misure.length, 4);
let dove = testa.length;
misure.forEach((n, i) => { const o = 6 + 16 * i; testa[o] = testa[o + 1] = n % 256; testa.writeUInt16LE(1, o + 4); testa.writeUInt16LE(32, o + 6); testa.writeUInt32LE(parti[i].length, o + 8); testa.writeUInt32LE(dove, o + 12); dove += parti[i].length; });
await writeFile(join(cartella, 'icona.ico'), Buffer.concat([testa, ...parti]));
