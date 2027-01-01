// Notifiche dell'app Android: qui si chiede il permesso e si passano le preferenze a chi controlla in background.
import { chiama, nativo } from './nativo.js';

export const ETICHETTA = 'io.github.massimolaurenzi83.socialconnect.avvisi';
export async function permesso() {
  try { return (await chiama('LocalNotifications', 'requestPermissions')).display === 'granted'; } catch { return false; }
}
export function sincronizza(p) {
  if (!nativo()) return;
  const preferenze = { scelta: p.impostazioni.notifiche, seguiti: p.seguiti, parole: p.parole, riservate: p.impostazioni.blocco };
  chiama('BackgroundRunner', 'dispatchEvent', { label: ETICHETTA, event: 'preferenze', details: { preferenze: JSON.stringify(preferenze) } }).catch(e => console.error('avvisi', e));
}
export function alTocco(apri) {
  if (nativo()) globalThis.Capacitor.nativeCallback?.('LocalNotifications', 'addListener', { eventName: 'localNotificationActionPerformed' }, r => { const id = r?.notification?.extra?.storia; if (id) apri(id); });
}
