import { pool } from '../config/db.js';

export async function trovaPerId(id) {
  const { rows } = await pool.query(
    'SELECT utente_id, nome, cognome, email, ruolo FROM utenti WHERE utente_id = $1',
    [id]
  );
  return rows[0];
}

export async function trovaPerEmailConHash(email) {
  const { rows } = await pool.query(
    'SELECT utente_id, email, ruolo, password_hash FROM utenti WHERE lower(email) = lower($1)',
    [email]
  );
  return rows[0];
}

export async function inserisci({ nome, cognome, email, passwordHash }) {
  const { rows } = await pool.query(
    `INSERT INTO utenti (nome, cognome, email, password_hash)
     VALUES ($1, $2, $3, $4)
     RETURNING utente_id, nome, cognome, email, ruolo`,
    [nome, cognome, email, passwordHash]
  );
  return rows[0];
}
