import { useEffect, useState } from "react";
import { Link } from "react-router";
import { apiGet } from "../api.js";
import { formatDate } from "../dates.js";

function MyCourses() {
  const [assignments, setAssignments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [dueFilter, setDueFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Quando la pagina si apre carica le mie assegnazioni e le categorie (una volta sola).
  // Il backend restituisce solo le assegnazioni dell'utente del token.
  useEffect(() => {
    async function loadData() {
      try {
        const assignmentsData = await apiGet("/course-assignments");
        const categoriesData = await apiGet("/categories");
        setAssignments(assignmentsData);
        setCategories(categoriesData);
      } catch (err) {
        setError(err.message);
      }
      setLoading(false);
    }

    loadData();
  }, []);

  // Riepilogo: conta su TUTTE le mie assegnazioni, non solo su quelle filtrate.
  const completedCount = assignments.filter((assignment) => {
    return assignment.status === "Completato";
  }).length;
  const toCompleteCount = assignments.filter((assignment) => {
    return assignment.status === "In corso" || assignment.status === "Scaduto";
  }).length;
  const expiredCount = assignments.filter((assignment) => {
    return assignment.status === "Scaduto";
  }).length;

  // Applica i filtri scelti. "" vuol dire "tutti".
  const filtered = assignments.filter((assignment) => {
    if (statusFilter === "Da completare") {
      if (assignment.status !== "In corso" && assignment.status !== "Scaduto") {
        return false;
      }
    } else if (statusFilter !== "" && assignment.status !== statusFilter) {
      return false;
    }
    // Il valore di un <select> è sempre testo: lo trasformo in numero per confrontarlo.
    if (
      categoryFilter !== "" &&
      assignment.category_id !== Number(categoryFilter)
    ) {
      return false;
    }
    // "Scadenza entro": le date "AAAA-MM-GG" si confrontano bene anche come testo.
    if (dueFilter !== "" && assignment.due_date > dueFilter) {
      return false;
    }
    return true;
  });

  return (
    <main className="wide">
      <h1>I miei corsi</h1>

      {loading && <p>Caricamento...</p>}
      {error && <p role="alert">{error}</p>}

      {!loading && !error && (
        <>
          <p>
            Completati: <strong>{completedCount}</strong> - Da completare:{" "}
            <strong>{toCompleteCount}</strong> (di cui scaduti:{" "}
            <strong>{expiredCount}</strong>)
          </p>

          <div className="filters">
            <label htmlFor="status">Stato</label>
            <select
              id="status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Tutti</option>
              <option value="Da completare">
                Da completare (in corso o scaduti)
              </option>
              <option value="In corso">In corso</option>
              <option value="Scaduto">Scaduto</option>
              <option value="Completato">Completato</option>
              <option value="Annullato">Annullato</option>
            </select>

            <label htmlFor="category">Categoria</label>
            <select
              id="category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">Tutte</option>
              {categories.map((category) => {
                return (
                  <option
                    key={category.category_id}
                    value={category.category_id}
                  >
                    {category.name}
                  </option>
                );
              })}
            </select>

            <label htmlFor="due">Scadenza entro il</label>
            <input
              id="due"
              type="date"
              value={dueFilter}
              onChange={(e) => setDueFilter(e.target.value)}
            />
          </div>

          {/* "=== 0" dà true o false: così evitiamo la trappola dello 0. */}
          {filtered.length === 0 && <p>Nessun corso trovato</p>}

          {filtered.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>Corso</th>
                  <th>Categoria</th>
                  <th>Ore</th>
                  <th>Assegnato il</th>
                  <th>Scadenza</th>
                  <th>Stato</th>
                  <th>Completato il</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((assignment) => {
                  return (
                    <tr key={assignment.assignment_id}>
                      <td>
                        {/* Il titolo porta al dettaglio, dove si può completare. */}
                        <Link to={"/my-courses/" + assignment.assignment_id}>
                          {assignment.title}
                        </Link>
                      </td>
                      <td>{assignment.category}</td>
                      <td>{assignment.duration_hours}</td>
                      <td>{formatDate(assignment.assigned_date)}</td>
                      <td>{formatDate(assignment.due_date)}</td>
                      <td data-status={assignment.status}>
                        {assignment.status}
                      </td>
                      <td>{formatDate(assignment.completed_date)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </>
      )}
    </main>
  );
}

export default MyCourses;
