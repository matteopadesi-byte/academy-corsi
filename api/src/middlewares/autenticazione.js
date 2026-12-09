import { verificaToken } from "../utils/token.js";

// Controlla il token: senza un token valido si ferma con 401.
export function autentica(req, res, next) {
  // L'intestazione è "Authorization: Bearer <token>": la divido in due pezzi.
  const intestazione = req.get("Authorization") ?? "";
  const [schema, token] = intestazione.split(" ");

  if (schema !== "Bearer" || !token) {
    return res.status(401).json({ errore: "Token mancante" });
  }

  try {
    // Se la firma è sbagliata o il token è scaduto, verificaToken lancia un errore.
    const payload = verificaToken(token);
    // Da qui in poi tutte le rotte sanno chi è l'utente e che ruolo ha.
    req.utente = { id: Number(payload.sub), ruolo: payload.ruolo };
    next();
  } catch {
    return res.status(401).json({ errore: "Token non valido o scaduto" });
  }
}

// Crea un middleware che lascia passare solo il ruolo indicato (altrimenti 403).
// Va usato dopo autentica, che ha già riempito req.utente.
export function richiediRuolo(ruolo) {
  return (req, res, next) => {
    if (req.utente.ruolo !== ruolo) {
      return res
        .status(403)
        .json({ errore: "Operazione non consentita per il tuo ruolo" });
    }
    next();
  };
}

// I due middleware pronti da mettere nelle rotte.
export const soloReferenti = richiediRuolo("Referente");
export const soloDipendenti = richiediRuolo("Dipendente");
