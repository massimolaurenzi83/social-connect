// Ponte verso l'app Android. Nel browser ogni funzione ha la sua alternativa.
export const nativo = () => !!globalThis.Capacitor?.isNativePlatform?.();
export const chiama = (plugin, metodo, dati = {}) => globalThis.Capacitor.nativePromise(plugin, metodo, dati);

// L'originale si apre sempre dentro l'app; nel browser, in una scheda nuova.
export function finestra(url, colore) {
  if (nativo()) return chiama('Browser', 'open', { url, toolbarColor: colore }).catch(e => console.error('finestra interna', e));
  window.open(url, '_blank', 'noopener');
}
export function barre(chiare) { if (nativo()) chiama('SystemBars', 'setStyle', { style: chiare ? 'DARK' : 'LIGHT' }).catch(() => {}); }
export async function condividi(titolo, url) {
  if (nativo()) return chiama('Share', 'share', { title: titolo, text: titolo, url }).then(() => 'fatto', () => 'annullato');
  if (navigator.share) return navigator.share({ title: titolo, url }).then(() => 'fatto', () => 'annullato');
  await navigator.clipboard.writeText(url);
  return 'copiato';
}
