// Controllo giornaliero delle fonti: tiene aperta al massimo una segnalazione su GitHub.
import { pathToFileURL } from 'node:url';

const GIORNO = 864e5, ETICHETTA = 'fonti';

export function problemi(stato, adesso = Date.now()) {
  if (!stato?.fonti) return ['I dati pubblicati non si leggono.'];
  const esito = [], ore = (adesso - Date.parse(stato.aggiornato)) / 36e5;
  if (ore > 2) esito.push(`I dati sono fermi da ${Math.round(ore)} ore.`);
  for (const f of stato.fonti) {
    const giorni = f.ultimaNovita ? (adesso - Date.parse(f.ultimaNovita)) / GIORNO : Infinity;
    if (!f.ok && adesso - Date.parse(f.guastaDa) > GIORNO) esito.push(`**${f.nome}** (\`${f.id}\`): non si legge dal ${f.guastaDa.slice(0, 10)}, errore "${f.errore}".`);
    else if (giorni > f.limite) esito.push(`**${f.nome}** (\`${f.id}\`): ${giorni === Infinity ? 'non ha mai dato notizie' : `nessuna novità da ${Math.round(giorni)} giorni`}.`);
  }
  return esito;
}

export async function aggiorna(elenco, api) {
  const [aperta] = await api('GET', `/issues?state=open&labels=${ETICHETTA}&per_page=1`);
  const body = `Controllo automatico delle fonti.\n\n${elenco.map(p => `- ${p}`).join('\n')}`;
  if (!elenco.length) return aperta ? api('PATCH', `/issues/${aperta.number}`, { state: 'closed', state_reason: 'completed' }) : undefined;
  const title = elenco.length === 1 ? 'Una fonte da controllare' : `${elenco.length} fonti da controllare`;
  return aperta ? api('PATCH', `/issues/${aperta.number}`, { title, body }) : api('POST', '/issues', { title, body, labels: [ETICHETTA] });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { GITHUB_REPOSITORY: repo, GITHUB_TOKEN: codice } = process.env;
  const leggi = await fetch(`https://raw.githubusercontent.com/${repo}/dati/dati/stato.json`).catch(() => null);
  const trovati = problemi(leggi?.ok ? await leggi.json() : null);
  console.log(trovati.join('\n') || 'Tutte le fonti funzionano.');
  await aggiorna(trovati, async (method, via, corpo) => {
    const r = await fetch(`https://api.github.com/repos/${repo}${via}`, { method, headers: { Authorization: `Bearer ${codice}`, Accept: 'application/vnd.github+json' }, body: corpo && JSON.stringify(corpo) });
    if (!r.ok) throw new Error(`GitHub ha risposto ${r.status}`);
    return r.json();
  });
}
