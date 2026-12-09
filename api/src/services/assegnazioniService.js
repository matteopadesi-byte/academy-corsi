import * as assegnazioniRepository from "../repositories/assegnazioniRepository.js";
// Servono anche corsi e utenti: per controllare che il corso sia attivo
// e che chi riceve il corso sia un dipendente.
import * as corsiRepository from "../repositories/corsiRepository.js";
import * as utentiRepository from "../repositories/utentiRepository.js";
import { ErroreHttp } from "../utils/ErroreHttp.js";
import { isTestoValido, leggiFiltroId, leggiId } from "../utils/validazione.js";

const STATI = ["In corso", "Completato", "Scaduto", "Annullato"];

export async function elenco(utente, query) {
  if (query.stato && !STATI.includes(query.stato)) {
    throw new ErroreHttp(400, "Stato non valido");
  }

  // Il dipendente vede SOLO le sue: il filtro lo decide il token, non la richiesta.
  // Il referente invece può scegliere un dipendente (o vederli tutti).
  const dipendenteId =
    utente.ruolo === "Dipendente"
      ? utente.id
      : leggiFiltroId(query.dipendenteId);

  return assegnazioniRepository.elenco({
    dipendenteId,
    stato: query.stato || null,
    categoriaId: leggiFiltroId(query.categoriaId),
    corsoId: leggiFiltroId(query.corsoId),
  });
}

// Cerca l'assegnazione e controlla che l'utente possa vederla.
// Per un dipendente l'assegnazione di un altro "non esiste": 404.
async function trovaConControllo(utente, idTesto) {
  const id = leggiId(idTesto);
  const assegnazione = await assegnazioniRepository.trovaPerId(id);
  const altrui =
    utente.ruolo === "Dipendente" && assegnazione?.dipendente_id !== utente.id;
  if (!assegnazione || altrui) {
    throw new ErroreHttp(404, "Assegnazione non trovata");
  }
  return assegnazione;
}

export async function dettaglio(utente, idTesto) {
  return trovaConControllo(utente, idTesto);
}

export async function completa(utente, idTesto) {
  const assegnazione = await trovaConControllo(utente, idTesto);
  const cambiate = await assegnazioniRepository.completa(
    assegnazione.assegnazione_id,
  );
  if (cambiate === 0) {
    throw new ErroreHttp(
      409,
      "Si può completare solo un corso In corso o Scaduto",
    );
  }
  // Rileggo dalla vista per restituire l'assegnazione aggiornata.
  return assegnazioniRepository.trovaPerId(assegnazione.assegnazione_id);
}

// Assegna un corso (la rotta lo permette solo al referente).
// Validazioni della traccia: corso e dipendente obbligatori, scadenza non
// prima dell'assegnazione, corso attivo, chi riceve il corso è un Dipendente.
export async function crea(dati) {
  const corsoId = Number(dati.corsoId);
  if (!Number.isInteger(corsoId) || corsoId < 1) {
    throw new ErroreHttp(400, "Il corso è obbligatorio");
  }
  const dipendenteId = Number(dati.dipendenteId);
  if (!Number.isInteger(dipendenteId) || dipendenteId < 1) {
    throw new ErroreHttp(400, "Il dipendente è obbligatorio");
  }
  if (
    !isTestoValido(dati.dataAssegnazione) ||
    !isTestoValido(dati.dataScadenza)
  ) {
    throw new ErroreHttp(
      400,
      "Data di assegnazione e scadenza sono obbligatorie",
    );
  }
  // Le date "AAAA-MM-GG" si possono confrontare anche come testo.
  if (dati.dataScadenza < dati.dataAssegnazione) {
    throw new ErroreHttp(
      400,
      "La scadenza non può essere precedente alla data di assegnazione",
    );
  }

  const corso = await corsiRepository.trovaPerId(corsoId);
  if (!corso) {
    throw new ErroreHttp(400, "Corso non esistente");
  }
  // Regola della traccia: un corso non attivo non si può assegnare.
  if (!corso.attivo) {
    throw new ErroreHttp(409, "Il corso non è attivo: non si può assegnare");
  }

  const dipendente = await utentiRepository.trovaPerId(dipendenteId);
  if (!dipendente || dipendente.ruolo !== "Dipendente") {
    throw new ErroreHttp(400, "Il corso si può assegnare solo a un dipendente");
  }

  const id = await assegnazioniRepository.inserisci({
    corsoId,
    dipendenteId,
    dataAssegnazione: dati.dataAssegnazione,
    dataScadenza: dati.dataScadenza,
  });
  return assegnazioniRepository.trovaPerId(id);
}

// Annulla un'assegnazione (solo referente): resta nello storico come Annullato.
export async function annulla(utente, idTesto) {
  const assegnazione = await trovaConControllo(utente, idTesto);
  const cambiate = await assegnazioniRepository.annulla(
    assegnazione.assegnazione_id,
  );
  if (cambiate === 0) {
    throw new ErroreHttp(
      409,
      "Si può annullare solo un'assegnazione In corso o Scaduta",
    );
  }
  return assegnazioniRepository.trovaPerId(assegnazione.assegnazione_id);
}
