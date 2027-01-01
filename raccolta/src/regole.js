// Piccole regole sui contenuti: pubblicità travestita da notizia e argomento letto dall'indirizzo.
const VENDITA = /\b(?:in sconto|scontat[oaie]|a soli|coupon|in promo(?:zione)?|minimo storico|codice sconto|su Amazon|in offerta|offerte? (?:Amazon|del giorno|imperdibil[ei]|di oggi)|prezzo (?:bomba|shock|stracciato|più basso))\b/i;
const PREZZO = /\d\s*(?:€|euro\b|%)|€\s*\d|\bAmazon\b|\beBay\b|\bminimo storico\b|\bcoupon\b/i;
const LISTINO = /\d{2,},\d{2}\s*€|€\s*\d{2,},\d{2}/; // un prezzo al centesimo è un annuncio, non una notizia
const RICHIAMO = /\b(?:iscriviti|seguici|segui|unisciti|abbonati)\b.{0,60}\b(?:canale|whatsapp|telegram|newsletter|instagram|facebook)\b|fonti preferite/i;
export const offerta = titolo => LISTINO.test(titolo) || RICHIAMO.test(titolo) || (VENDITA.test(titolo) && PREZZO.test(titolo));

const SEZIONI = {
  politica: 'politica', cronaca: 'cronaca', cronache: 'cronaca', esteri: 'mondo', mondo: 'mondo', world: 'mondo', europa: 'mondo',
  economia: 'economia', finanza: 'economia', 'economia-e-finanza': 'economia', lavoro: 'lavoro', scuola: 'scuola', istruzione: 'scuola',
  sport: 'sport', calcio: 'calcio', 'serie-a': 'calcio', 'champions-league': 'calcio', calciomercato: 'calcio', tennis: 'tennis', basket: 'basket', nba: 'basket',
  'formula-1': 'f1', formula1: 'f1', 'formula_1': 'f1', f1: 'f1', motogp: 'motogp', motomondiale: 'motogp', motori: 'motori', auto: 'motori',
  tecnologia: 'tecnologia', tech: 'tecnologia', technology: 'tecnologia', innovazione: 'tecnologia', scienza: 'scienza', scienze: 'scienza',
  ambiente: 'ambiente', clima: 'ambiente', 'green-and-blue': 'ambiente', salute: 'salute', 'salute-e-benessere': 'salute', benessere: 'salute', medicina: 'salute',
  spettacoli: 'intrattenimento', spettacolo: 'intrattenimento', cultura: 'intrattenimento', 'cultura-e-spettacoli': 'intrattenimento', televisione: 'intrattenimento', cinema: 'cinema',
  musica: 'musica', libri: 'libri', arte: 'arte', viaggi: 'viaggi', turismo: 'viaggi', cucina: 'cucina', sapori: 'cucina', food: 'cucina', animali: 'animali'
};
const AMMESSE = { notizie: null, sport: new Set(['calcio', 'tennis', 'basket', 'f1', 'motogp']) };

// Vale solo per le fonti generiche: le altre sanno già di cosa parlano.
export function sottoDaIndirizzo(url, sotto) {
  if (!(sotto in AMMESSE)) return sotto;
  const trovate = new URL(url).pathname.toLowerCase().split('/').map(p => SEZIONI[p]).filter(s => s && (!AMMESSE[sotto] || AMMESSE[sotto].has(s)));
  return trovate.at(-1) ?? sotto;
}
