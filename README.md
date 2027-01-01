# Social Connect

Notizie, video e post da oltre 160 fonti italiane, da scorrere a schermo intero. Ogni storia riunisce le testate, i video e i post che ne parlano. Nessun account, nessuna statistica.

| Cartella | Cosa contiene |
|---|---|
| `app/` | l'app web, in JavaScript senza framework: sito, installazione su iPhone e base dell'app Android |
| `raccolta/` | legge le fonti, pulisce, sceglie le foto, riunisce le storie e scrive i file dei dati |
| `apk/` | ricetta che costruisce l'app Android con Capacitor e il modulo per le notifiche |
| `timer/` | Worker Cloudflare che avvia la raccolta ogni 5 minuti |
| `prove/` | prove dell'app, nel browser e sul telefono |

## Come funziona
1. Il timer avvia `.github/workflows/raccogli.yml` ogni 5 minuti.
2. La raccolta scrive i dati nel ramo `dati`, sempre con un solo commit, e pubblica sito e dati.
3. Sito e app Android leggono gli stessi file.
4. Una volta al giorno `controllo.yml` segnala le fonti ferme.

## Prove
```
cd raccolta && npm ci && npm test
node --test "prove/app/*.test.mjs"
```

## Togliere un contenuto o una fonte
`raccolta/blocchi.json` contiene gli indirizzi e le persone da escludere per tutti; `raccolta/catalogo.json` le fonti. Con `"foto": false` una fonte resta senza foto.

I contenuti appartengono alle rispettive testate e ai rispettivi autori. Carattere Archivo con licenza SIL Open Font 1.1.
