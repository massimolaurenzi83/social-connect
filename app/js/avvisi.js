// Notifiche dell'app Android: qui si chiede il permesso e si passano le preferenze a chi controlla in background.
import { chiama, nativo } from './nativo.js';

export async function permesso() {
  try { return (await chiama('Avvisi', 'permesso')).concesso; } catch { return false; }
}
export function sincronizza(p) {
  if (!nativo()) return;
  const preferenze = { scelta: p.impostazioni.notifiche, seguiti: p.seguiti, parole: p.parole, riservate: p.impostazioni.blocco };
  chiama('Avvisi', 'imposta', { preferenze: JSON.stringify(preferenze) }).catch(e => console.error('avvisi', e));
}
// Il tocco su un avviso apre quella storia.
export function alTocco(apri) {
  if (nativo()) globalThis.Capacitor.nativeCallback('Avvisi', 'addListener', { eventName: 'aperta' }, r => { if (r?.storia) apri(r.storia); });
}
