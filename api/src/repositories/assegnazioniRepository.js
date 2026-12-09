import { pool } from "../config/db.js";

// Le colonne della vista (vedi schema.sql). È una costante scritta da noi,
// non un dato dell'utente: inserirla nella query è sicuro.
const COLONNE = `assegnazione_id, corso_id, titolo, descrizione, categoria_id,
  categoria, durata_ore, obbligatorio, dipendente_id, dipendente,
  data_assegnazione, data_scadenza, data_completamento, stato`;

// Ogni filtro è facoltativo: se il parametro è null la condizione è sempre vera.
export async function elenco({ dipendenteId, stato, categoriaId, corsoId }) {
  const { rows } = await pool.query(
    `SELECT ${COLONNE}
     FROM vista_assegnazioni
     WHERE ($1::int IS NULL OR dipendente_id = $1)
       AND ($2::text IS NULL OR stato = $2)
       AND ($3::int IS NULL OR categoria_id = $3)
       AND ($4::int IS NULL OR corso_id = $4)
     ORDER BY data_scadenza`,
    [dipendenteId, stato, categoriaId, corsoId],
  );
  return rows;
}

export async function trovaPerId(id) {
  const { rows } = await pool.query(
    `SELECT ${COLONNE} FROM vista_assegnazioni WHERE assegnazione_id = $1`,
    [id],
  );
  return rows[0];
}

// Aggiorna solo se è ancora 'In corso' (una scaduta nel database è 'In corso').
// rowCount = righe cambiate: 0 vuol dire che era già Completato o Annullato.
export async function completa(id) {
  const { rowCount } = await pool.query(
    `UPDATE assegnazioni_corsi
     SET stato = 'Completato', data_completamento = CURRENT_DATE
     WHERE assegnazione_id = $1 AND stato = 'In corso'`,
    [id],
  );
  return rowCount;
}

// Lo stato non lo scrivo: il database mette da solo 'In corso' (DEFAULT).
// Restituisce l'id: poi rileggo l'assegnazione dalla vista, con tutti i dati.
export async function inserisci({
  corsoId,
  dipendenteId,
  dataAssegnazione,
  dataScadenza,
}) {
  const { rows } = await pool.query(
    `INSERT INTO assegnazioni_corsi (corso_id, dipendente_id, data_assegnazione, data_scadenza)
     VALUES ($1, $2, $3, $4)
     RETURNING assegnazione_id`,
    [corsoId, dipendenteId, dataAssegnazione, dataScadenza],
  );
  return rows[0].assegnazione_id;
}

// Come completa: cambia solo se è ancora 'In corso' (anche se scaduta).
// rowCount 0 = era già Completato o Annullato.
export async function annulla(id) {
  const { rowCount } = await pool.query(
    `UPDATE assegnazioni_corsi SET stato = 'Annullato'
     WHERE assegnazione_id = $1 AND stato = 'In corso'`,
    [id],
  );
  return rowCount;
}
