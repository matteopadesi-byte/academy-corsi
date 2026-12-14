import { HttpError, verifyToken } from "./utils.js";

// ===== Login e ruoli =====

// Controlla il token "Authorization: Bearer <token>": senza un token valido risponde 401.
export function authenticate(req, res, next) {
  const [scheme, token] = (req.get("Authorization") ?? "").split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Token mancante" });
  }

  try {
    const payload = verifyToken(token);
    // Da qui in poi le rotte sanno chi è l'utente e che ruolo ha.
    req.user = { id: Number(payload.sub), role: payload.role };
    next();
  } catch {
    return res.status(401).json({ error: "Token non valido o scaduto" });
  }
}

// Lascia passare solo il ruolo indicato, altrimenti 403. Va messo dopo authenticate.
function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) {
      return res
        .status(403)
        .json({ error: "Operazione non consentita per il tuo ruolo" });
    }
    next();
  };
}

// I valori dei ruoli restano in italiano: sono quelli salvati nel database e mostrati nell'app.
export const onlyManagers = requireRole("Referente");
export const onlyEmployees = requireRole("Dipendente");

// ===== Errori =====

// Codici di Postgres che vogliono dire "dati sbagliati" (rispondiamo 400):
// 22001 testo troppo lungo, 22003 numero fuori limite, 22007/22008 data non valida,
// 23502 campo NOT NULL mancante, 23514 vincolo CHECK violato (es. durata 0).
const DATA_ERRORS = ["22001", "22003", "22007", "22008", "23502", "23514"];

export function notFound(req, res) {
  res.status(404).json({ error: "Rotta non trovata" });
}

// Riceve tutti gli errori lanciati nelle rotte (Express 5 lo fa anche per le funzioni async).
// I 4 parametri servono: è così che Express lo riconosce come gestore degli errori.
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "JSON non valido" });
  }
  if (DATA_ERRORS.includes(err.code)) {
    return res.status(400).json({ error: "Dati non validi" });
  }
  // Errore inatteso: lo stampo nel terminale per capire cosa è successo.
  console.error(err);
  res.status(500).json({ error: "Errore interno del server" });
}
