// Scarica con limiti di tempo e di peso, e con la codifica giusta.
const INTESTAZIONI = {
  'User-Agent': 'Mozilla/5.0 (compatible; FeedReader/1.0)',
  'Accept-Language': 'it-IT,it;q=0.9'
};

export async function prendiByte(url, { max = 5e6, tempo = 15000, intestazioni = {} } = {}) {
  const res = await fetch(url, { headers: { ...INTESTAZIONI, ...intestazioni }, signal: AbortSignal.timeout(tempo), redirect: 'follow' });
  if (!res.ok) { await res.body?.cancel(); throw new Error(`risposta ${res.status}`); }
  const pezzi = []; let peso = 0;
  for await (const p of res.body ?? []) {
    pezzi.push(p); peso += p.length;
    if (peso >= max) break;
  }
  return { stato: res.status, byte: Buffer.concat(pezzi).subarray(0, max), tipo: res.headers.get('content-type') ?? '', url: res.url };
}

export async function prendi(url, opzioni) {
  const r = await prendiByte(url, opzioni);
  const nome = (r.tipo.match(/charset=["']?([\w-]+)/i) ?? r.byte.subarray(0, 200).toString('latin1').match(/encoding=["']([\w-]+)/i))?.[1] ?? 'utf-8';
  let lettore;
  try { lettore = new TextDecoder(nome); } catch { lettore = new TextDecoder(); }
  return { stato: r.stato, testo: lettore.decode(r.byte), url: r.url };
}

// Esegue i lavori a gruppi; un errore resta al suo posto e non ferma gli altri.
export async function insieme(elenco, quanti, lavoro) {
  const esiti = new Array(elenco.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(quanti, elenco.length) }, async () => {
    while (i < elenco.length) {
      const n = i++;
      try { esiti[n] = { valore: await lavoro(elenco[n], n) }; } catch (errore) { esiti[n] = { errore }; }
    }
  }));
  return esiti;
}
