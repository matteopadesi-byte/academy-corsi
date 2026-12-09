# Endpoint dell'API

Tutte le API richiedono il token (`Authorization: Bearer ...`) tranne register e login.
Le prove di tutte le API sono in `api/mock/mock.http`.

La colonna "Dove nel backend" indica la funzione del **service** che contiene le regole (in `api/src/services/`).
Ogni richiesta passa da: `routes` (URL e permessi) → `controllers` (legge la richiesta) → `services` (regole) → `repositories` (query).

| Metodo | URL                                  | Che cosa fa                                                                                                                       | Chi può                                                              | Successo | Dove nel backend                |
| ------ | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | -------- | ------------------------------- |
| POST   | /api/utenti/register                 | Registra un nuovo utente con il ruolo scelto (Dipendente o Referente)                                                             | Tutti, senza token                                                   | 201      | `utentiService.registra`        |
| POST   | /api/utenti/login                    | Controlla email e password e restituisce il token                                                                                 | Tutti, senza token                                                   | 200      | `utentiService.login`           |
| GET    | /api/utenti/me                       | Dati dell'utente collegato                                                                                                        | Dipendente e Referente                                               | 200      | `utentiService.profilo`         |
| GET    | /api/utenti/dipendenti               | Elenco dei dipendenti (per assegnare corsi e per i filtri)                                                                        | Referente                                                            | 200      | `utentiService.dipendenti`      |
| GET    | /api/categorie                       | Tutte le categorie (per i filtri e per il form del corso)                                                                         | Dipendente e Referente                                               | 200      | `categorieService.elenco`       |
| GET    | /api/corsi                           | Catalogo dei corsi, con filtri opzionali `?categoriaId=1&attivo=true`                                                             | Referente                                                            | 200      | `corsiService.elenco`           |
| GET    | /api/corsi/:id                       | Un corso                                                                                                                          | Referente                                                            | 200      | `corsiService.dettaglio`        |
| POST   | /api/corsi                           | Crea un corso                                                                                                                     | Referente                                                            | 201      | `corsiService.crea`             |
| PUT    | /api/corsi/:id                       | Modifica un corso (anche riattivarlo con `attivo: true`)                                                                          | Referente                                                            | 200      | `corsiService.modifica`         |
| PUT    | /api/corsi/:id/disattiva             | Disattiva un corso: resta nel catalogo ma non si può più assegnare                                                                | Referente                                                            | 200      | `corsiService.disattiva`        |
| DELETE | /api/corsi/:id                       | Elimina un corso, solo se non ha assegnazioni                                                                                     | Referente                                                            | 204      | `corsiService.elimina`          |
| GET    | /api/assegnazioni-corsi              | Elenco delle assegnazioni, con filtri opzionali `?stato=Scaduto&categoriaId=1&corsoId=2&dipendenteId=3`                           | Dipendente (solo le sue, `dipendenteId` ignorato), Referente (tutte) | 200      | `assegnazioniService.elenco`    |
| GET    | /api/assegnazioni-corsi/:id          | Un'assegnazione con i dati del corso                                                                                              | Dipendente (solo le sue), Referente (tutte)                          | 200      | `assegnazioniService.dettaglio` |
| POST   | /api/assegnazioni-corsi              | Assegna un corso attivo a un dipendente                                                                                           | Referente                                                            | 201      | `assegnazioniService.crea`      |
| PUT    | /api/assegnazioni-corsi/:id/completa | Segna il corso come completato (data di completamento = oggi), anche se è scaduto                                                 | Dipendente (solo le sue)                                             | 200      | `assegnazioniService.completa`  |
| PUT    | /api/assegnazioni-corsi/:id/annulla  | Annulla un'assegnazione In corso o Scaduta (resta nello storico con stato Annullato)                                              | Referente                                                            | 200      | `assegnazioniService.annulla`   |
| GET    | /api/statistiche/academy             | Assegnazioni, completamenti e percentuale per mese e categoria, con filtri opzionali `?mese=2026-10&categoriaId=1&dipendenteId=3` | Referente                                                            | 200      | `statisticheService.academy`    |

**Non implementati** (previsti dalla traccia come esempio, ma non valutati dalla griglia):

- `PUT /api/assegnazioni-corsi/:id`: modificare corso, dipendente e date di un'assegnazione ancora In corso.
- `DELETE /api/assegnazioni-corsi/:id`: eliminare un'assegnazione creata per errore (non se Completato).
- il filtro `scadenzaEntro=AAAA-MM-GG`: l'elenco è solo ordinato per scadenza.

## Errori principali

Tutti gli errori rispondono con un JSON `{ "errore": "messaggio" }`, che il frontend mostra all'utente.

| Codice | Quando                                                                                                                                                      |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 400    | Dati non validi: titolo vuoto, categoria mancante o inesistente, durata ≤ 0, scadenza prima dell'assegnazione, stato o mese non previsti, id non numerico   |
| 401    | Token mancante, scaduto o non valido; credenziali di login errate                                                                                           |
| 403    | Ruolo sbagliato (es. Dipendente su corsi, statistiche, assegna/annulla; Referente su completa)                                                              |
| 404    | Risorsa inesistente, oppure assegnazione di un altro dipendente (così non si sa nemmeno che esiste)                                                         |
| 409    | Email già registrata; eliminare un corso con assegnazioni; assegnare un corso non attivo; completare o annullare un'assegnazione già Completato o Annullato |

## Regole sugli stati

- Nel database si salvano solo `In corso`, `Completato`, `Annullato`.
- `Scaduto` si calcola in lettura (vista `vista_assegnazioni` in `db/schema.sql`): stato `In corso` e `data_scadenza < oggi`.
- Le statistiche raggruppano per **mese della data di assegnazione** e non contano le assegnazioni annullate.
- Percentuale di completamento = completamenti / assegnazioni × 100, arrotondata a 2 decimali.
