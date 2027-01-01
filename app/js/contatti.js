// Dove arrivano contatti e segnalazioni. Quando c'è un'email dedicata, basta scriverla qui.
const EMAIL = '', PAGINA = 'https://github.com/massimolaurenzi83/social-connect/issues/new';
export function indirizzoSegnalazione(url = '') {
  const oggetto = encodeURIComponent(url ? 'Segnalazione di un contenuto' : 'Contatto'), testo = encodeURIComponent(url ? `Contenuto: ${url}\n\nMotivo: ` : '');
  return EMAIL ? `mailto:${EMAIL}?subject=${oggetto}&body=${testo}` : `${PAGINA}?title=${oggetto}&body=${testo}`;
}
