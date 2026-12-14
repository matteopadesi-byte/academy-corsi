import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { config } from "./config.js";

// ===== Errori =====

// Un errore che sa già quale codice HTTP rispondere.
// Es. throw new HttpError(404, "Corso non trovato"): poi errorHandler risponde.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// ===== Controllo dei dati ricevuti =====

// Vero se il valore è una stringa non vuota (spazi esclusi).
export function isValidText(value) {
  return typeof value === "string" && value.trim() !== "";
}

// Il :id dell'URL arriva come testo: deve essere un intero positivo, altrimenti 400.
export function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new HttpError(400, "Id non valido");
  }
  return id;
}

// Filtro facoltativo (?categoryId=3): se manca vale null, se c'è deve essere un id valido.
export function parseFilterId(value) {
  return value ? parseId(value) : null;
}

// ===== Password (bcrypt) =====

// Nel database si salva solo l'hash. 12 = costo: rende lento indovinare per tentativi.
export function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export function checkPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

// ===== Token (JWT) =====

// Il token contiene id (sub) e ruolo, firmati con JWT_SECRET: se qualcuno lo modifica non è più valido.
export function signToken(user) {
  return jwt.sign(
    { sub: String(user.user_id), role: user.role },
    config.jwtSecret,
    { algorithm: "HS256", expiresIn: config.jwtExpiresIn },
  );
}

// Controlla firma e scadenza: se qualcosa non va lancia un errore.
export function verifyToken(token) {
  return jwt.verify(token, config.jwtSecret, { algorithms: ["HS256"] });
}
