import * as assegnazioniService from "../services/assegnazioniService.js";

// Il controller passa al service chi è l'utente (dal token) e i dati della richiesta.
// Express 5 manda da solo a gestioneErrori gli errori delle funzioni async.
export async function elenco(req, res) {
  res.json(await assegnazioniService.elenco(req.utente, req.query));
}

export async function dettaglio(req, res) {
  res.json(await assegnazioniService.dettaglio(req.utente, req.params.id));
}

export async function completa(req, res) {
  res.json(await assegnazioniService.completa(req.utente, req.params.id));
}

// 201 = creata.
export async function crea(req, res) {
  res.status(201).json(await assegnazioniService.crea(req.body ?? {}));
}

export async function annulla(req, res) {
  res.json(await assegnazioniService.annulla(req.utente, req.params.id));
}
