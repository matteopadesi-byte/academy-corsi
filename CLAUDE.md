# CLAUDE.md – academy-corsi

Simulazione d'esame ITS (prova "fake" di allenamento): **Academy aziendale, gestione di percorsi formativi interni**.
Rispondi sempre in **italiano**. Traccia completa: `docs/traccia.pdf` (leggila prima di tutto).
Preferenze dello studente, file riusabili e ordine dei lavori: `docs/guida-riuso.md` (leggila).
Progetto di riferimento già completo, da cui copiare e adattare: `../app-permessi` (stessa architettura).

## Stato attuale (8/12/2026)
- 7/12 (PC scolastico): creata la cartella e copiata l'ossatura generica da app-permessi (commit `af8e201 inizio academy-corsi`).
- Copiati: docker-compose (db `academy`), .env.example, api (server.js, config, middlewares, utils, tutto "utenti"), web (main, api.js, vite.config con proxy, e dalla versione SENZA tema 3DS di app-permessi, commit 868a679: index.css semplice, Menu, Home, Login, Registrazione, NonTrovata; App.jsx ridotto a queste pagine).
- UI: NIENTE tema 3DS (scelta dello studente): stile semplice con menu in alto, come app-permessi al commit 868a679.
- 8/12 (PC di casa): FATTI `db/schema.sql`, `db/seed.sql` e `docs/endpoint.md` (tabella delle API + errori + regole sugli stati). Schema e seed provati con PGlite (sul PC di casa non ci sono Docker né psql): 8 utenti, 5 categorie, 12 corsi, 24 assegnazioni, vincoli CHECK verificati. Il commit lo fa lo studente.
- DA FARE (prossimo passo: backend): `.env` in root e in api (copiare gli .env.example e compilarli), `npm install` in api e web, `api/src/routes/index.js` (da creare: monta utenti e le nuove risorse), categorie/corsi/assegnazioni/statistiche (routes, controller, service, repository) seguendo `docs/endpoint.md`, `GET /api/utenti/dipendenti`, mock.http, poi frontend, README con credenziali di test.
- Da adattare nei file copiati: ruolo `Responsabile` -> `Referente` (middleware `soloResponsabili`, Menu, Home, testi). Login salva token e ruolo in localStorage (il ruolo serve al Menu).

## Database (db/schema.sql, db/seed.sql)
- Tabelle: `utenti` (ruolo Dipendente/Referente), `categorie` (nome unico), `corsi` (titolo, descrizione, categoria_id, durata_ore > 0, obbligatorio, attivo), `assegnazioni_corsi` (corso_id, dipendente_id, data_assegnazione, data_scadenza, stato, data_completamento).
- Vincoli: scadenza e completamento >= assegnazione; stato salvato solo `Assegnato`/`Completato`/`Annullato`; `data_completamento` presente se e solo se `Completato`; FK su corso senza ON DELETE (corso con assegnazioni non eliminabile).
- Seed: password di tutti `Password123!`. Referenti laura.bianchi, marco.ferri; dipendenti mario.rossi (ha tutti e 4 gli stati), giulia.verdi, luca.esposito, sara.colombo, paolo.ricci, elena.marino (nessuna assegnazione); tutti `@azienda.example`. Corsi speciali: "Gestione del tempo" non attivo con assegnazioni (DELETE -> 409), "Excel base (edizione 2025)" non attivo senza assegnazioni e "Public speaking" attivo senza assegnazioni (eliminabili).

## Traccia in sintesi
- Ruoli: **Dipendente**, **Referente** Academy. Nessuna API pubblica tranne register/login.
- Entità: Utente (nome, cognome, email unica, password, ruolo); Categoria (meglio tabella: serve per filtri e statistiche); Corso (titolo, descrizione, categoria, durata_ore > 0, obbligatorio, attivo); Assegnazione (corso, dipendente, data_assegnazione, data_scadenza >= assegnazione, stato, data_completamento >= assegnazione).
- Stati assegnazione: Assegnato, Completato, Scaduto, Annullato.
- Regole: dipendente vede/completa solo le sue assegnazioni (altrui -> 404); solo referente crea/modifica/disattiva corsi, assegna, modifica/annulla assegnazioni, vede statistiche (403); corso con assegnazioni NON eliminabile (409, si disattiva); corso non attivo non assegnabile; tutto controllato nel backend.
- API d'esempio: `/api/corsi` (GET con filtri categoria e attivo, GET/:id, POST, PUT/:id, DELETE/:id, PUT/:id/disattiva); `/api/assegnazioni-corsi` (GET con filtri stato, categoria, corso, dipendente solo referente; GET/:id, POST, PUT/:id, DELETE/:id, PUT/:id/completa, PUT/:id/annulla); `/api/statistiche/academy?mese=AAAA-MM&categoria=...` -> `[{ mese, categoria, numeroAssegnazioni, numeroCompletamenti, percentualeCompletamento }]`; serve anche un elenco dipendenti per il referente.
- Pagine: login; dashboard per ruolo; area dipendente (elenco corsi assegnati con filtri stato/categoria/scadenza, dettaglio, completa, completati, non completati o scaduti; campi: titolo, categoria, durata, data assegnazione, scadenza, stato, data completamento); area referente (catalogo corsi CRUD/disattiva, assegnazioni con filtri dipendente/corso/categoria/stato, assegna, modifica/annulla); riepilogo statistiche per mese e categoria con filtri mese, categoria, dipendente (tabella + grafico opzionale).
- UI: messaggi di errore e conferma, validazioni form, stati visibili, solo funzioni del proprio ruolo.
- Seed: almeno un utente per ruolo, tutti gli stati, casi per filtri, statistiche e autorizzazioni; fornire le credenziali.
- Deploy facoltativo (punti extra): URL con nome e cognome (Render: Name `app-matteo-padesi-academy`).

## Decisioni prese (8/12/2026)
- "Scaduto" è CALCOLATO in lettura: `CASE WHEN stato = 'Assegnato' AND data_scadenza < CURRENT_DATE THEN 'Scaduto' ELSE stato END`. Anche il filtro `stato=Scaduto` usa questa espressione.
- Statistiche: il "mese" è quello di `data_assegnazione`; le assegnazioni annullate NON si contano; percentuale = completamenti / assegnazioni × 100 arrotondata a 2 decimali.
- Annullare = `PUT /:id/annulla` (stato Annullato, resta nello storico); `DELETE /:id` elimina davvero, solo se non Completato.
- Scelte di Claude, confermabili dallo studente: il dipendente può completare anche un corso scaduto (completamento in ritardo); `GET /api/corsi` solo per il referente; filtri con id (`categoriaId`, `corsoId`, `dipendenteId`) e `scadenzaEntro=AAAA-MM-DD`; per il dipendente `dipendenteId` viene ignorato.
- Codici: 403 ruolo sbagliato, 404 risorsa inesistente o di un altro dipendente, 409 conflitti di stato (corso con assegnazioni, corso non attivo, assegnazione già Completato/Annullato).

## Regole di lavoro
Come app-permessi: query parametrizzate, mai `SELECT *`, mai password/hash nei log o nelle risposte; validazione server-side; rotte fisse prima di `/:id`; prove su porte temporanee 3001/5174; non fare commit se non richiesto.
