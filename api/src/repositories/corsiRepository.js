import { pool } from "../config/db.js";

// Le colonne del corso più il nome della categoria (dalla JOIN).
// È una costante scritta da noi: inserirla nella query è sicuro.
const SELECT_CORSI = `SELECT c.corso_id, c.titolo, c.descrizione, c.categoria_id,
         cat.nome AS categoria, c.durata_ore, c.obbligatorio, c.attivo
  FROM corsi c
  JOIN categorie cat ON cat.categoria_id = c.categoria_id`;

// Filtri facoltativi: se il parametro è null la condizione è sempre vera.
export async function elenco({ categoriaId, attivo }) {
  const { rows } = await pool.query(
    `${SELECT_CORSI}
     WHERE ($1::int IS NULL OR c.categoria_id = $1)
       AND ($2::boolean IS NULL OR c.attivo = $2)
     ORDER BY c.titolo`,
    [categoriaId, attivo],
  );
  return rows;
}

export async function trovaPerId(id) {
  const { rows } = await pool.query(`${SELECT_CORSI} WHERE c.corso_id = $1`, [
    id,
  ]);
  return rows[0];
}

export async function inserisci({
  titolo,
  descrizione,
  categoriaId,
  durataOre,
  obbligatorio,
  attivo,
}) {
  const { rows } = await pool.query(
    `INSERT INTO corsi (titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING corso_id, titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo`,
    [titolo, descrizione, categoriaId, durataOre, obbligatorio, attivo],
  );
  return rows[0];
}

// Se il corso non esiste non cambia nessuna riga e rows[0] è undefined.
export async function modifica(
  id,
  { titolo, descrizione, categoriaId, durataOre, obbligatorio, attivo },
) {
  const { rows } = await pool.query(
    `UPDATE corsi
     SET titolo = $2, descrizione = $3, categoria_id = $4,
         durata_ore = $5, obbligatorio = $6, attivo = $7
     WHERE corso_id = $1
     RETURNING corso_id, titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo`,
    [id, titolo, descrizione, categoriaId, durataOre, obbligatorio, attivo],
  );
  return rows[0];
}

export async function disattiva(id) {
  const { rows } = await pool.query(
    `UPDATE corsi SET attivo = false
     WHERE corso_id = $1
     RETURNING corso_id, titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo`,
    [id],
  );
  return rows[0];
}

// rowCount = righe cancellate: 0 vuol dire che il corso non esiste.
export async function elimina(id) {
  const { rowCount } = await pool.query(
    "DELETE FROM corsi WHERE corso_id = $1",
    [id],
  );
  return rowCount;
}
