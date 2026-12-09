import { pool } from "../config/db.js";

export async function elenco() {
  const { rows } = await pool.query(
    "SELECT categoria_id, nome FROM categorie ORDER BY nome",
  );
  return rows;
}
