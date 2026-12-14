import { Router } from "express";
import { pool } from "../config.js";
import { authenticate, onlyManagers } from "../middlewares.js";
import {
  HttpError,
  checkPassword,
  hashPassword,
  isValidText,
  signToken,
} from "../utils.js";

// Rotte di /api/users: registrazione, login, profilo, elenco dei dipendenti.
const router = Router();

// ===== Funzioni di supporto =====

// La riga del database diventa l'oggetto mandato al frontend: mai l'hash della password.
function toUser(row) {
  return {
    id: row.user_id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    role: row.role,
  };
}

// ===== Rotte pubbliche (senza token) =====

router.post("/register", async (req, res) => {
  const { firstName, lastName, email, password, role } = req.body ?? {};

  if (!isValidText(firstName) || !isValidText(lastName)) {
    throw new HttpError(400, "Nome e cognome sono obbligatori");
  }
  if (!isValidText(email) || !email.includes("@")) {
    throw new HttpError(400, "Email non valida");
  }
  if (typeof password !== "string" || password.length < 8) {
    throw new HttpError(400, "La password deve avere almeno 8 caratteri");
  }
  // Ruolo scelto dall'utente: va bene per la prova, in un'app reale no.
  if (role !== "Dipendente" && role !== "Referente") {
    throw new HttpError(400, "Il ruolo deve essere Dipendente o Referente");
  }

  const passwordHash = await hashPassword(password);
  try {
    const { rows } = await pool.query(
      `INSERT INTO users (first_name, last_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING user_id, first_name, last_name, email, role`,
      [firstName.trim(), lastName.trim(), email.trim(), passwordHash, role],
    );
    res.status(201).json(toUser(rows[0]));
  } catch (err) {
    // 23505 = valore doppio sul vincolo UNIQUE dell'email.
    if (err.code === "23505") {
      throw new HttpError(409, "Email già registrata");
    }
    throw err;
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string") {
    throw new HttpError(400, "Email e password sono obbligatorie");
  }

  const { rows } = await pool.query(
    `SELECT user_id, email, role, password_hash FROM users
     WHERE lower(email) = lower($1)`,
    [email],
  );
  const user = rows[0];

  // Stesso messaggio se l'email non esiste o la password è sbagliata:
  // così non si scopre quali email sono registrate.
  if (!user || !(await checkPassword(password, user.password_hash))) {
    throw new HttpError(401, "Credenziali non valide");
  }

  res.json({
    token: signToken(user),
    user: { id: user.user_id, email: user.email, role: user.role },
  });
});

// ===== Rotte con il login =====

router.get("/me", authenticate, async (req, res) => {
  const { rows } = await pool.query(
    "SELECT user_id, first_name, last_name, email, role FROM users WHERE user_id = $1",
    [req.user.id],
  );
  if (!rows[0]) {
    throw new HttpError(401, "Token non valido");
  }
  res.json(toUser(rows[0]));
});

// Per i menu "Dipendente" del referente (assegna, filtri, statistiche).
router.get("/employees", authenticate, onlyManagers, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT user_id, first_name, last_name, email FROM users
     WHERE role = 'Dipendente'
     ORDER BY last_name, first_name`,
  );
  res.json(rows);
});

export default router;
