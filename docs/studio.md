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
│   ├── schema.sql            tabelle, vincoli e vista assignments_view
│   └── seed.sql              dati di prova (utenti, categorie, corsi, assegnazioni)
├── docs/
│   ├── traccia.pdf           la traccia d'esame
│   ├── endpoint.md           tabella delle API, errori, regole sugli stati
│   └── studio.md             questa guida
├── api/
│   ├── server.js             avvia Express e monta un file di routes per ogni argomento
│   ├── mock/mock.http        prove di tutte le API (REST Client)
│   └── src/
│       ├── config.js         legge il .env e apre il collegamento a Postgres (pool)
│       ├── middlewares.js    authenticate (token), onlyManagers/onlyEmployees, errorHandler
│       ├── utils.js          HttpError, controlli su id e testi, password (bcrypt), token (JWT)
│       └── routes/           un file per argomento, con permessi, controlli e query
│           ├── users.js         register, login, me, dipendenti
│           ├── categories.js      elenco delle categorie
│           ├── courses.js          catalogo: elenco, crea, modifica, disattiva, elimina
│           ├── assignments.js   elenco, dettaglio, completa, assegna, annulla
│           └── statistics.js    riepilogo per mese e categoria
└── web/
    ├── vite.config.js        proxy: le chiamate /api vanno all'API su :3000
    └── src/
        ├── main.jsx, App.jsx elenco delle pagine (rotte)
        ├── api.js            apiGet, apiPost, apiPut, apiDelete (con il token)
        ├── index.css         tutto lo stile
        └── components/       una pagina per file
```

Le pagine del frontend:

| URL                 | File                | Ruolo      | Cosa fa                                           |
| ------------------- | ------------------- | ---------- | ------------------------------------------------- |
| `/login`            | `Login.jsx`         | tutti      | accesso, salva token e ruolo                      |
| `/register`         | `Register.jsx`      | tutti      | registrazione con scelta del ruolo                |
| `/`                 | `Home.jsx`          | tutti      | dashboard: le sezioni del proprio ruolo           |
| `/my-courses`       | `MyCourses.jsx`     | Dipendente | i miei corsi, riepilogo, filtri stato e categoria |
| `/my-courses/:id`   | `CourseDetail.jsx`  | Dipendente | dettaglio e "Segna come completato"               |
| `/courses`          | `Courses.jsx`       | Referente  | catalogo con filtri, disattiva, elimina           |
| `/courses/new`      | `CourseForm.jsx`    | Referente  | crea un corso                                     |
| `/courses/:id/edit` | `CourseForm.jsx`    | Referente  | modifica un corso (stesso form)                   |
| `/assignments`      | `Assignments.jsx`   | Referente  | elenco con 4 filtri, annulla                      |
| `/assignments/new`  | `NewAssignment.jsx` | Referente  | assegna un corso con scadenza                     |
| `/statistics`       | `Statistics.jsx`    | Referente  | tabella per mese e categoria con filtri           |

Componenti di servizio:

- `Menu.jsx`: il menu in alto, con i link del proprio ruolo.
- `RequireRole.jsx`: la guardia delle pagine riservate.
- `NotFound.jsx`: la pagina 404.

---

## 3. Il viaggio di una richiesta

Esempio: il dipendente Mario apre il dettaglio di un suo corso e preme **"Segna come completato"**.

1. **Frontend** (`CourseDetail.jsx`, funzione `complete`):
   - chiede conferma con `confirm(...)`;
   - poi chiama `apiPut("/course-assignments/5/complete", {})`.
2. **`api.js`**:
   - aggiunge l'header `Authorization: Bearer <token>`, con il token preso da `localStorage`;
   - fa la `fetch` su `/api/course-assignments/5/complete`.
3. **Vite** (`vite.config.js`): il proxy gira la richiesta all'API su `localhost:3000`.
4. **`server.js`**:
   - `express.json()` legge il corpo;
   - `app.use("/api/course-assignments", assignments)` manda la richiesta a `src/routes/assignments.js`.
5. **`routes/assignments.js`**, i permessi:
   - `router.use(authenticate)` in cima al file controlla il token: se manca o non è valido risponde **401**, altrimenti riempie `req.user = { id, role }`;
   - `router.put("/:id/complete", onlyEmployees, ...)` controlla il ruolo: un referente riceve **403**.
6. **La rotta `/:id/complete`, i controlli:**
   - `findAllowed` trasforma l'id in numero (**400** se non è valido);
   - cerca l'assegnazione: se non esiste, o è di un altro dipendente, risponde **404**.
7. **La rotta, la query:**
   ```sql
   UPDATE course_assignments
   SET status = 'Completato', completed_date = CURRENT_DATE
   WHERE assignment_id = $1 AND status = 'In corso'
   ```
   Se `rowCount` (le righe cambiate) è 0, risponde **409**: l'assegnazione era già Completato o Annullato.
8. **Database**: i vincoli `CHECK` fanno da rete di sicurezza, per esempio "data di completamento presente solo se Completato".
9. **Risposta**:
   - la rotta rilegge l'assegnazione dalla vista (`getAssignment`) e la manda come JSON;
   - se in un punto qualunque è stato lanciato un errore, lo prende `errorHandler` (in `middlewares.js`) e risponde `{ "error": "..." }` con il codice giusto.
10. **Frontend**:
    - se va tutto bene, aggiorna lo stato con i dati nuovi e mostra "Corso segnato come completato";
    - se c'è un errore, mostra il messaggio del server in rosso.

> Regola per orientarsi: **dall'URL al file.** `/api/courses/...` è in `routes/courses.js`, `/api/course-assignments/...` in `routes/assignments.js`, e così via. Dentro il file si cerca `router.metodo("percorso"`: lì ci sono permessi, controlli e query di quella API.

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
- Creato `routes/index.js`, il "centralino" che dà il prefisso a ogni gruppo di rotte (tolto nel passo 7).
- **Semplificato** il codice copiato:
  - tolto il log delle chiamate;
  - l'autenticazione ora ha `onlyManagers` e `onlyEmployees`;
  - `errorHandler` trasforma gli errori di dati di Postgres in 400;
  - le funzioni di validazione sono solo tre (oggi in `utils.js`).
- **Registrazione con scelta del ruolo**: un select nel form e il controllo nel backend (il ruolo deve essere Dipendente o Referente).

### Passo 2 – Area del dipendente (9/12)

- Nel database: la vista **`assignments_view`**.
  - Unisce assegnazione, corso, categoria e dipendente.
  - Calcola lo stato Scaduto.
- Nel collegamento al database (oggi `config.js`): le date restano testo (`setTypeParser(1082)`), così non slittano di un giorno per il fuso orario.
- API:
  - `GET /api/categories`;
  - `GET /api/course-assignments` con i filtri (il dipendente vede solo le sue);
  - `GET /:id` (l'assegnazione di un altro risponde 404);
  - `PUT /:id/complete` (solo dipendente, 409 se non è più In corso).
- Pagine:
  - `MyCourses.jsx`: riepilogo completati / da completare / scaduti; filtri in memoria per stato e categoria, compresa l'opzione "Da completare";
  - `CourseDetail.jsx`: dettaglio con il pulsante "Segna come completato".

### Passo 3 – Catalogo corsi del referente (9/12)

- API `/api/courses`, tutta con `onlyManagers`:
  - elenco con i filtri `categoryId` e `active`;
  - dettaglio, crea, modifica, disattiva;
  - elimina: risponde **409** se il corso ha assegnazioni, grazie alla chiave esterna del database.
- Pagine:
  - `Courses.jsx`: filtri tramite API; Modifica, Disattiva ed Elimina con i messaggi di conferma o errore;
  - `CourseForm.jsx`: **un solo form** per creare e modificare.
- Aggiunta la guardia **`RequireRole.jsx`**. Prima un dipendente che scriveva `/courses` a mano vedeva la pagina vuota; ora vede un messaggio.

### Passo 4 – Assegnazioni del referente (9/12)

- API:
  - `GET /api/users/employees`;
  - `POST /api/course-assignments`: controlla le date, il corso attivo (409) e che chi riceve sia un dipendente;
  - `PUT /:id/cancel`: 409 se l'assegnazione non è In corso.
- Pagine:
  - `Assignments.jsx`: 4 filtri tramite API, pulsante Annulla solo dove ha senso;
  - `NewAssignment.jsx`: nel menu ci sono solo i corsi attivi; la data di assegnazione è oggi; la scadenza non può essere precedente.

### Passo 5 – Statistiche (9/12)

- API `GET /api/statistics/academy?month=&categoryId=&employeeId=`, solo per il referente.
  - È una sola query con `GROUP BY` mese e categoria.
- Pagina `Statistics.jsx`: filtri per mese (`input type="month"`), categoria e dipendente; il risultato è una tabella.

### Passo 6 – Rifinitura (9/12)

- **CSS** rifatto e diviso in sezioni:
  - filtri affiancati;
  - stati colorati (In corso blu, Completato verde, Scaduto rosso, Annullato grigio);
  - campo attivo evidenziato;
  - conferme in verde, pulsante Elimina rosso.
- **Home** come dashboard: un riquadro cliccabile per ogni sezione del proprio ruolo.
- **README** con avvio e credenziali; questa guida; commenti nei file rimasti senza; formattazione uniforme con Prettier.

### Passo 7 – Backend semplificato e ritocchi (14/12)

- **Backend riorganizzato su consiglio del professore**: da 26 file in 7 cartelle a 9 file.
  - Prima ogni API era divisa in 4 file: routes, controller, service, repository.
  - Ora ogni argomento ha **un solo file** in `routes/`, con permessi, controlli e query insieme.
  - `config/`, `middlewares/` e `utils/` sono diventati tre file singoli (`config.js`, `middlewares.js`, `utils.js`).
  - `routes/index.js` è stato tolto: le rotte si montano direttamente in `server.js`.
  - Ogni file è diviso in **sezioni commentate** (`// ===== ... =====`), così si vede subito come è organizzato.
  - Il comportamento è identico: prima e dopo sono state confrontate le risposte di 96 prove sulle API.
- **Ritocchi all'interfaccia**:
  - se l'API è spenta compare "Server non raggiungibile, riprova tra poco" invece di un errore tecnico (`api.js`);
  - nelle pagine con i filtri tramite API, un messaggio d'errore sparisce quando i dati arrivano di nuovo;
  - in registrazione il browser controlla già la lunghezza minima della password (`minLength={8}`).

### Passo 8 – Nomi del codice in inglese (14/12)

- **Regola: il codice è in inglese, l'app resta in italiano.**
- In inglese:
  - tabelle e colonne (`users`, `courses`, `course_assignments`, `due_date`...) e la vista `assignments_view`;
  - URL delle API (`/api/courses`, `/api/course-assignments`, `/:id/complete`...), filtri (`categoryId`, `status`...) e campi JSON;
  - funzioni, variabili, file e componenti (`authenticate`, `onlyManagers`, `MyCourses.jsx`...);
  - percorsi delle pagine (`/my-courses`, `/courses/new`...) e classi CSS.
- In italiano:
  - tutti i testi che vede l'utente (pulsanti, titoli, messaggi d'errore);
  - i valori dei dati: stati (`In corso`, `Completato`, `Scaduto`, `Annullato`), ruoli (`Dipendente`, `Referente`), titoli dei corsi, nomi delle categorie;
  - i commenti nel codice.
- La tabella "Corrispondenza con i nomi della traccia" in `docs/endpoint.md` collega i nomi della traccia (es. `/api/assegnazioni-corsi`) a quelli usati qui.
- Dopo il cambio il database va ricreato (`docker compose down -v` e `docker compose up -d`) e nel browser bisogna uscire e rientrare: la chiave salvata in `localStorage` ora si chiama `role`.

---

## 5. Dove si trova cosa

La griglia valuta 9 funzioni dall'interfaccia. Per ognuna, ecco dove guardare:

| Funzione (griglia)                   | Pagina                                 | API                                                  | Regole nel backend (`api/src/routes/`)                                     |
| ------------------------------------ | -------------------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------- |
| Registrazione                        | `Register.jsx`                         | `POST /users/register`                               | `users.js`, rotta `/register` (validazioni, ruolo, hash, 409 email doppia) |
| Login e dashboard per ruolo          | `Login.jsx`, `Home.jsx`, `Menu.jsx`    | `POST /users/login`, `GET /users/me`                 | `users.js`, rotte `/login` (bcrypt, token con id e ruolo) e `/me`          |
| Assegnazioni del dipendente + filtri | `MyCourses.jsx`                        | `GET /course-assignments`                            | `assignments.js`, `router.get("/")` (id del dipendente preso dal token)    |
| Completamento e riepilogo            | `CourseDetail.jsx`, `MyCourses.jsx`    | `GET /:id`, `PUT /:id/complete`                      | `assignments.js`: `findAllowed` (404), rotta `/:id/complete` (409)         |
| Catalogo corsi                       | `Courses.jsx`, `CourseForm.jsx`        | `GET/POST/PUT /courses`                              | `courses.js`: `parseCourse` (validazioni), rotte POST e PUT                |
| Disattiva ed elimina corso           | `Courses.jsx`                          | `PUT /courses/:id/deactivate`, `DELETE /courses/:id` | `courses.js`, rotta DELETE (errore 23503 → 409)                            |
| Assegna e annulla                    | `NewAssignment.jsx`, `Assignments.jsx` | `POST /course-assignments`, `PUT /:id/cancel`        | `assignments.js`, rotte POST (date, corso attivo, dipendente) e `/cancel`  |
| Elenco assegnazioni con filtri       | `Assignments.jsx`                      | `GET /course-assignments?...`                        | `assignments.js`, `router.get("/")` (filtri facoltativi nella query)       |
| Statistiche con filtri               | `Statistics.jsx`                       | `GET /statistics/academy?...`                        | `statistics.js` (controllo del mese e query con `GROUP BY`)                |

### Dove sono controllate le regole della traccia

| Regola                                                               | Dove                                                                                                | Risposta |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | -------- |
| Senza login niente API (tranne register e login)                     | `authenticate` in `middlewares.js`, messo nei file di routes                                        | 401      |
| Solo il referente gestisce corsi, assegna, annulla, vede statistiche | `onlyManagers` (in `courses.js` per tutto il file: `router.use(authenticate, onlyManagers)`)        | 403      |
| Solo il dipendente completa                                          | `onlyEmployees` sulla rotta `/:id/complete` di `assignments.js`                                     | 403      |
| Il dipendente vede solo le sue assegnazioni (elenco)                 | `assignments.js`, `router.get("/")`: `employeeId = req.user.id` se Dipendente                       | –        |
| Il dipendente non apre quelle altrui (dettaglio, completa)           | `assignments.js`, funzione `findAllowed`                                                            | 404      |
| Corso con assegnazioni non eliminabile                               | chiave esterna in `schema.sql` + rotta DELETE di `courses.js` (codice 23503)                        | 409      |
| Corso non attivo non assegnabile                                     | `assignments.js`, rotta POST (`if (!course.rows[0].active)`)                                        | 409      |
| Completare/annullare solo se In corso                                | `UPDATE ... AND status = 'In corso'` + `rowCount === 0`, nelle rotte `/complete` e `/cancel`        | 409      |
| Scadenza non prima dell'assegnazione                                 | `assignments.js`, rotta POST + `CHECK` in `schema.sql`                                              | 400      |
| Durata > 0, titolo e categoria obbligatori                           | `courses.js`, funzione `parseCourse` + `CHECK` in `schema.sql`                                      | 400      |
| Email unica                                                          | `UNIQUE` in `schema.sql` + rotta `/register` di `users.js` (codice 23505)                           | 409      |
| Password mai salvata in chiaro né restituita                         | `hashPassword` in `utils.js` (bcrypt); le query non selezionano mai `password_hash` tranne al login | –        |

---

## 6. Il database

File: `db/schema.sql`. Docker lo esegue da solo al primo avvio, insieme a `seed.sql`.

| Tabella              | Colonne principali                                                      | Vincoli importanti                                                                                                                           |
| -------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `users`              | first_name, last_name, email, password_hash, role                       | email `UNIQUE`; role solo `Dipendente` o `Referente`                                                                                         |
| `categories`         | name                                                                    | name `UNIQUE`                                                                                                                                |
| `courses`            | title, description, category_id, duration_hours, mandatory, active      | `duration_hours > 0`; titolo non vuoto; categoria esistente (FK)                                                                             |
| `course_assignments` | course_id, employee_id, assigned_date, due_date, status, completed_date | status solo `In corso`/`Completato`/`Annullato`; scadenza e completamento ≥ assegnazione; completamento presente **se e solo se** Completato |

Le scelte da saper spiegare:

- **Perché una tabella `categories`** e non un testo nel corso: serve ai filtri e alle statistiche, e così non ci sono nomi scritti in modi diversi.
- **`course_id` senza `ON DELETE`**:
  - se un corso ha assegnazioni, il database rifiuta il `DELETE` con il codice di errore 23503 (chiave esterna);
  - il service lo trasforma in 409.
  - La regola è garantita dal database, non da un controllo che si potrebbe dimenticare.
- **`CHECK ((status = 'Completato') = (completed_date IS NOT NULL))`**:
  - confronta due vero/falso: devono essere uguali;
  - quindi una data di completamento senza stato Completato è impossibile, e anche il contrario.
- **La vista `assignments_view`**:
  - è una query salvata che si usa come una tabella;
  - unisce i dati (titolo del corso, nome della categoria, nome del dipendente);
  - calcola lo stato:
    ```sql
    CASE WHEN a.status = 'In corso' AND a.due_date < CURRENT_DATE
         THEN 'Scaduto' ELSE a.status END AS status
    ```
  - Così il filtro `status=Scaduto` e le statistiche usano lo stato calcolato senza ripetere la formula.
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

- **Un file per argomento**:
  - `server.js` collega ogni prefisso al suo file: `/api/courses` va a `routes/courses.js`;
  - dentro il file ogni rotta ha, nell'ordine: permessi (`authenticate`, `onlyManagers`...), controlli sui dati, query SQL, risposta;
  - quello che serve a più rotte dello stesso file sta in cima, nella sezione "Query e controlli comuni" (es. `parseCourse`, `findAllowed`);
  - quello che serve a tutti i file sta in `config.js` (database), `middlewares.js` (token, ruoli, errori) e `utils.js` (strumenti).
- **`HttpError`**:
  - una rotta scrive `throw new HttpError(409, "messaggio")`;
  - Express 5 manda da solo gli errori delle funzioni `async` a `errorHandler`, che risponde con quel codice.
  - Per questo le rotte non hanno bisogno di un `try/catch` per rispondere agli errori: lo usano solo per tradurre un codice di Postgres (es. 23503) in un messaggio chiaro.
- **`errorHandler`** (in `middlewares.js`):
  - un middleware con **4 parametri** `(err, req, res, next)`: Express lo riconosce come gestore degli errori proprio dal numero;
  - trasforma anche gli errori di vincolo di Postgres (CHECK, NOT NULL, date non valide) in 400 "Dati non validi";
  - un errore inatteso diventa 500 e viene stampato nel terminale.
- **Query parametrizzate** (`$1, $2`):
  - i valori viaggiano separati dal testo della query, quindi niente SQL injection;
  - nelle query non c'è mai `SELECT *`: si elencano le colonne, così l'hash della password non esce per sbaglio.
- **Filtri facoltativi**:
  - `WHERE ($1::int IS NULL OR category_id = $1)`: se il filtro non c'è, si passa `null` e la condizione è sempre vera;
  - così una sola query va bene per tutte le combinazioni di filtri;
  - il `::int` dice a Postgres il tipo del parametro quando è `null`.
- **`UPDATE ... WHERE id = $1 AND status = 'In corso'`** + `rowCount`:
  - il controllo dello stato e la modifica avvengono in un colpo solo;
  - se `rowCount` è 0, l'assegnazione era già Completato o Annullato e il service risponde 409.
- **JWT**:
  - al login il server firma un token con l'id (`sub`) e il ruolo;
  - il frontend lo rimanda in ogni richiesta (`Authorization: Bearer ...`);
  - `authenticate` lo verifica con la chiave segreta `JWT_SECRET`: chi cambia il ruolo nel token rompe la firma;
  - il token scade dopo 1 ora (`JWT_EXPIRES_IN`).
- **bcrypt**:
  - la password si salva come hash, un'impronta che non si può invertire;
  - al login `bcrypt.compare` confronta la password scritta con l'hash;
  - "Credenziali non valide" è lo stesso messaggio per email inesistente e per password sbagliata, così non si scopre quali email sono registrate.
- **`parseId`**: `req.params.id` è sempre testo; `/api/courses/abc` risponde 400 invece di arrivare al database.
- **Statistiche** (`routes/statistics.js`):
  - `to_char(assigned_date, 'YYYY-MM')` trasforma la data nel mese;
  - `count(*) FILTER (WHERE status = 'Completato')` conta solo le completate;
  - `round(... * 100.0 / count(*), 2)` calcola la percentuale; il `100.0` evita la divisione tra interi;
  - `WHERE status <> 'Annullato'` esclude le annullate;
  - gli alias tra virgolette (`"assignmentCount"`) tengono le maiuscole, come nella risposta d'esempio della traccia.
- **`pg.types.setTypeParser(1082, ...)`** in `config.js`:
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
  - `value={title}` più `onChange={(e) => setTitle(e.target.value)}`;
  - per le caselle di spunta si usano `checked` ed `e.target.checked`.
- **Due modi di filtrare**:
  - **in memoria** (`MyCourses.jsx`): si caricano tutte le assegnazioni del dipendente una volta e si filtrano con `.filter(...)`. Va bene perché sono poche, e il riepilogo va contato su tutte, non solo su quelle filtrate.
  - **tramite API** (`Courses.jsx`, `Assignments.jsx`, `Statistics.jsx`): si costruisce l'URL con i filtri scelti (es. `/course-assignments?status=Scaduto&courseId=3`) e il database filtra.
  - `encodeURIComponent("In corso")` diventa `In%20corso`: lo spazio non può stare in un URL.
- **`.map` e `key`**: ogni riga di una tabella ha un `key` unico (l'id), che serve a React per riconoscerla.
- **Visualizzazione condizionale**:
  - `{error && <p role="alert">{error}</p>}` mostra il messaggio solo se c'è;
  - `courses.length === 0` invece di `!courses.length` evita che React scriva "0" sulla pagina.
- **Aggiornare l'elenco senza ricaricarlo**:
  - dopo "Disattiva": `courses.map(...)` con `{ ...course, active: false }`, cioè una copia del corso con un campo cambiato;
  - dopo "Elimina": `courses.filter(...)` tiene tutti tranne quello eliminato.
- **React Router**:
  - `Link` e `NavLink` per i link; `NavLink` evidenzia la pagina corrente;
  - `useNavigate` per cambiare pagina dal codice;
  - `useParams` per leggere `:id` dall'URL.
- **`CourseForm.jsx` per creare e modificare**: se nell'URL c'è un `id`, carica il corso, riempie i campi e al salvataggio fa `PUT`; altrimenti fa `POST`.
- **Token e ruolo in `localStorage`**: li salva il login e li toglie "Esci". Il ruolo serve solo al menu e a `RequireRole`.
- **`RequireRole.jsx`**:
  - senza token rimanda al login;
  - con il ruolo sbagliato mostra un messaggio;
  - **è solo una comodità**: il ruolo in `localStorage` si può cambiare a mano dal browser, ma il backend risponde comunque 403, perché il ruolo vero è nel token firmato.
- **Validazione del browser**: `required`, `min="1"`, `min={assignedDate}` sulla scadenza. Aiutano l'utente, ma il controllo che conta è nel backend.
- **Proxy di Vite**: il frontend chiama `/api/...` sulla sua stessa porta (5173) e Vite gira la richiesta all'API (3000). Così non serve configurare CORS.

---

## 9. Domande probabili all'esame

**Dove controlli che un dipendente veda solo le sue assegnazioni?**

- Nell'elenco: in `routes/assignments.js`, `router.get("/")`. Se l'utente è Dipendente, `employeeId` è preso dal token (`req.user.id`) e il parametro dell'URL viene ignorato.
- Nel dettaglio e in "completa": in `findAllowed`, che risponde 404 se l'assegnazione è di un altro.

**Perché 404 e non 403 per l'assegnazione di un altro?**

- Con 403 il dipendente scoprirebbe che quell'assegnazione esiste.
- Con 404, per lui, semplicemente non esiste. Lo chiede anche la traccia.

**Come impedisci di eliminare un corso con assegnazioni?**

- La chiave esterna `course_assignments.course_id` non ha `ON DELETE`: Postgres rifiuta il `DELETE` con il codice 23503.
- La rotta DELETE di `routes/courses.js` intercetta quel codice e risponde 409 con il messaggio "puoi solo disattivarlo".

**E se il corso non ha assegnazioni ma non esiste?** `rowCount` è 0, quindi 404.

**Dove controlli che non si assegni un corso non attivo?** Nella rotta POST di `routes/assignments.js`: si legge il corso con `SELECT active FROM courses WHERE course_id = $1`; se non è attivo risponde 409. In più il form mostra solo i corsi attivi (`/courses?active=true`).

**Come funziona lo stato Scaduto?**

- Non è salvato: lo calcola la vista `assignments_view`. È `In corso` con la scadenza passata.
- Così non serve un processo che ogni giorno aggiorni le righe, e il dato è sempre giusto.
- Un'assegnazione scaduta si può ancora completare o annullare, perché nel database è ancora `In corso`.

**Perché `UPDATE ... AND status = 'In corso'` invece di leggere lo stato e poi aggiornare?**

- Controllo e modifica avvengono in una sola istruzione: due richieste quasi contemporanee non possono completare due volte la stessa assegnazione.
- `rowCount === 0` dice che non era più In corso: 409.

**Dove sono i permessi per ruolo?** Nelle routes:

- `router.use(authenticate, onlyManagers)` in `courses.js`;
- `onlyEmployees` su `/complete`, `onlyManagers` su POST e `/cancel` in `assignments.js`.

`requireRole(role)` in `middlewares.js` crea il middleware che confronta `req.user.role`.

**Da dove viene `req.user`?** Da `authenticate`: verifica il token JWT e mette in `req.user` l'id (`sub`) e il ruolo contenuti nel token.

**Il ruolo scelto alla registrazione va bene?**

- Per la prova sì: la griglia lo accetta.
- In un'app reale no: chiunque potrebbe registrarsi come referente e vedere tutto. I referenti li creerebbe un amministratore, oppure si registrerebbero tutti come Dipendente e un amministratore cambierebbe il ruolo.

**Basta nascondere i link nel menu?** No. Menu e `RequireRole` sono solo comodità; la sicurezza vera sono i 401/403 del backend, controllati su ogni API.

**Come eviti la SQL injection?** Con le query parametrizzate (`$1`): i valori non entrano mai nel testo della query. Le uniche parti inserite con `${...}` sono costanti scritte da noi (`COLUMNS`, `SELECT_COURSES`).

**Come sono salvate le password?** Come hash bcrypt (costo 12) in `password_hash`. Nessuna risposta e nessun log contiene la password o l'hash: le query selezionano `password_hash` solo al login.

**Dove sono le validazioni del corso?** In `routes/courses.js`, funzione `parseCourse`: titolo non vuoto, categoria intera, durata intera > 0. Se la categoria non esiste, l'errore 23503 diventa 400. I `CHECK` del database fanno da rete.

**Come si calcola la percentuale delle statistiche?**

- Completate / assegnazioni × 100, arrotondata a 2 decimali, per mese di assegnazione e categoria.
- Le annullate non si contano: un corso annullato non doveva più essere fatto, e contarlo abbasserebbe la percentuale ingiustamente.

**Perché `count(*) FILTER (...)`?** Conta solo le righe che rispettano la condizione, dentro lo stesso gruppo: in una sola query si ottengono il totale e le completate.

**Cosa succede se il token scade?**

- `authenticate` risponde 401.
- La Home, alla risposta 401 di `/users/me`, cancella token e ruolo e rimanda al login.
- Nelle altre pagine compare il messaggio "Token non valido o scaduto".

**Dove si vede la gestione degli errori nel frontend?**

- `api.js` (`readResponse`): se la risposta non è `ok`, lancia un `Error` con il messaggio del server e il codice in `error.status`.
- Le pagine lo prendono nel `catch` e lo mostrano in `<p role="alert">`.

**Perché in `courses.js` la query sta dentro un `try`?** Per prendere l'errore del database (codice 23503) e trasformarlo in un messaggio chiaro: 400 "Categoria non esistente" nel salvataggio, 409 nell'eliminazione. Serve l'`await` dentro il `try`: senza, l'errore arriverebbe dopo l'uscita dal `try` e il `catch` non lo prenderebbe.

**Perché le date sono testo?** Per `setTypeParser(1082)` in `config.js`, così non slittano col fuso orario. Due date `AAAA-MM-GG` si confrontano anche come testo: `"2026-10-01" < "2026-10-15"`.

---

## 10. Prova completa dall'interfaccia

È la stessa prova che fa il professore: la griglia vale 90 punti su 159. I numeri sono quelli del seed, con la data di oggi 9/12/2026.

1. **Registrazione** (`/register`):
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
| Eliminazione di un'assegnazione (`DELETE /:id`) | extra                                           | come la rotta DELETE di `courses.js`, con `DELETE ... WHERE assignment_id = $1 AND status <> 'Completato'`         |
| Filtro "scadenza entro" per il dipendente       | la traccia cita il filtro per scadenza          | un campo data in `MyCourses.jsx` e nel filtro `assignment.due_date <= dueFilter`                                   |
| Grafico nelle statistiche                       | opzionale                                       | barre fatte con dei `div` larghi quanto la percentuale                                                             |
| Date nel formato italiano                       | qualità dell'interfaccia                        | una funzione che trasforma `"2026-09-30"` in `"30/09/2026"`                                                        |

**Modifica di un'assegnazione, i passi:**

1. In `routes/assignments.js`, nella sezione del referente: `router.put("/:id", onlyManagers, async (req, res) => { ... })`.
2. Dentro la rotta:
   - `findAllowed` (404);
   - le stesse validazioni della rotta POST: date, corso attivo, destinatario Dipendente. Conviene spostarle in una funzione comune in cima al file, come `parseCourse` in `courses.js`;
   - la query:
     ```sql
     UPDATE course_assignments
     SET course_id = $2, employee_id = $3, assigned_date = $4, due_date = $5
     WHERE assignment_id = $1 AND status = 'In corso'
     ```
   - se `rowCount === 0`, risponde 409; altrimenti `res.json(await getAssignment(id))`.
3. Nel frontend: un form come `NewAssignment.jsx`, riempito con i dati attuali (come fa `CourseForm.jsx` in modifica), e un link "Modifica" nelle righe In corso di `Assignments.jsx`.

**Deploy, in sintesi:** `server.js` è già pronto a servire anche il frontend compilato (`web/dist`).

- Comando di build su Render: `cd web && npm install && npm run build && cd ../api && npm install`.
- Comando di avvio: `cd api && npm start`.
- Variabili d'ambiente: `DATABASE_URL` (quella di Neon) e `JWT_SECRET`. `PORT` la imposta Render da solo.

---

## 12. Rimettere a posto il database

Dopo le prove, dal Query Tool di pgAdmin (http://localhost:5050):

```sql
-- l'utente registrato da mock.http
DELETE FROM users WHERE email = 'prova.test@azienda.example';
-- un'assegnazione completata per prova (es. la 5 di mario)
UPDATE course_assignments SET status = 'In corso', completed_date = NULL WHERE assignment_id = 5;
-- le assegnazioni di prova a elena
DELETE FROM course_assignments WHERE employee_id = 8;
```

Oppure si riparte da zero, cancellando anche i dati e ricaricando schema e seed:

```
docker compose down -v
docker compose up -d
```
