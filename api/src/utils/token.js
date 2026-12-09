import jwt from "jsonwebtoken";
import { config } from "../config/env.js";

// Crea il token del login. Dentro ci sono l'id dell'utente (sub) e il ruolo:
// il token è firmato con JWT_SECRET, quindi chi lo modifica lo rende non valido.
export function firmaToken(utente) {
  return jwt.sign(
    { sub: String(utente.utente_id), ruolo: utente.ruolo },
    config.jwtSecret,
    { algorithm: "HS256", expiresIn: config.jwtExpiresIn },
  );
}

// Controlla firma e scadenza: se qualcosa non va lancia un errore
// (lo prende il middleware autentica e risponde 401).
export function verificaToken(token) {
  return jwt.verify(token, config.jwtSecret, { algorithms: ["HS256"] });
}
