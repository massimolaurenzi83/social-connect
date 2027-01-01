// Testi dell'app. La lingua è quella del telefono; le notizie restano in italiano.
export const LINGUE = {
  it: {
    flusso: 'Flusso', esplora: 'Esplora', segui: 'Segui', salvati: 'Salvati', impostazioni: 'Impostazioni', perTe: 'Per te', chiudi: 'Chiudi',
    leggi: 'Leggi', guarda: 'Guarda', leggiPost: 'Leggi il post', salva: 'Salva', condividi: 'Condividi', audio: 'Attiva o disattiva audio', copiato: 'Link copiato',
    fontiN: 'Ne parlano in {n}', fonteE: 'e altre {n} fonti', fonteE1: 'e un\'altra fonte',
    apriArticolo: 'Leggi l\'articolo', apriVideo: 'Guarda sulla sua pagina', apriPost: 'Apri il post originale', nota: 'Chi ha pubblicato questo video non permette di incorporarlo: si apre la sua pagina.',
    altri: 'Ne parlano anche', persone: 'Cosa dicono le persone', ancora: 'Ancora su {a}', miPiace: '{n} mi piace', segnala: 'Segnala', nascondiPersona: 'Nascondi questa persona', nascondiStoria: 'Non mostrare più questa notizia', nascosta: 'Nascosto su questo dispositivo',
    pariTitolo: 'Sei in pari', pariTesto: 'Hai visto tutte le novità. Da qui in poi trovi le notizie precedenti.', pariNuove: 'Continua',
    invitoTitolo: 'Il flusso è tuo', invitoTesto: 'Scegli cosa seguire, oppure continua a scorrere: va bene anche così.', invitoSi: 'Scegli gli argomenti', invitoNo: 'Continua così',
    vuotoTitolo: 'Qui non c\'è ancora nulla', vuotoTesto: 'Scegli almeno un argomento per riempire il flusso.', vuotoParola: 'Nessuna notizia su questa parola nelle ultime ore.',
    cerca: 'Cerca notizie, video, testate', nessuno: 'Nessun risultato per "{q}". Prova con una squadra, una testata o un argomento.', seguiParola: 'Segui "{q}"', seguita: 'Segui già "{q}"', tutto: 'Tutto', video: 'Video', testate: 'Testate',
    seguiTesto: 'Tocca quello che ti interessa. Il flusso cambia subito.', dettaglio: 'Scegli nel dettaglio', dettaglioTesto: 'Accendi o spegni i singoli temi.', paroleTitolo: 'Parole che segui', paroleTesto: 'Una squadra, una persona, una città.', aggiungi: 'Aggiungi', troppe: 'Puoi seguire al massimo {n} parole.', fontiTitolo: 'Le tue fonti', fontiTesto: 'Quelle spente spariscono dal flusso.', seguitaBtn: 'Seguita', seguiBtn: 'Segui', app: 'Apri le tue app', appTesto: 'Questi social non lasciano leggere i contenuti ad altre app: qui trovi la scorciatoia.',
    salvatiVuoto: 'Ancora niente. Tocca due volte una notizia nel flusso per salvarla.', togli: 'Togli', tolto: 'Tolta dai salvati', annulla: 'Annulla', salvato: 'Salvata',
    notifiche: 'Notifiche', n0: 'Nessuna', n1: 'Riepilogo', n2: 'Subito', nt0: 'Nessun avviso. Trovi tutto aprendo l\'app.', nt1: 'Le tre storie principali, intorno alle 8 e alle 19.', nt2: 'Parole che segui e storie con almeno 3 fonti. Al massimo 5 al giorno, mai tra le 22 e le 7.', ntWeb: 'Le notifiche sono nell\'app Android. Sul sito trovi le novità appena lo apri.', ntNo: 'Il permesso è stato negato. Puoi darlo dalle impostazioni del telefono.',
    videoFlusso: 'Video nel flusso', v0: 'Partono da soli', v1: 'Restano fermi', aspetto: 'Aspetto', a0: 'Come il telefono', a1: 'Scuro', a2: 'Chiaro', testo: 'Dimensione del testo', t0: 'Piccolo', t1: 'Medio', t2: 'Grande', testoProva: 'Così leggerai le notizie.',
    blocco: 'Blocco con impronta', bloccoTesto: 'Chiede l\'impronta, o il PIN del telefono, quando riapri l\'app.', bloccoNo: 'Questo dispositivo non offre lo sblocco con impronta qui.', bloccata: 'Social Connect è bloccata', sblocca: 'Sblocca', bloccoFallito: 'Verifica non riuscita. Riprova.',
    privacy: 'Privacy', contatti: 'Contatti', ripristina: 'Ripristina', ripristinaTesto: 'Cancella preferenze e notizie salvate da questo dispositivo?', si: 'Sì, cancella', no: 'No',
    aggiornato: 'Aggiornato {q}', nuove: '{n} novità', nuova: '1 novità', senzaRete: 'Sei senza connessione: vedi le ultime notizie scaricate.', nonCarica: 'Non riesco a caricare le notizie. Controlla la connessione.', riprova: 'Riprova', daAggiornare: 'È uscita una versione nuova di Social Connect. Aggiornala per continuare a ricevere le notizie.',
    canaleYoutube: 'Canale YouTube', canaleTelegram: 'Canale Telegram', profiloBluesky: 'Profilo Bluesky', profiloMastodon: 'Profilo Mastodon', testata: 'Testata'
  },
  en: {
    flusso: 'Feed', esplora: 'Explore', segui: 'Follow', salvati: 'Saved', impostazioni: 'Settings', perTe: 'For you', chiudi: 'Close',
    leggi: 'Read', guarda: 'Watch', leggiPost: 'Read the post', salva: 'Save', condividi: 'Share', audio: 'Sound on or off', copiato: 'Link copied',
    fontiN: '{n} sources', fonteE: 'and {n} more sources', fonteE1: 'and one more source',
    apriArticolo: 'Read the article', apriVideo: 'Watch on its page', apriPost: 'Open the original post', nota: 'The publisher does not allow this video to be embedded: its own page will open.',
    altri: 'Also covered by', persone: 'What people are saying', ancora: 'More on {a}', miPiace: '{n} likes', segnala: 'Report', nascondiPersona: 'Hide this person', nascondiStoria: 'Hide this story', nascosta: 'Hidden on this device',
    pariTitolo: 'You\'re all caught up', pariTesto: 'You\'ve seen everything new. Earlier stories start here.', pariNuove: 'Continue',
    invitoTitolo: 'Make it yours', invitoTesto: 'Choose what to follow, or just keep scrolling.', invitoSi: 'Choose topics', invitoNo: 'Keep it as is',
    vuotoTitolo: 'Nothing here yet', vuotoTesto: 'Choose at least one topic to fill your feed.', vuotoParola: 'No recent stories about this word.',
    cerca: 'Search news, videos, sources', nessuno: 'No results for "{q}". Try a team, a source or a topic.', seguiParola: 'Follow "{q}"', seguita: 'Already following "{q}"', tutto: 'All', video: 'Video', testate: 'News sites',
    seguiTesto: 'Tap what you like. Your feed changes right away.', dettaglio: 'Fine-tune', dettaglioTesto: 'Turn single themes on or off.', paroleTitolo: 'Words you follow', paroleTesto: 'A team, a person, a city.', aggiungi: 'Add', troppe: 'You can follow up to {n} words.', fontiTitolo: 'Your sources', fontiTesto: 'Sources you turn off disappear from the feed.', seguitaBtn: 'Following', seguiBtn: 'Follow', app: 'Open your apps', appTesto: 'These networks don\'t let other apps read their content: here are the shortcuts.',
    salvatiVuoto: 'Nothing yet. Double-tap a story in the feed to save it.', togli: 'Remove', tolto: 'Removed from saved', annulla: 'Undo', salvato: 'Saved',
    notifiche: 'Notifications', n0: 'None', n1: 'Digest', n2: 'Right away', nt0: 'No alerts. Everything is here when you open the app.', nt1: 'The three top stories, around 8 am and 7 pm.', nt2: 'Words you follow and stories with at least 3 sources. Up to 5 a day, never between 10 pm and 7 am.', ntWeb: 'Notifications are in the Android app. On the web, news is fresh whenever you open it.', ntNo: 'Permission was denied. You can allow it in your phone settings.',
    videoFlusso: 'Video in the feed', v0: 'Play automatically', v1: 'Stay still', aspetto: 'Appearance', a0: 'Same as phone', a1: 'Dark', a2: 'Light', testo: 'Text size', t0: 'Small', t1: 'Medium', t2: 'Large', testoProva: 'This is how stories will look.',
    blocco: 'Fingerprint lock', bloccoTesto: 'Asks for your fingerprint, or phone PIN, when you reopen the app.', bloccoNo: 'This device doesn\'t offer fingerprint unlock here.', bloccata: 'Social Connect is locked', sblocca: 'Unlock', bloccoFallito: 'Couldn\'t verify. Try again.',
    privacy: 'Privacy', contatti: 'Contact', ripristina: 'Reset', ripristinaTesto: 'Delete preferences and saved stories from this device?', si: 'Yes, delete', no: 'No',
    aggiornato: 'Updated {q}', nuove: '{n} new', nuova: '1 new', senzaRete: 'You\'re offline: these are the last stories downloaded.', nonCarica: 'Can\'t load the news. Check your connection.', riprova: 'Try again', daAggiornare: 'A new version of Social Connect is out. Update it to keep getting the news.',
    canaleYoutube: 'YouTube channel', canaleTelegram: 'Telegram channel', profiloBluesky: 'Bluesky profile', profiloMastodon: 'Mastodon profile', testata: 'News site'
  }
};
export const lingua = (globalThis.navigator?.language ?? 'it').toLowerCase().startsWith('it') ? 'it' : 'en';
export const T = (chiave, valori = {}) => (LINGUE[lingua][chiave] ?? chiave).replace(/\{(\w+)\}/g, (_, k) => valori[k] ?? '');
