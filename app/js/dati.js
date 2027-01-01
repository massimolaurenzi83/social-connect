// Scarica i dati pronti e ne tiene una copia per quando manca la rete.
import { ARGOMENTI } from './argomenti.js';

export const VERSIONE = 1;
const PAGINE = 'https://massimolaurenzi83.github.io/social-connect/dati/', RISERVA = 'https://raw.githubusercontent.com/massimolaurenzi83/social-connect/dati/dati/';

// Copia su disco con la memoria del browser; senza, si va avanti lo stesso.
export const magazzinoBrowser = {
  async leggi(k) { try { return await (await (await caches.open('sc-dati')).match('/' + k))?.json() ?? null; } catch { return null; } },
  async scrivi(k, v) { try { await (await caches.open('sc-dati')).put('/' + k, new Response(JSON.stringify(v), { headers: { 'Content-Type': 'application/json' } })); } catch { /* memoria non disponibile */ } }
};

export function creaDati({ basi, rete = (u, o) => fetch(u, o), magazzino = magazzinoBrowser }) {
  let base = null;
  const leggi = async (b, file) => {
    const r = await rete(b + file, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`risposta ${r.status}`);
    return r.json();
  };
  const controlla = i => { if (i.versione > VERSIONE) throw Object.assign(new Error('versione più nuova'), { daAggiornare: true }); return i; };
  async function indice() {
    let errore;
    for (const b of base ? [base, ...basi.filter(x => x !== base)] : basi) {
      try { const i = controlla(await leggi(b, 'indice.json')); base = b; return i; } catch (e) { if (e.daAggiornare) throw e; errore = e; }
    }
    throw errore;
  }
  return {
    indice,
    async scarica() {
      const i = await indice();
      const parti = await Promise.allSettled(ARGOMENTI.map(a => leggi(base, `argomenti/${a.id}.json`)));
      const storie = parti.flatMap(p => p.status === 'fulfilled' ? p.value.storie : []);
      if (!storie.length) throw new Error('nessuna storia');
      const tutto = { aggiornato: i.aggiornato, fonti: i.fonti, storie };
      await magazzino.scrivi('ultimo', tutto);
      return tutto;
    },
    copia: () => magazzino.leggi('ultimo')
  };
}
export const basi = nativa => nativa ? [PAGINE, RISERVA] : ['dati/', RISERVA];
