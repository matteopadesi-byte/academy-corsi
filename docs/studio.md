# Guida di studio – Academy Corsi

Questa guida serve a ripassare il progetto e a prepararsi alle domande sul codice.
Si legge da sola, senza altro materiale.
Per avviare l'app e per le credenziali vedi il `README.md`; per l'elenco delle API vedi `docs/endpoint.md`.

Indice:

1. [Il progetto in breve](#1-il-progetto-in-breve)
2. [Le cartelle](#2-le-cartelle)
3. [Il viaggio di una richiesta](#3-il-viaggio-di-una-richiesta)
4. [I passi, nell'ordine in cui sono stati fatti](#4-i-passi-nellordine-in-cui-sono-stati-fatti)
5. [Dove si trova cosa](#5-dove-si-trova-cosa)
6. [Il database](#6-il-database)
7. [Concetti del backend](#7-concetti-del-backend)
8. [Concetti del frontend](#8-concetti-del-frontend)
9. [Domande probabili all'esame](#9-domande-probabili-allesame)
10. [Prova completa dall'interfaccia](#10-prova-completa-dallinterfaccia)
11. [Cosa non è stato fatto e come si farebbe](#11-cosa-non-è-stato-fatto-e-come-si-farebbe)
12. [Rimettere a posto il database](#12-rimettere-a-posto-il-database)

---

## 1. Il progetto in breve

La traccia: un'Academy aziendale che gestisce i corsi di formazione interni.

- **Referente**:
  - gestisce il catalogo dei corsi: crea, modifica, disattiva, elimina;
  - assegna i corsi ai dipendenti con una scadenza e li può annullare;
  - vede le statistiche.
- **Dipendente**: vede solo i corsi assegnati a lui e li segna come completati.

Tecnologie:

| Parte    | Tecnologia                     | Dove                        |
| -------- | ------------------------------ | --------------------------- |
| Database | PostgreSQL 17 in Docker        | `db/`, `docker-compose.yml` |
| Backend  | Node.js + Express 5 (API REST) | `api/`                      |
| Frontend | React 19 + Vite + React Router | `web/`                      |

Il progetto è nato copiando la struttura di un progetto precedente (app-permessi), poi semplificata e adattata.
Gli stati salvati sono `In corso`, `Completato`, `Annullato`. `Scaduto` invece si calcola.

---

## 2. Le cartelle

```
academy-corsi/
├── docker-compose.yml        avvia Postgres e pgAdmin
├── .env.example              modello per .env (password del database)
├── db/
│   ├── schema.sql            tabelle, vincoli e vista vista_assegnazioni
│   └── seed.sql              dati di prova (utenti, categorie, corsi, assegnazioni)
├── docs/
│   ├── traccia.pdf           la traccia d'esame
│   ├── endpoint.md           tabella delle API, errori, regole sugli stati
│   └── studio.md             questa guida
├── api/
│   ├── server.js             avvia Express e monta le rotte su /api
│   ├── mock/mock.http        prove di tutte le API (REST Client)
│   └── src/
│       ├── config/           env.js (legge .env), db.js (collegamento a Postgres)
│       ├── middlewares/      autenticazione.js (token e ruoli), gestioneErrori.js
│       ├── utils/            ErroreHttp, validazione, token (JWT), password (bcrypt)
│       ├── routes/           URL e permessi di ogni API
│       ├── controllers/      leggono la richiesta e mandano la risposta
│       ├── services/         le regole della traccia (validazioni, 404, 409)
│       └── repositories/     le query SQL
└── web/
    ├── vite.config.js        proxy: le chiamate /api vanno all'API su :3000
    └── src/
        ├── main.jsx, App.jsx elenco delle pagine (rotte)
        ├── api.js            apiGet, apiPost, apiPut, apiDelete (con il token)
        ├── index.css         tutto lo stile
        └── components/       una pagina per file
```

Le pagine del frontend:

| URL                   | File                    | Ruolo      | Cosa fa                                           |
| --------------------- | ----------------------- | ---------- | ------------------------------------------------- |
| `/login`              | `Login.jsx`             | tutti      | accesso, salva token e ruolo                      |
| `/registrazione`      | `Registrazione.jsx`     | tutti      | registrazione con scelta del ruolo                |
| `/`                   | `Home.jsx`              | tutti      | dashboard: le sezioni del proprio ruolo           |
| `/miei-corsi`         | `MieiCorsi.jsx`         | Dipendente | i miei corsi, riepilogo, filtri stato e categoria |
| `/miei-corsi/:id`     | `DettaglioCorso.jsx`    | Dipendente | dettaglio e "Segna come completato"               |
| `/corsi`              | `Corsi.jsx`             | Referente  | catalogo con filtri, disattiva, elimina           |
| `/corsi/nuovo`        | `FormCorso.jsx`         | Referente  | crea un corso                                     |
| `/corsi/:id/modifica` | `FormCorso.jsx`         | Referente  | modifica un corso (stesso form)                   |
| `/assegnazioni`       | `Assegnazioni.jsx`      | Referente  | elenco con 4 filtri, annulla                      |
| `/assegnazioni/nuova` | `NuovaAssegnazione.jsx` | Referente  | assegna un corso con scadenza                     |
| `/statistiche`        | `Statistiche.jsx`       | Referente  | tabella per mese e categoria con filtri           |

Componenti di servizio:

- `Menu.jsx`: il menu in alto, con i link del proprio ruolo.
- `SoloRuolo.jsx`: la guardia delle pagine riservate.
- `NonTrovata.jsx`: la pagina 404.

---

## 3. Il viaggio di una richiesta

Esempio: il dipendente Mario apre il dettaglio di un suo corso e preme **"Segna come completato"**.

1. **Frontend** (`DettaglioCorso.jsx`, funzione `completa`):
   - chiede conferma con `confirm(...)`;
   - poi chiama `apiPut("/assegnazioni-corsi/5/completa", {})`.
2. **`api.js`**:
   - aggiunge l'header `Authorization: Bearer <token>`, con il token preso da `localStorage`;
   - fa la `fetch` su `/api/assegnazioni-corsi/5/completa`.
3. **Vite** (`vite.config.js`): il proxy gira la richiesta all'API su `localhost:3000`.
4. **`server.js`**:
   - `express.json()` legge il corpo;
   - poi la richiesta passa a `routes/index.js`, che la manda ad `assegnazioniRoutes.js` (prefisso `/assegnazioni-corsi`).
5. **`assegnazioniRoutes.js`**:
   - `router.use(autentica)` controlla il token: se manca o non è valido risponde **401**, altrimenti riempie `req.utente = { id, ruolo }`;
   - `router.put("/:id/completa", soloDipendenti, ...)` controlla il ruolo: un referente riceve **403**.
6. **Controller** (`assegnazioniController.completa`): passa `req.utente` e `req.params.id` al service.
7. **Service** (`assegnazioniService.completa`):
   - `trovaConControllo` trasforma l'id in numero (**400** se non è valido);
   - cerca l'assegnazione: se non esiste, o è di un altro dipendente, risponde **404**;
   - chiama il repository: se non ha cambiato nessuna riga, risponde **409** perché l'assegnazione era già Completato o Annullato.
8. **Repository** (`assegnazioniRepository.completa`) esegue:
   ```sql
   UPDATE assegnazioni_corsi
   SET stato = 'Completato', data_completamento = CURRENT_DATE
   WHERE assegnazione_id = $1 AND stato = 'In corso'
   ```
   e restituisce `rowCount`, cioè le righe cambiate.
9. **Database**: i vincoli `CHECK` fanno da rete di sicurezza, per esempio "data di completamento presente solo se Completato".
10. **Risposta**:
    - il service rilegge l'assegnazione dalla vista e la restituisce, il controller la manda come JSON;
    - se in un punto qualunque è stato lanciato un errore, lo prende `gestioneErrori.js` e risponde `{ "errore": "..." }` con il codice giusto.
11. **Frontend**:
    - se va tutto bene, aggiorna lo stato con i dati nuovi e mostra "Corso segnato come completato";
    - se c'è un errore, mostra il messaggio del server in rosso.

> Regola per orientarsi: **i permessi per ruolo sono nelle routes, le regole della traccia (404, 409, validazioni) nei services, l'SQL nei repositories.**

---

## 4. I passi, nell'ordine in cui sono stati fatti

Il metodo: **una funzionalità completa alla volta** (query → rotta → prova in mock.http → pagina), partendo dalla più importante per la griglia.

### Passo 0 – Ossatura (7/12)

- Creata la cartella e copiato da app-permessi ciò che non dipende dalla traccia:
  - `docker-compose.yml` (database `academy`), `.env.example`;
  - nell'API: `server.js`, config, middlewares, utils e tutta la parte utenti (registrazione e login);
  - nel frontend: `main.jsx`, `api.js`, il proxy di Vite, Login, Registrazione, Home, Menu, NonTrovata e un CSS semplice.
- Scelta: **niente tema grafico elaborato**, un'interfaccia semplice con il menu in alto.

### Passo 0b – Database e piano delle API (8/12)

- Scritti `db/schema.sql` (4 tabelle con i vincoli) e `db/seed.sql`:
  - 8 utenti, 5 categorie, 12 corsi, 24 assegnazioni;
  - tutti gli stati e i casi speciali per le prove.
- Scritto `docs/endpoint.md`: la tabella delle API, gli errori e le regole sugli stati.
- Decisioni prese qui:
  - **"Scaduto" si calcola** invece di salvarlo: altrimenti servirebbe qualcosa che ogni notte aggiorni le righe;
  - il dipendente **può completare un corso scaduto** (completamento in ritardo);
  - nelle statistiche **il mese è quello della data di assegnazione**;
  - lo stato "Assegnato" della traccia si chiama **"In corso"** (consiglio del professore; la traccia ammette nomi equivalenti).

### Passo 1 – Stack completo e utenti (9/12)

- Database avviato con Docker (schema e seed partono da soli al primo avvio), API e frontend avviati.
- Creato `routes/index.js`, il "centralino" che dà il prefisso a ogni gruppo di rotte.
- **Semplificato** il codice copiato:
  - tolto il log delle chiamate;
  - l'autenticazione ora ha `soloReferenti` e `soloDipendenti`;
  - `gestioneErrori` trasforma gli errori di dati di Postgres in 400;
  - `validazione.js` ha solo tre funzioni.
- **Registrazione con scelta del ruolo**: un select nel form e il controllo nel backend (il ruolo deve essere Dipendente o Referente).

### Passo 2 – Area del dipendente (9/12)

- Nel database: la vista **`vista_assegnazioni`**.
  - Unisce assegnazione, corso, categoria e dipendente.
  - Calcola lo stato Scaduto.
- In `db.js`: le date restano testo (`setTypeParser(1082)`), così non slittano di un giorno per il fuso orario.
- API:
  - `GET /api/categorie`;
  - `GET /api/assegnazioni-corsi` con i filtri (il dipendente vede solo le sue);
  - `GET /:id` (l'assegnazione di un altro risponde 404);
  - `PUT /:id/completa` (solo dipendente, 409 se non è più In corso).
- Pagine:
  - `MieiCorsi.jsx`: riepilogo completati / da completare / scaduti; filtri in memoria per stato e categoria, compresa l'opzione "Da completare";
  - `DettaglioCorso.jsx`: dettaglio con il pulsante "Segna come completato".

### Passo 3 – Catalogo corsi del referente (9/12)

- API `/api/corsi`, tutta con `soloReferenti`:
  - elenco con i filtri `categoriaId` e `attivo`;
  - dettaglio, crea, modifica, disattiva;
  - elimina: risponde **409** se il corso ha assegnazioni, grazie alla chiave esterna del database.
- Pagine:
  - `Corsi.jsx`: filtri tramite API; Modifica, Disattiva ed Elimina con i messaggi di conferma o errore;
  - `FormCorso.jsx`: **un solo form** per creare e modificare.
- Aggiunta la guardia **`SoloRuolo.jsx`**. Prima un dipendente che scriveva `/corsi` a mano vedeva la pagina vuota; ora vede un messaggio.

### Passo 4 – Assegnazioni del referente (9/12)

- API:
  - `GET /api/utenti/dipendenti`;
  - `POST /api/assegnazioni-corsi`: controlla le date, il corso attivo (409) e che chi riceve sia un dipendente;
  - `PUT /:id/annulla`: 409 se l'assegnazione non è In corso.
- Pagine:
  - `Assegnazioni.jsx`: 4 filtri tramite API, pulsante Annulla solo dove ha senso;
  - `NuovaAssegnazione.jsx`: nel menu ci sono solo i corsi attivi; la data di assegnazione è oggi; la scadenza non può essere precedente.

### Passo 5 – Statistiche (9/12)

- API `GET /api/statistiche/academy?mese=&categoriaId=&dipendenteId=`, solo per il referente.
  - È una sola query con `GROUP BY` mese e categoria.
- Pagina `Statistiche.jsx`: filtri per mese (`input type="month"`), categoria e dipendente; il risultato è una tabella.

### Passo 6 – Rifinitura (9/12)

- **CSS** rifatto e diviso in sezioni:
  - filtri affiancati;
  - stati colorati (In corso blu, Completato verde, Scaduto rosso, Annullato grigio);
  - campo attivo evidenziato;
  - conferme in verde, pulsante Elimina rosso.
- **Home** come dashboard: un riquadro cliccabile per ogni sezione del proprio ruolo.
- **README** con avvio e credenziali; questa guida; commenti nei file rimasti senza; formattazione uniforme con Prettier.

---

## 5. Dove si trova cosa

La griglia valuta 9 funzioni dall'interfaccia. Per ognuna, ecco dove guardare:

| Funzione (griglia)                   | Pagina                                      | API                                             | Regole nel backend                                                       |
| ------------------------------------ | ------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------ |
| Registrazione                        | `Registrazione.jsx`                         | `POST /utenti/register`                         | `utentiService.registra` (validazioni, ruolo, hash, 409 email doppia)    |
| Login e dashboard per ruolo          | `Login.jsx`, `Home.jsx`, `Menu.jsx`         | `POST /utenti/login`, `GET /utenti/me`          | `utentiService.login` (bcrypt, token JWT con id e ruolo)                 |
| Assegnazioni del dipendente + filtri | `MieiCorsi.jsx`                             | `GET /assegnazioni-corsi`                       | `assegnazioniService.elenco` (id del dipendente preso dal token)         |
| Completamento e riepilogo            | `DettaglioCorso.jsx`, `MieiCorsi.jsx`       | `GET /:id`, `PUT /:id/completa`                 | `assegnazioniService.trovaConControllo` (404), `completa` (409)          |
| Catalogo corsi                       | `Corsi.jsx`, `FormCorso.jsx`                | `GET/POST/PUT /corsi`                           | `corsiService.leggiDatiCorso` (validazioni), `crea`, `modifica`          |
| Disattiva ed elimina corso           | `Corsi.jsx`                                 | `PUT /corsi/:id/disattiva`, `DELETE /corsi/:id` | `corsiService.elimina` (errore 23503 → 409)                              |
| Assegna e annulla                    | `NuovaAssegnazione.jsx`, `Assegnazioni.jsx` | `POST /assegnazioni-corsi`, `PUT /:id/annulla`  | `assegnazioniService.crea` (date, corso attivo, dipendente), `annulla`   |
| Elenco assegnazioni con filtri       | `Assegnazioni.jsx`                          | `GET /assegnazioni-corsi?...`                   | `assegnazioniRepository.elenco` (filtri facoltativi)                     |
| Statistiche con filtri               | `Statistiche.jsx`                           | `GET /statistiche/academy?...`                  | `statisticheRepository.academy` (la query), `statisticheService.academy` |

### Dove sono controllate le regole della traccia

| Regola                                                               | Dove                                                                                       | Risposta |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | -------- |
| Senza login niente API (tranne register e login)                     | `autentica` in `middlewares/autenticazione.js`, usato nelle routes                         | 401      |
| Solo il referente gestisce corsi, assegna, annulla, vede statistiche | `soloReferenti` nelle routes (`corsiRoutes`: `router.use(autentica, soloReferenti)`)       | 403      |
| Solo il dipendente completa                                          | `soloDipendenti` in `assegnazioniRoutes`                                                   | 403      |
| Il dipendente vede solo le sue assegnazioni (elenco)                 | `assegnazioniService.elenco`: `dipendenteId = utente.id` se Dipendente                     | –        |
| Il dipendente non apre quelle altrui (dettaglio, completa)           | `assegnazioniService.trovaConControllo`                                                    | 404      |
| Corso con assegnazioni non eliminabile                               | chiave esterna in `schema.sql` + `corsiService.elimina` (codice 23503)                     | 409      |
| Corso non attivo non assegnabile                                     | `assegnazioniService.crea` (`if (!corso.attivo)`)                                          | 409      |
| Completare/annullare solo se In corso                                | `UPDATE ... AND stato = 'In corso'` nel repository + `rowCount === 0` nel service          | 409      |
| Scadenza non prima dell'assegnazione                                 | `assegnazioniService.crea` + `CHECK` in `schema.sql`                                       | 400      |
| Durata > 0, titolo e categoria obbligatori                           | `corsiService.leggiDatiCorso` + `CHECK` in `schema.sql`                                    | 400      |
| Email unica                                                          | `UNIQUE` in `schema.sql` + `utentiService.registra` (codice 23505)                         | 409      |
| Password mai salvata in chiaro né restituita                         | `utils/password.js` (bcrypt); le query non selezionano mai `password_hash` tranne al login | –        |

---

## 6. Il database

File: `db/schema.sql`. Docker lo esegue da solo al primo avvio, insieme a `seed.sql`.

| Tabella              | Colonne principali                                                                   | Vincoli importanti                                                                                                                          |
| -------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `utenti`             | nome, cognome, email, password_hash, ruolo                                           | email `UNIQUE`; ruolo solo `Dipendente` o `Referente`                                                                                       |
| `categorie`          | nome                                                                                 | nome `UNIQUE`                                                                                                                               |
| `corsi`              | titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo                  | `durata_ore > 0`; titolo non vuoto; categoria esistente (FK)                                                                                |
| `assegnazioni_corsi` | corso_id, dipendente_id, data_assegnazione, data_scadenza, stato, data_completamento | stato solo `In corso`/`Completato`/`Annullato`; scadenza e completamento ≥ assegnazione; completamento presente **se e solo se** Completato |

Le scelte da saper spiegare:

- **Perché una tabella `categorie`** e non un testo nel corso: serve ai filtri e alle statistiche, e così non ci sono nomi scritti in modi diversi.
- **`corso_id` senza `ON DELETE`**:
  - se un corso ha assegnazioni, il database rifiuta il `DELETE` con il codice di errore 23503 (chiave esterna);
  - il service lo trasforma in 409.
  - La regola è garantita dal database, non da un controllo che si potrebbe dimenticare.
- **`CHECK ((stato = 'Completato') = (data_completamento IS NOT NULL))`**:
  - confronta due vero/falso: devono essere uguali;
  - quindi una data di completamento senza stato Completato è impossibile, e anche il contrario.
- **La vista `vista_assegnazioni`**:
  - è una query salvata che si usa come una tabella;
  - unisce i dati (titolo del corso, nome della categoria, nome del dipendente);
  - calcola lo stato:
    ```sql
    CASE WHEN a.stato = 'In corso' AND a.data_scadenza < CURRENT_DATE
         THEN 'Scaduto' ELSE a.stato END AS stato
    ```
  - Così il filtro `stato=Scaduto` e le statistiche usano lo stato calcolato senza ripetere la formula.
- **`GENERATED ALWAYS AS IDENTITY`**: l'id lo assegna il database (1, 2, 3...).

I dati di prova (`db/seed.sql`):

- tutti gli utenti hanno la password `Password123!`;
- **mario.rossi** ha un'assegnazione per ogni stato: le assegnazioni 5 e 16 In corso, 20 Scaduto, 9 e 14 Completato, 22 Annullato;
- **elena.marino** non ha assegnazioni;
- "Gestione del tempo" è non attivo ma ha assegnazioni (eliminarlo dà 409);
- "Public speaking" ed "Excel base (edizione 2025)" non hanno assegnazioni e si possono eliminare.

> Attenzione: "Scaduto" dipende dalla data di oggi. Col passare dei giorni altre assegnazioni In corso del seed diventano scadute, e i conteggi cambiano.

---

## 7. Concetti del backend

- **Struttura a strati**:
  - le _routes_ dicono quale URL, con quali permessi e quale funzione;
  - i _controllers_ leggono `req` e mandano `res`, senza regole;
  - i _services_ contengono le regole e lanciano gli errori;
  - i _repositories_ contengono solo SQL.
  - Così ogni cosa si trova in un posto preciso.
- **`ErroreHttp`**:
  - un service scrive `throw new ErroreHttp(409, "messaggio")`;
  - Express 5 manda da solo gli errori delle funzioni `async` a `gestioneErrori`, che risponde con quel codice.
  - Per questo nei controller non c'è nessun `try/catch`.
- **`gestioneErrori.js`**:
  - un middleware con **4 parametri** `(err, req, res, next)`: Express lo riconosce come gestore degli errori proprio dal numero;
  - trasforma anche gli errori di vincolo di Postgres (CHECK, NOT NULL, date non valide) in 400 "Dati non validi";
  - un errore inatteso diventa 500 e viene stampato nel terminale.
- **Query parametrizzate** (`$1, $2`):
  - i valori viaggiano separati dal testo della query, quindi niente SQL injection;
  - nelle query non c'è mai `SELECT *`: si elencano le colonne, così l'hash della password non esce per sbaglio.
- **Filtri facoltativi**:
  - `WHERE ($1::int IS NULL OR categoria_id = $1)`: se il filtro non c'è, si passa `null` e la condizione è sempre vera;
  - così una sola query va bene per tutte le combinazioni di filtri;
  - il `::int` dice a Postgres il tipo del parametro quando è `null`.
- **`UPDATE ... WHERE id = $1 AND stato = 'In corso'`** + `rowCount`:
  - il controllo dello stato e la modifica avvengono in un colpo solo;
  - se `rowCount` è 0, l'assegnazione era già Completato o Annullato e il service risponde 409.
- **JWT**:
  - al login il server firma un token con l'id (`sub`) e il ruolo;
  - il frontend lo rimanda in ogni richiesta (`Authorization: Bearer ...`);
  - `autentica` lo verifica con la chiave segreta `JWT_SECRET`: chi cambia il ruolo nel token rompe la firma;
  - il token scade dopo 1 ora (`JWT_EXPIRES_IN`).
- **bcrypt**:
  - la password si salva come hash, un'impronta che non si può invertire;
  - al login `bcrypt.compare` confronta la password scritta con l'hash;
  - "Credenziali non valide" è lo stesso messaggio per email inesistente e per password sbagliata, così non si scopre quali email sono registrate.
- **`leggiId`**: `req.params.id` è sempre testo; `/api/corsi/abc` risponde 400 invece di arrivare al database.
- **Statistiche** (`statisticheRepository.academy`):
  - `to_char(data_assegnazione, 'YYYY-MM')` trasforma la data nel mese;
  - `count(*) FILTER (WHERE stato = 'Completato')` conta solo le completate;
  - `round(... * 100.0 / count(*), 2)` calcola la percentuale; il `100.0` evita la divisione tra interi;
  - `WHERE stato <> 'Annullato'` esclude le annullate;
  - gli alias tra virgolette (`"numeroAssegnazioni"`) tengono le maiuscole, come nella risposta d'esempio della traccia.
- **`pg.types.setTypeParser(1082, ...)`** in `db.js`:
  - senza questa riga una `DATE` diventa un oggetto `Date` di JavaScript a mezzanotte;
  - per il fuso orario il JSON potrebbe mostrare il giorno prima;
  - così invece resta il testo `"2026-09-30"`.

---

## 8. Concetti del frontend

- **`useState`**: un valore che, quando cambia, fa ridisegnare la pagina (l'elenco, i filtri, i messaggi).
- **`useEffect(() => {...}, [dipendenze])`**:
  - esegue il codice all'apertura della pagina e di nuovo quando cambia una dipendenza;
  - nelle pagine con i filtri tramite API, le dipendenze sono i filtri: cambiare un filtro ricarica l'elenco;
  - la funzione `async` si scrive _dentro_ l'effetto e si chiama subito, perché l'effetto stesso non può essere `async`.
- **Input controllati**:
  - `value={titolo}` più `onChange={(e) => setTitolo(e.target.value)}`;
  - per le caselle di spunta si usano `checked` ed `e.target.checked`.
- **Due modi di filtrare**:
  - **in memoria** (`MieiCorsi.jsx`): si caricano tutte le assegnazioni del dipendente una volta e si filtrano con `.filter(...)`. Va bene perché sono poche, e il riepilogo va contato su tutte, non solo su quelle filtrate.
  - **tramite API** (`Corsi.jsx`, `Assegnazioni.jsx`, `Statistiche.jsx`): si costruisce l'URL con i filtri scelti (es. `/assegnazioni-corsi?stato=Scaduto&corsoId=3`) e il database filtra.
  - `encodeURIComponent("In corso")` diventa `In%20corso`: lo spazio non può stare in un URL.
- **`.map` e `key`**: ogni riga di una tabella ha un `key` unico (l'id), che serve a React per riconoscerla.
- **Visualizzazione condizionale**:
  - `{errore && <p role="alert">{errore}</p>}` mostra il messaggio solo se c'è;
  - `lista.length === 0` invece di `!lista.length` evita che React scriva "0" sulla pagina.
- **Aggiornare l'elenco senza ricaricarlo**:
  - dopo "Disattiva": `corsi.map(...)` con `{ ...corso, attivo: false }`, cioè una copia del corso con un campo cambiato;
  - dopo "Elimina": `corsi.filter(...)` tiene tutti tranne quello eliminato.
- **React Router**:
  - `Link` e `NavLink` per i link; `NavLink` evidenzia la pagina corrente;
  - `useNavigate` per cambiare pagina dal codice;
  - `useParams` per leggere `:id` dall'URL.
- **`FormCorso.jsx` per creare e modificare**: se nell'URL c'è un `id`, carica il corso, riempie i campi e al salvataggio fa `PUT`; altrimenti fa `POST`.
- **Token e ruolo in `localStorage`**: li salva il login e li toglie "Esci". Il ruolo serve solo al menu e a `SoloRuolo`.
- **`SoloRuolo.jsx`**:
  - senza token rimanda al login;
  - con il ruolo sbagliato mostra un messaggio;
  - **è solo una comodità**: il ruolo in `localStorage` si può cambiare a mano dal browser, ma il backend risponde comunque 403, perché il ruolo vero è nel token firmato.
- **Validazione del browser**: `required`, `min="1"`, `min={dataAssegnazione}` sulla scadenza. Aiutano l'utente, ma il controllo che conta è nel backend.
- **Proxy di Vite**: il frontend chiama `/api/...` sulla sua stessa porta (5173) e Vite gira la richiesta all'API (3000). Così non serve configurare CORS.

---

## 9. Domande probabili all'esame

**Dove controlli che un dipendente veda solo le sue assegnazioni?**

- Nell'elenco: in `assegnazioniService.elenco`. Se l'utente è Dipendente, `dipendenteId` è preso dal token (`utente.id`) e il parametro dell'URL viene ignorato.
- Nel dettaglio e in "completa": in `trovaConControllo`, che risponde 404 se l'assegnazione è di un altro.

**Perché 404 e non 403 per l'assegnazione di un altro?**

- Con 403 il dipendente scoprirebbe che quell'assegnazione esiste.
- Con 404, per lui, semplicemente non esiste. Lo chiede anche la traccia.

**Come impedisci di eliminare un corso con assegnazioni?**

- La chiave esterna `assegnazioni_corsi.corso_id` non ha `ON DELETE`: Postgres rifiuta il `DELETE` con il codice 23503.
- `corsiService.elimina` intercetta quel codice e risponde 409 con il messaggio "puoi solo disattivarlo".

**E se il corso non ha assegnazioni ma non esiste?** `rowCount` è 0, quindi 404.

**Dove controlli che non si assegni un corso non attivo?** In `assegnazioniService.crea`: si legge il corso con `corsiRepository.trovaPerId`; se `!corso.attivo` risponde 409. In più il form mostra solo i corsi attivi (`/corsi?attivo=true`).

**Come funziona lo stato Scaduto?**

- Non è salvato: lo calcola la vista `vista_assegnazioni`. È `In corso` con la scadenza passata.
- Così non serve un processo che ogni giorno aggiorni le righe, e il dato è sempre giusto.
- Un'assegnazione scaduta si può ancora completare o annullare, perché nel database è ancora `In corso`.

**Perché `UPDATE ... AND stato = 'In corso'` invece di leggere lo stato e poi aggiornare?**

- Controllo e modifica avvengono in una sola istruzione: due richieste quasi contemporanee non possono completare due volte la stessa assegnazione.
- `rowCount === 0` dice che non era più In corso: 409.

**Dove sono i permessi per ruolo?** Nelle routes:

- `router.use(autentica, soloReferenti)` in `corsiRoutes.js`;
- `soloDipendenti` su `/completa`, `soloReferenti` su POST e `/annulla` in `assegnazioniRoutes.js`.

`richiediRuolo(ruolo)` in `autenticazione.js` crea il middleware che confronta `req.utente.ruolo`.

**Da dove viene `req.utente`?** Da `autentica`: verifica il token JWT e mette in `req.utente` l'id (`sub`) e il ruolo contenuti nel token.

**Il ruolo scelto alla registrazione va bene?**

- Per la prova sì: la griglia lo accetta.
- In un'app reale no: chiunque potrebbe registrarsi come referente e vedere tutto. I referenti li creerebbe un amministratore, oppure si registrerebbero tutti come Dipendente e un amministratore cambierebbe il ruolo.

**Basta nascondere i link nel menu?** No. Menu e `SoloRuolo` sono solo comodità; la sicurezza vera sono i 401/403 del backend, controllati su ogni API.

**Come eviti la SQL injection?** Con le query parametrizzate (`$1`): i valori non entrano mai nel testo della query. Le uniche parti inserite con `${...}` sono costanti scritte da noi (`COLONNE`, `SELECT_CORSI`).

**Come sono salvate le password?** Come hash bcrypt (costo 12) in `password_hash`. Nessuna risposta e nessun log contiene la password o l'hash: le query selezionano `password_hash` solo al login.

**Dove sono le validazioni del corso?** In `corsiService.leggiDatiCorso`: titolo non vuoto, categoria intera, durata intera > 0. Se la categoria non esiste, l'errore 23503 diventa 400. I `CHECK` del database fanno da rete.

**Come si calcola la percentuale delle statistiche?**

- Completate / assegnazioni × 100, arrotondata a 2 decimali, per mese di assegnazione e categoria.
- Le annullate non si contano: un corso annullato non doveva più essere fatto, e contarlo abbasserebbe la percentuale ingiustamente.

**Perché `count(*) FILTER (...)`?** Conta solo le righe che rispettano la condizione, dentro lo stesso gruppo: in una sola query si ottengono il totale e le completate.

**Cosa succede se il token scade?**

- `autentica` risponde 401.
- La Home, alla risposta 401 di `/utenti/me`, cancella token e ruolo e rimanda al login.
- Nelle altre pagine compare il messaggio "Token non valido o scaduto".

**Dove si vede la gestione degli errori nel frontend?**

- `api.js` (`leggiRisposta`): se la risposta non è `ok`, lancia un `Error` con il messaggio del server e il codice in `errore.stato`.
- Le pagine lo prendono nel `catch` e lo mostrano in `<p role="alert">`.

**Perché `return await` in `corsiService.crea`?** Senza `await`, l'errore del database arriverebbe dopo l'uscita dal `try` e il `catch` non lo prenderebbe.

**Perché le date sono testo?** Per `setTypeParser(1082)` in `db.js`, così non slittano col fuso orario. Due date `AAAA-MM-GG` si confrontano anche come testo: `"2026-10-01" < "2026-10-15"`.

---

## 10. Prova completa dall'interfaccia

È la stessa prova che fa il professore: la griglia vale 90 punti su 159. I numeri sono quelli del seed, con la data di oggi 9/12/2026.

1. **Registrazione** (`/registrazione`):
   - creare un utente: compare il messaggio e si va al login;
   - riprovare con la stessa email: "Email già registrata";
   - password corta: errore.
2. **Login e dashboard**:
   - `laura.bianchi@azienda.example`: la Home mostra Catalogo corsi, Assegnazioni, Statistiche;
   - `mario.rossi@azienda.example`: solo "I miei corsi";
   - password sbagliata: "Credenziali non valide".
3. **I miei corsi** (mario):
   - 6 righe, con il riepilogo completati / da completare / scaduti;
   - provare il filtro per stato (anche "Da completare") e per categoria.
4. **Completamento**:
   - aprire un corso In corso e premere "Segna come completato": lo stato diventa Completato con la data di oggi, e il riepilogo cambia;
   - su un corso Completato o Annullato il pulsante non c'è.
5. **Catalogo** (laura):
   - 12 corsi; filtri per categoria e per stato;
   - "Nuovo corso": provare la durata 0 (il browser blocca) e poi crearlo;
   - "Modifica": cambiare titolo e categoria.
6. **Disattiva ed elimina**:
   - "Disattiva" su un corso attivo: diventa Non attivo;
   - "Elimina" su "Gestione del tempo": messaggio 409 "ha delle assegnazioni...";
   - "Elimina" su "Public speaking": eliminato. Per riaverlo bisogna ripartire da zero con il database (sezione 12).
7. **Assegna e annulla**:
   - "Nuova assegnazione": nel menu compaiono solo i corsi attivi; la scadenza non può essere prima dell'assegnazione; dopo il salvataggio la nuova riga è In corso;
   - "Annulla" su quella riga: diventa Annullato e il pulsante sparisce.
8. **Filtri delle assegnazioni**: dipendente mario → 6 righe; stato Scaduto → 4 righe; poi provare corso e categoria.
9. **Statistiche**: mese 2026-09, categoria Sicurezza → 4 assegnazioni, 3 completate, 75%; poi provare il filtro per dipendente.

Poi rimettere a posto i dati (sezione 12).

---

## 11. Cosa non è stato fatto e come si farebbe

| Mancante                                        | Peso nella griglia                              | Come si farebbe                                                                                                    |
| ----------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Deploy                                          | 3 punti (infrastruttura)                        | Database su Neon (eseguire `schema.sql` e `seed.sql`), servizio web su Render con Name `app-matteo-padesi-academy` |
| Modifica di un'assegnazione (`PUT /:id`)        | la traccia la cita; la griglia valuta "annulla" | vedi sotto                                                                                                         |
| Eliminazione di un'assegnazione (`DELETE /:id`) | extra                                           | come `corsiService.elimina`, con `DELETE ... WHERE assegnazione_id = $1 AND stato <> 'Completato'`                 |
| Filtro "scadenza entro" per il dipendente       | la traccia cita il filtro per scadenza          | un campo data in `MieiCorsi.jsx` e nel filtro `assegnazione.data_scadenza <= filtroScadenza`                       |
| Grafico nelle statistiche                       | opzionale                                       | barre fatte con dei `div` larghi quanto la percentuale                                                             |
| Date nel formato italiano                       | qualità dell'interfaccia                        | una funzione che trasforma `"2026-09-30"` in `"30/09/2026"`                                                        |

**Modifica di un'assegnazione, i passi:**

1. In `assegnazioniRoutes.js`: `router.put("/:id", soloReferenti, assegnazioniController.modifica);`.
2. Nel controller: `res.json(await assegnazioniService.modifica(req.utente, req.params.id, req.body ?? {}))`.
3. Nel service:
   - `trovaConControllo` (404);
   - le stesse validazioni di `crea`: date, corso attivo, destinatario Dipendente;
   - poi il repository; se `rowCount === 0`, risponde 409.
4. Nel repository:
   ```sql
   UPDATE assegnazioni_corsi
   SET corso_id = $2, dipendente_id = $3, data_assegnazione = $4, data_scadenza = $5
   WHERE assegnazione_id = $1 AND stato = 'In corso'
   ```
5. Nel frontend: un form come `NuovaAssegnazione.jsx`, riempito con i dati attuali (come fa `FormCorso.jsx` in modifica), e un link "Modifica" nelle righe In corso di `Assegnazioni.jsx`.

**Deploy, in sintesi:** `server.js` è già pronto a servire anche il frontend compilato (`web/dist`).

- Comando di build su Render: `cd web && npm install && npm run build && cd ../api && npm install`.
- Comando di avvio: `cd api && npm start`.
- Variabili d'ambiente: `DATABASE_URL` (quella di Neon) e `JWT_SECRET`. `PORT` la imposta Render da solo.

---

## 12. Rimettere a posto il database

Dopo le prove, dal Query Tool di pgAdmin (http://localhost:5050):

```sql
-- l'utente registrato da mock.http
DELETE FROM utenti WHERE email = 'prova.test@azienda.example';
-- un'assegnazione completata per prova (es. la 5 di mario)
UPDATE assegnazioni_corsi SET stato = 'In corso', data_completamento = NULL WHERE assegnazione_id = 5;
-- le assegnazioni di prova a elena
DELETE FROM assegnazioni_corsi WHERE dipendente_id = 8;
```

Oppure si riparte da zero, cancellando anche i dati e ricaricando schema e seed:

```
docker compose down -v
docker compose up -d
```
