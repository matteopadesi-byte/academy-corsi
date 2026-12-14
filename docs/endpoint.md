# Endpoint dell'API

Tutte le API richiedono il token (`Authorization: Bearer ...`) tranne register e login.
Le prove di tutte le API sono in `api/mock/mock.http`.

La colonna "Dove nel backend" indica il file di `api/src/routes/` che contiene la rotta.
Ogni rotta ha tutto in un posto: permessi (`authenticate`, `onlyManagers`, `onlyEmployees`), controlli, query e risposta.

| Metodo | URL                                  | Che cosa fa                                                                                                                     | Chi può                                                            | Successo | Dove nel backend        |
| ------ | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | -------- | ----------------------- |
| POST   | /api/users/register                  | Registra un nuovo utente con il ruolo scelto (Dipendente o Referente)                                                           | Tutti, senza token                                                 | 201      | `routes/users.js`       |
| POST   | /api/users/login                     | Controlla email e password e restituisce il token                                                                               | Tutti, senza token                                                 | 200      | `routes/users.js`       |
| GET    | /api/users/me                        | Dati dell'utente collegato                                                                                                      | Dipendente e Referente                                             | 200      | `routes/users.js`       |
| GET    | /api/users/employees                 | Elenco dei dipendenti (per assegnare corsi e per i filtri)                                                                      | Referente                                                          | 200      | `routes/users.js`       |
| GET    | /api/categories                      | Tutte le categorie (per i filtri e per il form del corso)                                                                       | Dipendente e Referente                                             | 200      | `routes/categories.js`  |
| GET    | /api/courses                         | Catalogo dei corsi, con filtri opzionali `?categoryId=1&active=true`                                                            | Referente                                                          | 200      | `routes/courses.js`     |
| GET    | /api/courses/:id                     | Un corso                                                                                                                        | Referente                                                          | 200      | `routes/courses.js`     |
| POST   | /api/courses                         | Crea un corso                                                                                                                   | Referente                                                          | 201      | `routes/courses.js`     |
| PUT    | /api/courses/:id                     | Modifica un corso (anche riattivarlo con `active: true`)                                                                        | Referente                                                          | 200      | `routes/courses.js`     |
| PUT    | /api/courses/:id/deactivate          | Disattiva un corso: resta nel catalogo ma non si può più assegnare                                                              | Referente                                                          | 200      | `routes/courses.js`     |
| DELETE | /api/courses/:id                     | Elimina un corso, solo se non ha assegnazioni                                                                                   | Referente                                                          | 204      | `routes/courses.js`     |
| GET    | /api/course-assignments              | Elenco delle assegnazioni, con filtri opzionali `?status=Scaduto&categoryId=1&courseId=2&employeeId=3`                          | Dipendente (solo le sue, `employeeId` ignorato), Referente (tutte) | 200      | `routes/assignments.js` |
| GET    | /api/course-assignments/:id          | Un'assegnazione con i dati del corso                                                                                            | Dipendente (solo le sue), Referente (tutte)                        | 200      | `routes/assignments.js` |
| POST   | /api/course-assignments              | Assegna un corso attivo a un dipendente                                                                                         | Referente                                                          | 201      | `routes/assignments.js` |
| PUT    | /api/course-assignments/:id          | Modifica corso, dipendente e date di un'assegnazione In corso o Scaduta (il nuovo corso deve essere attivo)                     | Referente                                                          | 200      | `routes/assignments.js` |
| PUT    | /api/course-assignments/:id/complete | Segna il corso come completato (data di completamento = oggi), anche se è scaduto                                               | Dipendente (solo le sue)                                           | 200      | `routes/assignments.js` |
| PUT    | /api/course-assignments/:id/cancel   | Annulla un'assegnazione In corso o Scaduta (resta nello storico con stato Annullato)                                            | Referente                                                          | 200      | `routes/assignments.js` |
| DELETE | /api/course-assignments/:id          | Elimina un'assegnazione creata per errore (non se Completato)                                                                   | Referente                                                          | 204      | `routes/assignments.js` |
| GET    | /api/statistics/academy              | Assegnazioni, completamenti e percentuale per mese e categoria, con filtri opzionali `?month=2026-10&categoryId=1&employeeId=3` | Referente                                                          | 200      | `routes/statistics.js`  |

**Non implementato come API** (previsto dalla traccia come esempio):

- il filtro "scadenza entro" come parametro dell'API (`dueBefore=AAAA-MM-GG`): c'è nella pagina "I miei corsi", ma è fatto nel frontend (in memoria), come i filtri per stato e categoria.

## Corrispondenza con i nomi della traccia

Nel codice i nomi sono in inglese; l'app (testi, messaggi, stati e ruoli) resta in italiano.

| Nella traccia                                                                                | Nel codice                                                                             |
| -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `/api/corsi`, `/api/assegnazioni-corsi`, `/api/statistiche/academy`                          | `/api/courses`, `/api/course-assignments`, `/api/statistics/academy`                   |
| `/disattiva`, `/completa`, `/annulla`                                                        | `/deactivate`, `/complete`, `/cancel`                                                  |
| filtri `categoria`, `corso`, `dipendente`, `stato`, `mese`                                   | `categoryId`, `courseId`, `employeeId`, `status`, `month`                              |
| `mese`, `categoria`, `numeroAssegnazioni`, `numeroCompletamenti`, `percentualeCompletamento` | `month`, `category`, `assignmentCount`, `completedCount`, `completionRate`             |
| Utente, Categoria, Corso, Assegnazione (tabelle)                                             | `users`, `categories`, `courses`, `course_assignments`                                 |
| Referente / Dipendente (nel codice dei permessi)                                             | `onlyManagers` / `onlyEmployees` (i valori salvati restano `Referente` e `Dipendente`) |

## Errori principali

Tutti gli errori rispondono con un JSON `{ "error": "messaggio" }`, che il frontend mostra all'utente.

| Codice | Quando                                                                                                                                                      |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 400    | Dati non validi: titolo vuoto, categoria mancante o inesistente, durata ≤ 0, scadenza prima dell'assegnazione, stato o mese non previsti, id non numerico   |
| 401    | Token mancante, scaduto o non valido; credenziali di login errate                                                                                           |
| 403    | Ruolo sbagliato (es. Dipendente su corsi, statistiche, assegna/annulla; Referente su completa)                                                              |
| 404    | Risorsa inesistente, oppure assegnazione di un altro dipendente (così non si sa nemmeno che esiste)                                                         |
| 409    | Email già registrata; eliminare un corso con assegnazioni; assegnare un corso non attivo; completare o annullare un'assegnazione già Completato o Annullato |

## Regole sugli stati

- Nel database si salvano solo `In corso`, `Completato`, `Annullato`.
- `Scaduto` si calcola in lettura (vista `assignments_view` in `db/schema.sql`): stato `In corso` e `due_date < oggi`.
- Le statistiche raggruppano per **mese della data di assegnazione** (`assigned_date`) e non contano le assegnazioni annullate.
- Percentuale di completamento = completamenti / assegnazioni × 100, arrotondata a 2 decimali.
