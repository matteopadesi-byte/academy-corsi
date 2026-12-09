import { ErroreHttp } from "../utils/ErroreHttp.js";

// Codici di errore di Postgres che vogliono dire "dati sbagliati" (rispondiamo 400):
// 22001 testo troppo lungo, 22003 numero fuori limite, 22007/22008 data non valida,
// 23502 manca un campo NOT NULL, 23514 violato un vincolo CHECK (es. durata 0).
// Così i vincoli di schema.sql diventano validazioni lato server.
const ERRORI_DATI = ["22001", "22003", "22007", "22008", "23502", "23514"];

// Nessuna rotta corrisponde all'URL richiesto.
export function rottaNonTrovata(req, res) {
  res.status(404).json({ errore: "Rotta non trovata" });
}

// Riceve tutti gli errori lanciati dalle rotte e sceglie la risposta.
// "next" non si usa, ma serve: Express riconosce il gestore errori dai 4 parametri.
export function gestioneErrori(err, req, res, next) {
  // Errori lanciati da noi nei service: hanno già codice e messaggio.
  if (err instanceof ErroreHttp) {
    return res.status(err.stato).json({ errore: err.message });
  }
  // Il corpo della richiesta non è un JSON valido.
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ errore: "JSON non valido" });
  }
  // Il database ha rifiutato i dati per un vincolo.
  if (ERRORI_DATI.includes(err.code)) {
    return res.status(400).json({ errore: "Dati non validi" });
  }
  // Errore inatteso: lo stampo nel terminale per capire cosa è successo.
  console.error(err);
  res.status(500).json({ errore: "Errore interno del server" });
}
