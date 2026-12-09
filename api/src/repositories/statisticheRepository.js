import { pool } from "../config/db.js";

// Per ogni mese (della data di assegnazione) e categoria: quante assegnazioni,
// quante completate e la percentuale. Le annullate non si contano.
// - to_char(..., 'YYYY-MM') trasforma la data nel mese, es. "2026-10";
// - count(*) FILTER (WHERE ...) conta solo le righe che rispettano la condizione;
// - ::int e ::float trasformano i risultati in numeri JavaScript (altrimenti pg li dà come testo);
// - gli alias tra virgolette tengono le maiuscole: sono i nomi della risposta d'esempio della traccia.
// I filtri sono facoltativi: se il parametro è null la condizione è sempre vera.
export async function academy({ mese, categoriaId, dipendenteId }) {
  const { rows } = await pool.query(
    `SELECT to_char(data_assegnazione, 'YYYY-MM') AS mese,
            categoria,
            count(*)::int AS "numeroAssegnazioni",
            count(*) FILTER (WHERE stato = 'Completato')::int AS "numeroCompletamenti",
            round(count(*) FILTER (WHERE stato = 'Completato') * 100.0 / count(*), 2)::float
              AS "percentualeCompletamento"
     FROM vista_assegnazioni
     WHERE stato <> 'Annullato'
       AND ($1::text IS NULL OR to_char(data_assegnazione, 'YYYY-MM') = $1)
       AND ($2::int IS NULL OR categoria_id = $2)
       AND ($3::int IS NULL OR dipendente_id = $3)
     GROUP BY mese, categoria
     ORDER BY mese, categoria`,
    [mese, categoriaId, dipendenteId],
  );
  return rows;
}
