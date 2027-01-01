// I 14 argomenti: due toni che sfumano e il colore del testo che ci sta sopra.
const A = (id, nome, en, colore, colore2, testo, sotto) => ({ id, nome, en, colore, colore2, testo, sotto });
export const ARGOMENTI = [
  A('notizie', 'Notizie', 'News', '#ff4a36', '#ff9a45', '#1f0805', ['notizie', 'cronaca', 'politica', 'mondo', 'roma']),
  A('calcio', 'Calcio', 'Football', '#19d884', '#3ff0d0', '#03210f', ['calcio']),
  A('sport', 'Sport', 'Sport', '#ffd21c', '#ff8f3a', '#241500', ['sport', 'basket', 'tennis']),
  A('motori', 'Motori', 'Motors', '#ff5a9d', '#ff9a6b', '#26000f', ['motori', 'f1', 'motogp', 'mobilita', 'aviazione']),
  A('tecnologia', 'Tecnologia', 'Tech', '#3a4bff', '#8a3dff', '#ffffff', ['tecnologia', 'ai', 'android', 'apple', 'cybersecurity', 'startup']),
  A('scienza', 'Scienza', 'Science', '#8638f0', '#c22fb8', '#ffffff', ['scienza', 'spazio', 'ambiente', 'energia', 'animali']),
  A('benessere', 'Benessere', 'Wellness', '#9be86b', '#4fe0b0', '#0a2106', ['salute', 'fitness']),
  A('economia', 'Economia', 'Economy', '#0f5fc7', '#0a7f9c', '#ffffff', ['economia', 'lavoro', 'cripto', 'marketing', 'scuola']),
  A('cinema', 'Cinema e TV', 'Film & TV', '#c4163a', '#7a1fa2', '#ffffff', ['cinema', 'serietv', 'intrattenimento', 'anime']),
  A('musica', 'Musica', 'Music', '#ff6fd0', '#b79bff', '#26001c', ['musica']),
  A('cultura', 'Cultura', 'Culture', '#0b6f62', '#2f7d32', '#ffffff', ['arte', 'libri']),
  A('cucina', 'Cucina', 'Food', '#ff9420', '#ffd043', '#241200', ['cucina']),
  A('viaggi', 'Viaggi', 'Travel', '#1fbff2', '#4fe6c2', '#001d26', ['viaggi']),
  A('gaming', 'Gaming', 'Gaming', '#c8ee2c', '#5fe08a', '#141a00', ['gaming'])
];
export const SOTTO = {
  notizie: ['In primo piano', 'Top stories'], cronaca: ['Cronaca', 'Local news'], politica: ['Politica', 'Politics'], mondo: ['Mondo', 'World'], roma: ['Roma', 'Rome'],
  calcio: ['Calcio', 'Football'], sport: ['Tutti gli sport', 'All sports'], basket: ['Basket', 'Basketball'], tennis: ['Tennis', 'Tennis'],
  motori: ['Auto e moto', 'Cars & bikes'], f1: ['Formula 1', 'Formula 1'], motogp: ['MotoGP', 'MotoGP'], mobilita: ['Treni e mobilità', 'Trains & mobility'], aviazione: ['Aviazione', 'Aviation'],
  tecnologia: ['Tecnologia', 'Tech'], ai: ['Intelligenza artificiale', 'AI'], android: ['Android', 'Android'], apple: ['Apple', 'Apple'], cybersecurity: ['Sicurezza informatica', 'Cybersecurity'], startup: ['Startup', 'Startups'],
  scienza: ['Scienza', 'Science'], spazio: ['Spazio', 'Space'], ambiente: ['Ambiente', 'Environment'], energia: ['Energia', 'Energy'], animali: ['Animali', 'Animals'],
  salute: ['Salute', 'Health'], fitness: ['Fitness e corsa', 'Fitness & running'], economia: ['Economia', 'Economy'], lavoro: ['Lavoro', 'Jobs'], cripto: ['Criptovalute', 'Crypto'], marketing: ['Marketing', 'Marketing'], scuola: ['Scuola', 'School'],
  cinema: ['Cinema', 'Film'], serietv: ['Serie TV', 'TV series'], intrattenimento: ['Spettacolo', 'Showbiz'], anime: ['Anime e fumetti', 'Anime & comics'], musica: ['Musica', 'Music'], arte: ['Arte e design', 'Art & design'], libri: ['Libri', 'Books'],
  cucina: ['Cucina', 'Food'], viaggi: ['Viaggi', 'Travel'], gaming: ['Videogiochi', 'Video games']
};
const perId = new Map(ARGOMENTI.map(a => [a.id, a])), perSotto = new Map(ARGOMENTI.flatMap(a => a.sotto.map(s => [s, a.id])));
export const argomento = id => perId.get(id) ?? ARGOMENTI[0];
export const argomentoDi = sotto => perSotto.get(sotto);
