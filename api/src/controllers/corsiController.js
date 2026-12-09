import * as corsiService from "../services/corsiService.js";

export async function elenco(req, res) {
  res.json(await corsiService.elenco(req.query));
}

export async function dettaglio(req, res) {
  res.json(await corsiService.dettaglio(req.params.id));
}

// 201 = creato.
export async function crea(req, res) {
  res.status(201).json(await corsiService.crea(req.body ?? {}));
}

export async function modifica(req, res) {
  res.json(await corsiService.modifica(req.params.id, req.body ?? {}));
}

export async function disattiva(req, res) {
  res.json(await corsiService.disattiva(req.params.id));
}

// 204 = eliminato, risposta senza contenuto.
export async function elimina(req, res) {
  await corsiService.elimina(req.params.id);
  res.status(204).end();
}
