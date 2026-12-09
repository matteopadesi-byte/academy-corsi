import * as utentiService from "../services/utentiService.js";

export async function registra(req, res) {
  res.status(201).json(await utentiService.registra(req.body ?? {}));
}

export async function login(req, res) {
  res.json(await utentiService.login(req.body ?? {}));
}

export async function profilo(req, res) {
  res.json(await utentiService.profilo(req.utente.id));
}

export async function dipendenti(req, res) {
  res.json(await utentiService.dipendenti());
}
