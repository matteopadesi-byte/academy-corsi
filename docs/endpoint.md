# Endpoint dell'API

Tutte le API richiedono il token (`Authorization: Bearer ...`) tranne register e login.

| Metodo | URL                                     | Che cosa fa                                                                                           | Chi può                                         | Successo | File SQL                      |
| ------ | --------------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------- | -------- | ----------------------------- |
| POST   | /api/utenti/register                    | Registra un nuovo utente, sempre come Dipendente                                                      | Tutti, senza token                              | 201      | utenti-registrazione.sql      |
| POST   | /api/utenti/login                       | Controlla email e password e restituisce il token                                                     | Tutti, senza token                              | 200      | utenti-login.sql              |
| GET    | /api/utenti/me                          | Dati dell'utente collegato                                                                            | Dipendente e Referente                          | 200      | utenti-profilo.sql            |
| GET    | /api/utenti/dipendenti                  | Elenco dei dipendenti (per assegnare corsi e per i filtri)                                            | Referente                                       | 200      | utenti-dipendenti.sql         |
| GET    | /api/categorie                          | Tutte le categorie (per i filtri e per il form del corso)                                             | Dipendente e Referente                          | 200      | categorie-elenco.sql          |
| GET    | /api/corsi                              | Catalogo dei corsi, con filtri opzionali `?categoriaId=1&attivo=true`                                 | Referente                                       | 200      | corsi-elenco.sql              |
| GET    | /api/corsi/:id                          | Un corso                                                                                              | Referente                                       | 200      | corsi-dettaglio.sql           |
| POST   | /api/corsi                              | Crea un corso                                                                                         | Referente                                       | 201      | corsi-crea.sql                |
| PUT    | /api/corsi/:id                          | Modifica un corso (anche riattivarlo con `attivo: true`)                                              | Referente                                       | 200      | corsi-modifica.sql            |
| PUT    | /api/corsi/:id/disattiva                | Disattiva un corso: resta nel catalogo ma non si può più assegnare                                    | Referente                                       | 200      | corsi-disattiva.sql           |
| DELETE | /api/corsi/:id                          | Elimina un corso, solo se non ha assegnazioni                                                         | Referente                                       | 204      | corsi-elimina.sql             |
| GET    | /api/assegnazioni-corsi                 | Elenco delle assegnazioni, con filtri opzionali `?stato=Scaduto&categoriaId=1&corsoId=2&dipendenteId=3&scadenzaEntro=2026-12-31` | Dipendente (solo le sue, `dipendenteId` ignorato), Referente (tutte) | 200 | assegnazioni-elenco.sql |
| GET    | /api/assegnazioni-corsi/:id             | Un'assegnazione con i dati del corso                                                                  | Dipendente (solo le sue), Referente (tutte)     | 200      | assegnazioni-dettaglio.sql    |
| POST   | /api/assegnazioni-corsi                 | Assegna un corso attivo a un dipendente                                                               | Referente                                       | 201      | assegnazioni-crea.sql         |
| PUT    | /api/assegnazioni-corsi/:id             | Modifica corso, dipendente e date, solo se l'assegnazione è ancora Assegnato o Scaduto                | Referente                                       | 200      | assegnazioni-modifica.sql     |
| PUT    | /api/assegnazioni-corsi/:id/completa    | Segna il corso come completato (data di completamento = oggi), anche se è scaduto                     | Dipendente (solo le sue)                        | 200      | assegnazioni-completa.sql     |
| PUT    | /api/assegnazioni-corsi/:id/annulla     | Annulla un'assegnazione (resta nello storico con stato Annullato)                                     | Referente                                       | 200      | assegnazioni-annulla.sql      |
| DELETE | /api/assegnazioni-corsi/:id             | Elimina un'assegnazione creata per errore, solo se non è Completato                                   | Referente                                       | 204      | assegnazioni-elimina.sql      |
| GET    | /api/statistiche/academy                | Assegnazioni, completamenti e percentuale per mese e categoria, con filtri opzionali `?mese=2026-10&categoriaId=1&dipendenteId=3` | Referente | 200 | statistiche-academy.sql |

## Errori principali

| Codice | Quando                                                                                                   |
| ------ | -------------------------------------------------------------------------------------------------------- |
| 400    | Dati non validi: titolo vuoto, categoria mancante, durata ≤ 0, scadenza prima dell'assegnazione, stato non previsto, id non numerico |
| 401    | Token mancante, scaduto o non valido; credenziali di login errate                                        |
| 403    | Ruolo sbagliato (es. Dipendente su corsi, statistiche, assegna/annulla; Referente su completa)           |
| 404    | Risorsa inesistente, oppure assegnazione di un altro dipendente (così non si sa nemmeno che esiste)      |
| 409    | Email già registrata; eliminare un corso con assegnazioni; assegnare un corso non attivo; completare, modificare o annullare un'assegnazione già Completato o Annullato; eliminare un'assegnazione Completato |

## Regole sugli stati

- Nel database si salvano solo `Assegnato`, `Completato`, `Annullato`.
- `Scaduto` si calcola in lettura: stato `Assegnato` e `data_scadenza < oggi`.
- Le statistiche raggruppano per **mese della data di assegnazione** e non contano le assegnazioni annullate.
- Percentuale di completamento = completamenti / assegnazioni × 100, arrotondata a 2 decimali.
