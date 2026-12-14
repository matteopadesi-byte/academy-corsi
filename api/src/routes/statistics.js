import { Router } from "express";
import { pool } from "../config.js";
import { authenticate, onlyManagers } from "../middlewares.js";
import { HttpError, parseFilterId } from "../utils.js";

// Rotte di /api/statistics: solo per il referente.
const router = Router();

// Per ogni mese (della data di assegnazione) e categoria: assegnazioni,
// completamenti e percentuale. Filtri facoltativi: month, categoryId, employeeId.
router.get("/academy", authenticate, onlyManagers, async (req, res) => {
  const { month } = req.query;
  // 4 cifre, un trattino, 2 cifre (es. 2026-10).
  if (month && !/^\d{4}-\d{2}$/.test(month)) {
    throw new HttpError(400, "Il mese deve essere nel formato AAAA-MM");
  }

  // - le annullate non si contano;
  // - count(*) FILTER (WHERE ...) conta solo le righe che rispettano la condizione;
  // - ::int e ::float danno numeri JavaScript (altrimenti pg li restituisce come testo);
  // - gli alias tra virgolette tengono le maiuscole (camelCase, come i campi JSON).
  const { rows } = await pool.query(
    `SELECT to_char(assigned_date, 'YYYY-MM') AS month,
            category,
            count(*)::int AS "assignmentCount",
            count(*) FILTER (WHERE status = 'Completato')::int AS "completedCount",
            round(count(*) FILTER (WHERE status = 'Completato') * 100.0 / count(*), 2)::float
              AS "completionRate"
     FROM assignments_view
     WHERE status <> 'Annullato'
       AND ($1::text IS NULL OR to_char(assigned_date, 'YYYY-MM') = $1)
       AND ($2::int IS NULL OR category_id = $2)
       AND ($3::int IS NULL OR employee_id = $3)
     GROUP BY month, category
     ORDER BY month, category`,
    [
      month || null,
      parseFilterId(req.query.categoryId),
      parseFilterId(req.query.employeeId),
    ],
  );
  res.json(rows);
});

export default router;
