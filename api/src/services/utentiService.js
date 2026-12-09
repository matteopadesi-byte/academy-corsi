import * as utentiRepository from "../repositories/utentiRepository.js";
import { ErroreHttp } from "../utils/ErroreHttp.js";
import { hashPassword, verificaPassword } from "../utils/password.js";
import { firmaToken } from "../utils/token.js";
import { isTestoValido } from "../utils/validazione.js";

// Trasforma la riga del database (utente_id...) nell'oggetto mandato al frontend.
// Non c'è mai l'hash della password.
function mappaUtente(utente) {
  return {
    id: utente.utente_id,
    nome: utente.nome,
    cognome: utente.cognome,
    email: utente.email,
    ruolo: utente.ruolo,
  };
}

// Le graffe prendono dal corpo della richiesta solo i campi elencati (destrutturazione).
export async function registra({ nome, cognome, email, password, ruolo }) {
  // Validazioni richieste dalla traccia: ogni throw arriva a gestioneErrori (400).
  if (!isTestoValido(nome) || !isTestoValido(cognome)) {
    throw new ErroreHttp(400, "Nome e cognome sono obbligatori");
  }
  if (!isTestoValido(email) || !email.includes("@")) {
    throw new ErroreHttp(400, "Email non valida");
  }
  if (typeof password !== "string" || password.length < 8) {
    throw new ErroreHttp(400, "La password deve avere almeno 8 caratteri");
  }
  if (ruolo !== "Dipendente" && ruolo !== "Referente") {
    throw new ErroreHttp(400, "Il ruolo deve essere Dipendente o Referente");
  }

  // Nel database si salva solo l'hash bcrypt, mai la password in chiaro.
  const passwordHash = await hashPassword(password);

  try {
    const utente = await utentiRepository.inserisci({
      nome: nome.trim(),
      cognome: cognome.trim(),
      email: email.trim(),
      passwordHash,
      ruolo,
    });
    return mappaUtente(utente);
  } catch (err) {
    // 23505 = valore duplicato sul vincolo UNIQUE dell'email: lo garantisce il database.
    if (err.code === "23505") {
      throw new ErroreHttp(409, "Email già registrata");
    }
    throw err;
  }
}

export async function login({ email, password }) {
  if (typeof email !== "string" || typeof password !== "string") {
    throw new ErroreHttp(400, "Email e password sono obbligatorie");
  }

  // Stesso messaggio se l'email non esiste o se la password è sbagliata:
  // così non si scopre quali email sono registrate.
  const utente = await utentiRepository.trovaPerEmailConHash(email);
  if (!utente || !(await verificaPassword(password, utente.password_hash))) {
    throw new ErroreHttp(401, "Credenziali non valide");
  }

  // Il token contiene id e ruolo: il frontend salva il ruolo per il menu.
  return {
    token: firmaToken(utente),
    utente: { id: utente.utente_id, email: utente.email, ruolo: utente.ruolo },
  };
}

export async function profilo(utenteId) {
  const utente = await utentiRepository.trovaPerId(utenteId);
  if (!utente) {
    throw new ErroreHttp(401, "Token non valido");
  }
  return mappaUtente(utente);
}

// Elenco dei dipendenti: nessuna regola, la rotta lo permette solo al referente.
export async function dipendenti() {
  return utentiRepository.trovaDipendenti();
}
