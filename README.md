# Academy Corsi

Gestione dei percorsi formativi interni di un'azienda.
I referenti dell'Academy gestiscono il catalogo dei corsi, li assegnano ai dipendenti e vedono le statistiche.
I dipendenti vedono i corsi assegnati e li segnano come completati.

Stack: PostgreSQL (Docker), API Node.js + Express, frontend React + Vite.

**Online:** https://app-matteo-padesi-academy.onrender.com (credenziali di test qui sotto).
Il piano gratuito di Render spegne il servizio dopo 15 minuti senza richieste: la prima apertura dopo una pausa può richiedere circa un minuto.

## Avvio in locale

Requisiti: Docker Desktop e Node.js 22 o più recente.

1. **Configurazione**: copiare `.env.example` in `.env`, sia nella cartella principale sia in `api/`, e compilare password e `JWT_SECRET` (almeno 32 caratteri).
2. **Database**: dalla cartella principale avviare `docker compose up -d`.
   - Al primo avvio `db/schema.sql` e `db/seed.sql` vengono eseguiti in automatico.
   - Per ripartire da zero con i dati di prova: `docker compose down -v`, poi di nuovo `docker compose up -d`.
   - pgAdmin è su http://localhost:5050, con l'email e la password scritte nel `.env` principale.
3. **API**: in `api/` eseguire `npm install`, poi `npm run dev`. L'API risponde su http://localhost:3000.
4. **Frontend**: in `web/` eseguire `npm install`, poi `npm run dev`. L'app è su http://localhost:5173 e le chiamate `/api` passano dal proxy di Vite.

## Credenziali di test

Tutti gli utenti hanno la password `Password123!`.

| Email                         | Ruolo      | Note                                              |
| ----------------------------- | ---------- | ------------------------------------------------- |
| laura.bianchi@azienda.example | Referente  |                                                   |
| marco.ferri@azienda.example   | Referente  |                                                   |
| mario.rossi@azienda.example   | Dipendente | ha assegnazioni in tutti gli stati                |
| giulia.verdi@azienda.example  | Dipendente |                                                   |
| luca.esposito@azienda.example | Dipendente |                                                   |
| sara.colombo@azienda.example  | Dipendente |                                                   |
| paolo.ricci@azienda.example   | Dipendente |                                                   |
| elena.marino@azienda.example  | Dipendente | nessuna assegnazione (per provare l'elenco vuoto) |

Corsi utili per le prove:

- **Gestione del tempo**: non attivo e con assegnazioni. Eliminarlo dà errore 409 e non si può assegnare.
- **Excel base (edizione 2025)**: non attivo e senza assegnazioni, si può eliminare.
- **Public speaking**: attivo e senza assegnazioni, si può eliminare.

## Funzioni

- **Tutti**: registrazione con scelta del ruolo, login, dashboard con le sezioni del proprio ruolo.
- **Dipendente** (pagina "I miei corsi"):
  - elenco dei soli propri corsi, con filtri per stato, categoria e scadenza ("Scadenza entro il");
  - riepilogo dei corsi completati, da completare e scaduti;
  - dettaglio del corso con il pulsante "Segna come completato".
- **Referente**:
  - catalogo corsi: crea, modifica, disattiva ed elimina (un corso con assegnazioni non si elimina, si disattiva);
  - assegnazioni: filtri per dipendente, corso, categoria e stato; nuova assegnazione con scadenza; modifica e annullamento (solo se In corso o Scaduta); eliminazione (non se Completato);
  - statistiche per mese e categoria, con filtri per mese, categoria e dipendente: grafico a barre della percentuale di completamento e tabella.

## API

- L'elenco degli endpoint, con i codici di errore, è in `docs/endpoint.md`.
- Le prove sono in `api/mock/mock.http` (estensione REST Client di VS Code). Le richieste di login salvano il token, che le richieste successive riusano.

Codici di errore principali:

- **401**: token mancante o scaduto.
- **403**: ruolo non autorizzato.
- **404**: risorsa inesistente o assegnazione di un altro dipendente.
- **409**: conflitto di stato, ad esempio:
  - un corso con assegnazioni non si può eliminare;
  - un corso non attivo non si può assegnare;
  - un'assegnazione già completata o annullata non si può completare né annullare.

## Documentazione

- `docs/traccia.pdf`: la traccia d'esame.
- `docs/endpoint.md`: tabella delle API, con la funzione del backend che contiene le regole di ognuna.
- `docs/studio.md`: guida di studio. Contiene i passi del lavoro in ordine, dove si trova ogni regola nel codice, le domande probabili e la prova completa dall'interfaccia.

## Scelte

- **Stati salvati**: `In corso`, `Completato` e `Annullato`. `In corso` sostituisce "Assegnato".
- **Date**: il database e le API usano `AAAA-MM-GG`; le pagine le mostrano come `GG/MM/AAAA` (funzione `formatDate` in `web/src/dates.js`).
- **Stato `Scaduto`**: è calcolato in lettura (`In corso` con scadenza passata), nella vista `assignments_view`. Il dipendente può completare anche un corso scaduto.
- **Statistiche**:
  - il mese è quello della data di assegnazione;
  - le assegnazioni annullate non si contano;
  - la percentuale è completamenti / assegnazioni × 100, arrotondata a 2 decimali.
- **Ruolo**: si sceglie alla registrazione, ma solo per semplificare la prova. In un'app reale non sarebbe ammissibile: i referenti li creerebbe un amministratore.
- **Controlli**: regole e permessi sono controllati nel backend. Nel frontend le pagine di un altro ruolo sono nascoste solo per comodità.
