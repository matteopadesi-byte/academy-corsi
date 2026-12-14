import { Router } from "express";
import { pool } from "../config.js";
import { authenticate, onlyManagers } from "../middlewares.js";
import { HttpError, isValidText, parseFilterId, parseId } from "../utils.js";

// Rotte di /api/courses: il catalogo, tutto solo per il referente.
const router = Router();
router.use(authenticate, onlyManagers);

// ===== Query e controlli comuni =====

// I dati del corso con il nome della categoria. Sono costanti scritte da noi,
// non dati dell'utente: inserirle nella query è sicuro.
const SELECT_COURSES = `SELECT c.course_id, c.title, c.description, c.category_id,
         cat.name AS category, c.duration_hours, c.mandatory, c.active
  FROM courses c
  JOIN categories cat ON cat.category_id = c.category_id`;
const COURSE_COLUMNS =
  "course_id, title, description, category_id, duration_hours, mandatory, active";

// Validazioni del form (crea e modifica): titolo, categoria, durata > 0.
function parseCourse(data) {
  if (!isValidText(data.title)) {
    throw new HttpError(400, "Il titolo è obbligatorio");
  }
  const categoryId = Number(data.categoryId);
  if (!Number.isInteger(categoryId) || categoryId < 1) {
    throw new HttpError(400, "La categoria è obbligatoria");
  }
  const durationHours = Number(data.durationHours);
  if (!Number.isInteger(durationHours) || durationHours <= 0) {
    throw new HttpError(
      400,
      "La durata deve essere un numero intero di ore maggiore di zero",
    );
  }
  // L'ordine è quello dei parametri $1, $2... delle query INSERT e UPDATE.
  return [
    data.title.trim(),
    typeof data.description === "string" ? data.description.trim() : "",
    categoryId,
    durationHours,
    data.mandatory === true,
    data.active !== false, // un corso nuovo è attivo, salvo false esplicito
  ];
}

// ===== Lettura =====

router.get("/", async (req, res) => {
  const { active } = req.query;
  if (active && active !== "true" && active !== "false") {
    throw new HttpError(400, "Il filtro attivo deve essere true o false");
  }
  // Filtri facoltativi: se il parametro è null la condizione è sempre vera.
  const { rows } = await pool.query(
    `${SELECT_COURSES}
     WHERE ($1::int IS NULL OR c.category_id = $1)
       AND ($2::boolean IS NULL OR c.active = $2)
     ORDER BY c.title`,
    [parseFilterId(req.query.categoryId), active ? active === "true" : null],
  );
  res.json(rows);
});

router.get("/:id", async (req, res) => {
  const { rows } = await pool.query(
    `${SELECT_COURSES} WHERE c.course_id = $1`,
    [parseId(req.params.id)],
  );
  if (!rows[0]) {
    throw new HttpError(404, "Corso non trovato");
  }
  res.json(rows[0]);
});

// ===== Crea e modifica =====

router.post("/", async (req, res) => {
  const values = parseCourse(req.body ?? {});
  try {
    const { rows } = await pool.query(
      `INSERT INTO courses (title, description, category_id, duration_hours, mandatory, active)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${COURSE_COLUMNS}`,
      values,
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    // 23503 = chiave esterna violata: la categoria indicata non esiste.
    if (err.code === "23503") {
      throw new HttpError(400, "Categoria non esistente");
    }
    throw err;
  }
});

router.put("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const values = parseCourse(req.body ?? {});
  try {
    const { rows } = await pool.query(
      `UPDATE courses
       SET title = $2, description = $3, category_id = $4,
           duration_hours = $5, mandatory = $6, active = $7
       WHERE course_id = $1
       RETURNING ${COURSE_COLUMNS}`,
      [id, ...values],
    );
    if (!rows[0]) {
      throw new HttpError(404, "Corso non trovato");
    }
    res.json(rows[0]);
  } catch (err) {
    if (err.code === "23503") {
      throw new HttpError(400, "Categoria non esistente");
    }
    throw err;
  }
});

// ===== Disattiva ed elimina =====

// Un corso disattivato resta nel catalogo ma non si può più assegnare.
router.put("/:id/deactivate", async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE courses SET active = false
     WHERE course_id = $1
     RETURNING ${COURSE_COLUMNS}`,
    [parseId(req.params.id)],
  );
  if (!rows[0]) {
    throw new HttpError(404, "Corso non trovato");
  }
  res.json(rows[0]);
});

router.delete("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  try {
    const { rowCount } = await pool.query(
      "DELETE FROM courses WHERE course_id = $1",
      [id],
    );
    if (rowCount === 0) {
      throw new HttpError(404, "Corso non trovato");
    }
    res.status(204).end();
  } catch (err) {
    // 23503 qui vuol dire: ci sono assegnazioni che puntano al corso.
    // La regola della traccia la garantisce la chiave esterna in schema.sql.
    if (err.code === "23503") {
      throw new HttpError(
        409,
        "Il corso ha delle assegnazioni: non si può eliminare, puoi solo disattivarlo",
      );
    }
    throw err;
  }
});

export default router;
