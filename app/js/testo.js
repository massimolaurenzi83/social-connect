// Tutto ciò che arriva da fuori passa di qui prima di entrare nella pagina.
export const esc = s => String(s ?? '').replace(/[&<>"'`]/g, c => `&#${c.charCodeAt(0)};`);
export function sicuro(url) {
  try { const u = new URL(String(url).replace(/^http:/, 'https:')); return u.protocol === 'https:' ? u.href : ''; } catch { return ''; }
}
// Dentro url('...') di uno stile anche apici e parentesi vanno chiusi.
export const perStile = url => esc(sicuro(url).replace(/['()\\]/g, c => '%' + c.charCodeAt(0).toString(16)));
export const video = id => /^[\w-]{11}$/.test(id ?? '') ? id : null;
export const piatto = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const TEMPI = { it: ['min fa', 'h fa', 'g fa'], en: ['min ago', 'h ago', 'd ago'] };
export function fa(data, adesso = Date.now(), lingua = 'it') {
  const m = Math.max(1, Math.round((adesso - new Date(data)) / 6e4)), [min, h, g] = TEMPI[lingua];
  return m < 60 ? `${m} ${min}` : m < 1440 ? `${Math.round(m / 60)} ${h}` : `${Math.round(m / 1440)} ${g}`;
}
