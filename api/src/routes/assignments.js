import { Router } from "express";
import { pool } from "../config.js";
import { authenticate, onlyEmployees, onlyManagers } from "../middlewares.js";
import { HttpError, isValidText, parseFilterId, parseId } from "../utils.js";

// Rotte di /api/course-assignments: tutte richiedono il login.
// Elenco e dettaglio per entrambi i ruoli, completa per il dipendente,
// assegna, modifica, annulla ed elimina per il referente.
const router = Router();
router.use(authenticate);

// ===== Query e controlli comuni =====

// Gli stati restano in italiano: sono i valori salvati e mostrati nell'app.
const STATUSES = ["In corso", "Completato", "Scaduto", "Annullato"];

// Si legge sempre dalla vista (schema.sql): ha i dati di corso e dipendente
// e lo stato "Scaduto" già calcolato.
const COLUMNS = `assignment_id, course_id, title, description, category_id,
  category, duration_hours, mandatory, employee_id, employee,
  assigned_date, due_date, completed_date, status`;

async function getAssignment(id) {
  const { rows } = await pool.query(
    `SELECT ${COLUMNS} FROM assignments_view WHERE assignment_id = $1`,
    [id],
  );
  return rows[0];
}

// Per un dipendente l'assegnazione di un altro "non esiste": 404.
async function findAllowed(user, idText) {
  const assignment = await getAssignment(parseId(idText));
  const notMine =
    user.role === "Dipendente" && assignment?.employee_id !== user.id;
  if (!assignment || notMine) {
    throw new HttpError(404, "Assegnazione non trovata");
  }
  return assignment;
}

// Controlli comuni ad "assegna" (POST) e "modifica" (PUT).
// Restituisce i valori pronti per la query: [courseId, employeeId, assignedDate, dueDate].
// currentCourseId: in modifica, il corso attuale si può tenere anche se ora non è attivo.
async function parseAssignment(data, currentCourseId = null) {
  const courseId = Number(data.courseId);
  if (!Number.isInteger(courseId) || courseId < 1) {
    throw new HttpError(400, "Il corso è obbligatorio");
  }
  const employeeId = Number(data.employeeId);
  if (!Number.isInteger(employeeId) || employeeId < 1) {
    throw new HttpError(400, "Il dipendente è obbligatorio");
  }
  if (!isValidText(data.assignedDate) || !isValidText(data.dueDate)) {
    throw new HttpError(
      400,
      "Data di assegnazione e scadenza sono obbligatorie",
    );
  }
  // Le date "AAAA-MM-GG" si possono confrontare anche come testo.
  if (data.dueDate < data.assignedDate) {
    throw new HttpError(
      400,
      "La scadenza non può essere precedente alla data di assegnazione",
    );
  }

  // Il corso deve esistere ed essere attivo (regola della traccia).
  const course = await pool.query(
    "SELECT active FROM courses WHERE course_id = $1",
    [courseId],
  );
  if (course.rows.length === 0) {
    throw new HttpError(400, "Corso non esistente");
  }
  if (!course.rows[0].active && courseId !== currentCourseId) {
    throw new HttpError(409, "Il corso non è attivo: non si può assegnare");
  }

  // Chi riceve il corso deve essere un dipendente.
  const user = await pool.query("SELECT role FROM users WHERE user_id = $1", [
    employeeId,
  ]);
  if (user.rows[0]?.role !== "Dipendente") {
    throw new HttpError(400, "Il corso si può assegnare solo a un dipendente");
  }

  return [courseId, employeeId, data.assignedDate, data.dueDate];
}

// ===== Elenco e dettaglio (dipendente: solo le sue; referente: tutte) =====

router.get("/", async (req, res) => {
  const { status } = req.query;
  if (status && !STATUSES.includes(status)) {
    throw new HttpError(400, "Stato non valido");
  }
  // Il dipendente vede SOLO le sue: l'id lo prendo dal token, non dall'URL.
  const employeeId =
    req.user.role === "Dipendente"
      ? req.user.id
      : parseFilterId(req.query.employeeId);

  // Filtri facoltativi: se il parametro è null la condizione è sempre vera.
  const { rows } = await pool.query(
    `SELECT ${COLUMNS}
     FROM assignments_view
     WHERE ($1::int IS NULL OR employee_id = $1)
       AND ($2::text IS NULL OR status = $2)
       AND ($3::int IS NULL OR category_id = $3)
       AND ($4::int IS NULL OR course_id = $4)
     ORDER BY due_date`,
    [
      employeeId,
      status || null,
      parseFilterId(req.query.categoryId),
      parseFilterId(req.query.courseId),
    ],
  );
  res.json(rows);
});

router.get("/:id", async (req, res) => {
  res.json(await findAllowed(req.user, req.params.id));
});

// ===== Dipendente: completa =====

router.put("/:id/complete", onlyEmployees, async (req, res) => {
  const assignment = await findAllowed(req.user, req.params.id);
  // Cambia solo se è ancora 'In corso' (una scaduta nel database è 'In corso').
  // rowCount = righe cambiate: 0 vuol dire che era già Completato o Annullato.
  const { rowCount } = await pool.query(
    `UPDATE course_assignments
     SET status = 'Completato', completed_date = CURRENT_DATE
     WHERE assignment_id = $1 AND status = 'In corso'`,
    [assignment.assignment_id],
  );
  if (rowCount === 0) {
    throw new HttpError(
      409,
      "Si può completare solo un corso In corso o Scaduto",
    );
  }
  res.json(await getAssignment(assignment.assignment_id));
});

// ===== Referente: assegna, modifica, annulla ed elimina =====

router.post("/", onlyManagers, async (req, res) => {
  const values = await parseAssignment(req.body ?? {});
  // Lo stato non lo scrivo: il database mette 'In corso' (DEFAULT).
  const { rows } = await pool.query(
    `INSERT INTO course_assignments (course_id, employee_id, assigned_date, due_date)
     VALUES ($1, $2, $3, $4)
     RETURNING assignment_id`,
    values,
  );
  res.status(201).json(await getAssignment(rows[0].assignment_id));
});

// Modifica corso, dipendente e date: solo se è ancora 'In corso' (anche se scaduta).
router.put("/:id", onlyManagers, async (req, res) => {
  const assignment = await findAllowed(req.user, req.params.id);
  const values = await parseAssignment(req.body ?? {}, assignment.course_id);
  const { rowCount } = await pool.query(
    `UPDATE course_assignments
     SET course_id = $1, employee_id = $2, assigned_date = $3, due_date = $4
     WHERE assignment_id = $5 AND status = 'In corso'`,
    [...values, assignment.assignment_id],
  );
  if (rowCount === 0) {
    throw new HttpError(
      409,
      "Si può modificare solo un'assegnazione In corso o Scaduta",
    );
  }
  res.json(await getAssignment(assignment.assignment_id));
});

// Annullare: l'assegnazione resta nello storico come Annullato.
router.put("/:id/cancel", onlyManagers, async (req, res) => {
  const assignment = await findAllowed(req.user, req.params.id);
  // Come completa: cambia solo se è ancora 'In corso' (anche se scaduta).
  const { rowCount } = await pool.query(
    `UPDATE course_assignments SET status = 'Annullato'
     WHERE assignment_id = $1 AND status = 'In corso'`,
    [assignment.assignment_id],
  );
  if (rowCount === 0) {
    throw new HttpError(
      409,
      "Si può annullare solo un'assegnazione In corso o Scaduta",
    );
  }
  res.json(await getAssignment(assignment.assignment_id));
});

// Eliminare: per un'assegnazione creata per errore, sparisce davvero.
// Una completata no: è lo storico della formazione del dipendente.
router.delete("/:id", onlyManagers, async (req, res) => {
  const assignment = await findAllowed(req.user, req.params.id);
  const { rowCount } = await pool.query(
    `DELETE FROM course_assignments
     WHERE assignment_id = $1 AND status <> 'Completato'`,
    [assignment.assignment_id],
  );
  if (rowCount === 0) {
    throw new HttpError(409, "Un'assegnazione completata non si può eliminare");
  }
  res.status(204).end();
});

export default router;
