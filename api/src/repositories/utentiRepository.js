import { pool } from "../config/db.js";

// Nel repository ci sono solo le query. $1, $2... sono parametri:
// i valori viaggiano separati dalla query, così non c'è SQL injection.

export async function trovaPerId(id) {
  const { rows } = await pool.query(
    "SELECT utente_id, nome, cognome, email, ruolo FROM utenti WHERE utente_id = $1",
    [id],
  );
  return rows[0];
}

export async function trovaPerEmailConHash(email) {
  const { rows } = await pool.query(
    "SELECT utente_id, email, ruolo, password_hash FROM utenti WHERE lower(email) = lower($1)",
    [email],
  );
  return rows[0];
}

// RETURNING restituisce la riga appena creata (senza hash) senza una seconda query.
export async function inserisci({ nome, cognome, email, passwordHash, ruolo }) {
  const { rows } = await pool.query(
    `INSERT INTO utenti (nome, cognome, email, password_hash, ruolo)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING utente_id, nome, cognome, email, ruolo`,
    [nome, cognome, email, passwordHash, ruolo],
  );
  return rows[0];
}

// Solo i dipendenti (per il menu "Assegna a" e per il filtro). Niente hash.
export async function trovaDipendenti() {
  const { rows } = await pool.query(
    `SELECT utente_id, nome, cognome, email FROM utenti
     WHERE ruolo = 'Dipendente'
     ORDER BY cognome, nome`,
  );
  return rows;
}
