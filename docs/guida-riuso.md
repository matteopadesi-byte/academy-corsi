# Guida al riuso di app-permessi per una nuova traccia d'esame

Da copiare nel nuovo progetto (e citare nel suo CLAUDE.md): l'assistente lì non ricorda nulla di app-permessi.

## Come lavora lo studente (preferenze)
- Risposte in italiano, spiegazioni semplici, un passo alla volta; chiedere prima di aggiungere cose non richieste.
- Codice nello stile dei laboratori React (Lab 2-5): `useState`, `onChange={(e) => setX(e.target.value)}`, `&&` e `? :`, `map` con `return` esplicito, `useEffect(..., [])` con la funzione async DENTRO (altrimenti il lint `react-hooks/set-state-in-effect` dà errore), commenti brevi.
- Trappola dello 0: `lista.length === 0 && ...`, mai `numero && ...`.
- Backend (api/src): nessun commento nel codice, apici singoli; frontend: virgolette doppie e `;` (Prettier).
- Documentazione (README/CLAUDE.md) solo se richiesta. Commit/push solo se richiesti.
- Prove: istanze temporanee su porte 3001 (API) e 5174 (Vite), mai fermare i `npm run dev` dell'utente; cancellare i dati di prova.

## Struttura da replicare (monorepo)
```
docker-compose.yml   postgres:17 + pgadmin (porte su 127.0.0.1, .env in root obbligatorio)
db/schema.sql        tabelle + vincoli CHECK
db/seed.sql          dati di test realistici (password unica Password123!, hash bcrypt costo 12)
api/                 Express 5 ESM: server.js + src/{config,routes,controllers,services,repositories,middlewares,utils}
api/mock/mock.http   REST Client: variabili in testa, login con # @name, token riusato
web/                 Vite + React 19 + react-router 8 (import da "react-router")
```

## Cosa si riusa e quanto cambia
| File | Riuso |
|------|-------|
| docker-compose.yml, .env.example, db/pgadmin/servers.json | quasi identici: cambiare nome db/container |
| api/server.js | identico (serve anche web/dist per il deploy, niente CORS) |
| api/src/config, middlewares (autentica, richiediRuolo, gestioneErrori, logChiamate), utils (ErroreHttp, password, token, validazione) | identici; cambiare i nomi dei ruoli in `soloResponsabili`/`soloDipendenti` |
| utenti: routes/controller/service/repository | identici (register, login, /me) |
| entità principale (richieste) | da adattare: stessa forma CRUD + azioni (approva/rifiuta) + controlli proprietà (404) e stato (409) + UPDATE condizionato `AND stato = ...` |
| categorie | modello per qualsiasi tabella "di elenco" |
| statistiche | modello per il requisito avanzato (query aggregata con filtri opzionali `($1::int IS NULL OR ...)`) |
| web/src/api.js | identico (apiGet/apiPost/apiPut/apiDelete, BASE_URL "/api", 204 gestito) |
| web/vite.config.js | identico (proxy /api -> localhost:3000) |
| web/src/index.css | identico (tema 3DS con variabili :root) |
| Login, Registrazione, Esci, TastoHome, NonTrovata | quasi identici |
| Home (icone 3DS + pallino) | cambiare l'array SEZIONI |
| MieRichieste, NuovaRichiesta, ModificaRichiesta, DaApprovare, Calendario, Statistiche | modelli da adattare ai nuovi campi |
| web/src/utilita.js | icone per categoria, data italiana |

## Ordine di lavoro consigliato (8 ore)
1. Leggere la traccia, fare la tabella degli endpoint (Metodo, URL, Che cosa fa, Chi può, Successo, File SQL).
2. schema.sql + seed.sql, docker compose up, verifica in pgAdmin.
3. Backend: copiare l'ossatura, adattare entità e regole, provare con mock.http.
4. Frontend: login/registrazione, poi pagine per ruolo, poi requisito avanzato.
5. Stile, README, deployment (Render web service + Neon Postgres; Name del servizio = app-nome-cognome).

## Deployment (fatto per app-permessi)
- Neon: progetto in Frankfurt, eseguire schema.sql e seed.sql nel SQL Editor.
- Render Web Service: Build `cd web && npm install && npm run build && cd ../api && npm install`, Start `cd api && npm start`, Free, env `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN=1h`, `NODE_VERSION=24`.
- Lo script start usa `--env-file-if-exists=.env`.
