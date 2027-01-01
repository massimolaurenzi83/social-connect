// Lettore YouTube: uno solo alla volta, mai coperto, e riconosce i video che non si possono incorporare.
import { esc } from './testo.js';

const CASA = 'https://www.youtube-nocookie.com', bloccati = new Set();
const origine = () => encodeURIComponent(location.origin);
let attivo = null, attesa;

export const bloccato = id => bloccati.has(id);
export function ferma() {
  clearTimeout(attesa);
  attivo?.riquadro.remove(); attivo = null;
  document.querySelectorAll('.vd.ok').forEach(v => v.classList.remove('ok'));
}
export const comando = (nome, args = []) => attivo?.riquadro.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: nome, args }), CASA);

function monta(dove, id, titolo, opzioni, eventi) {
  ferma();
  const f = document.createElement('iframe');
  f.title = titolo; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true;
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  f.src = `${CASA}/embed/${esc(id)}?${opzioni}&playsinline=1&rel=0&enablejsapi=1&origin=${origine()}`;
  f.onload = () => f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id }), CASA);
  attivo = { riquadro: f, id, ...eventi };
  dove.append(f);
}
// Nel flusso: parte da solo, senza audio, dopo un attimo di sosta sulla scheda.
export function inFlusso(dove, id, titolo, { parte, negato }) {
  ferma();
  if (bloccati.has(id)) return negato();
  attesa = setTimeout(() => monta(dove, id, titolo, `autoplay=1&mute=1&controls=0&loop=1&playlist=${id}`, { parte, negato }), 350);
}
export const inScheda = (dove, id, titolo, negato) => bloccati.has(id) ? negato() : monta(dove, id, titolo, 'autoplay=1', { negato });

addEventListener('message', m => {
  if (m.origin !== CASA || !attivo || m.source !== attivo.riquadro.contentWindow) return;
  let d; try { d = JSON.parse(m.data); } catch { return; }
  if (d.event === 'onError' || d.info?.videoData?.errorCode) {
    const a = attivo; bloccati.add(a.id); ferma(); a.negato?.();
  } else if (d.info?.playerState === 1) { attivo.parte?.(); attivo.parte = null; }
});
