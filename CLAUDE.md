# CLAUDE.md – academy-corsi

Simulazione d'esame ITS (prova "fake" di allenamento): **Academy aziendale, gestione di percorsi formativi interni**.
Rispondi sempre in **italiano**. Traccia completa: `docs/traccia.pdf` (leggila prima di tutto).
Preferenze dello studente, file riusabili e ordine dei lavori: `docs/guida-riuso.md` (leggila).
Progetto di riferimento già completo, da cui copiare e adattare: `../app-permessi` (stessa architettura).

## Stato attuale (7/12/2026)
- Creata la cartella e copiata l'ossatura generica da app-permessi (git init fatto, nessun commit).
- Copiati: docker-compose (db `academy`), .env.example, api (server.js, config, middlewares, utils, tutto "utenti"), web (main, api.js, vite.config con proxy, e dalla versione SENZA tema 3DS di app-permessi, commit 868a679: index.css semplice, Menu, Home, Login, Registrazione, NonTrovata; App.jsx ridotto a queste pagine).
- UI: NIENTE tema 3DS (scelta dello studente): stile semplice con menu in alto, come app-permessi al commit 868a679.
- DA FARE: `.env` in root e in api (copiare gli .env.example e compilarli), `npm install` in api e web, db/schema.sql, db/seed.sql, `api/src/routes/index.js` (da creare: monta utenti e le nuove risorse), entità corsi/assegnazioni/categorie/statistiche, endpoint elenco dipendenti per il referente, README con credenziali di test, mock.http.
- Da adattare nei file copiati: ruolo `Responsabile` -> `Referente` (middleware `soloResponsabili`, Menu, Home, testi). Login salva token e ruolo in localStorage (il ruolo serve al Menu).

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

## Decisioni aperte da chiarire con lo studente
- "Scaduto": stato salvato o calcolato (data_scadenza < oggi e non completato)? Proposta: calcolato in lettura.
- Il "mese" delle statistiche: mese di data_assegnazione (proposta) o di scadenza.
- Annullare = PUT /annulla (stato Annullato); DELETE solo se proprio serve.

## Regole di lavoro
Come app-permessi: query parametrizzate, mai `SELECT *`, mai password/hash nei log o nelle risposte; validazione server-side; rotte fisse prima di `/:id`; prove su porte temporanee 3001/5174; non fare commit se non richiesto.
