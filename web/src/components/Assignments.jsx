import { useEffect, useState } from "react";
import { Link } from "react-router";
import { apiDelete, apiGet, apiPut } from "../api.js";
import { formatDate } from "../dates.js";

// Tutte le assegnazioni (solo referente): filtri per dipendente, corso,
// categoria e stato, link "Modifica", pulsanti "Annulla" ed "Elimina".
function Assignments() {
  const [assignments, setAssignments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Gli elenchi per i menu a tendina dei filtri: li carico una volta.
  useEffect(() => {
    async function loadLists() {
      try {
        const employeesData = await apiGet("/users/employees");
        const coursesData = await apiGet("/courses");
        const categoriesData = await apiGet("/categories");
        setEmployees(employeesData);
        setCourses(coursesData);
        setCategories(categoriesData);
      } catch (err) {
        setError(err.message);
      }
    }

    loadLists();
  }, []);

  // Le assegnazioni le chiedo all'API con i filtri scelti.
  // Ogni volta che cambia un filtro, useEffect riparte e ricarica l'elenco.
  useEffect(() => {
    async function loadAssignments() {
      // Un filtro vuoto non si aggiunge: per il backend vuol dire "tutti".
      let path = "/course-assignments?";
      if (employeeFilter !== "") {
        path = path + "employeeId=" + employeeFilter + "&";
      }
      if (courseFilter !== "") {
        path = path + "courseId=" + courseFilter + "&";
      }
      if (categoryFilter !== "") {
        path = path + "categoryId=" + categoryFilter + "&";
      }
      if (statusFilter !== "") {
        // encodeURIComponent: "In corso" ha uno spazio, nell'URL diventa "In%20corso".
        path = path + "status=" + encodeURIComponent(statusFilter);
      }

      try {
        const data = await apiGet(path);
        setAssignments(data);
        setError(""); // dati arrivati: tolgo un eventuale errore precedente
      } catch (err) {
        setError(err.message);
      }
      setLoading(false);
    }

    loadAssignments();
  }, [employeeFilter, courseFilter, categoryFilter, statusFilter]);

  // Parte quando il referente preme "Annulla".
  async function cancel(id) {
    if (!confirm("Vuoi annullare questa assegnazione?")) {
      return;
    }

    try {
      // Il backend restituisce l'assegnazione aggiornata (stato Annullato).
      const updated = await apiPut("/course-assignments/" + id + "/cancel", {});

      // Sostituisco solo quella riga nell'elenco, senza ricaricare la pagina.
      setAssignments(
        assignments.map((assignment) => {
          if (assignment.assignment_id === id) {
            return updated;
          }
          return assignment;
        }),
      );
      setError("");
      setMessage("Assegnazione annullata");
    } catch (err) {
      // Es. 409 "Si può annullare solo un'assegnazione In corso o Scaduta"
      setMessage("");
      setError(err.message);
    }
  }

  // Parte quando il referente preme "Elimina" (assegnazione creata per errore).
  async function remove(id) {
    if (!confirm("Vuoi eliminare definitivamente questa assegnazione?")) {
      return;
    }

    try {
      await apiDelete("/course-assignments/" + id);
      // Tolgo la riga dall'elenco: filter tiene tutte tranne quella eliminata.
      setAssignments(
        assignments.filter((assignment) => {
          return assignment.assignment_id !== id;
        }),
      );
      setError("");
      setMessage("Assegnazione eliminata");
    } catch (err) {
      // Es. 409 "Un'assegnazione completata non si può eliminare"
      setMessage("");
      setError(err.message);
    }
  }

  return (
    <main className="wide">
      <h1>Assegnazioni</h1>
      <Link to="/assignments/new">Assegna un corso</Link>

      {error && <p role="alert">{error}</p>}
      {message && <p className="success">{message}</p>}

      <div className="filters">
        <label htmlFor="employee">Dipendente</label>
        <select
          id="employee"
          value={employeeFilter}
          onChange={(e) => setEmployeeFilter(e.target.value)}
        >
          <option value="">Tutti</option>
          {employees.map((employee) => {
            return (
              <option key={employee.user_id} value={employee.user_id}>
                {employee.last_name} {employee.first_name}
              </option>
            );
          })}
        </select>

        <label htmlFor="course">Corso</label>
        <select
          id="course"
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
        >
          <option value="">Tutti</option>
          {courses.map((course) => {
            return (
              <option key={course.course_id} value={course.course_id}>
                {course.title}
              </option>
            );
          })}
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
              <option key={category.category_id} value={category.category_id}>
                {category.name}
              </option>
            );
          })}
        </select>

        <label htmlFor="status">Stato</label>
        <select
          id="status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">Tutti</option>
          <option value="In corso">In corso</option>
          <option value="Scaduto">Scaduto</option>
          <option value="Completato">Completato</option>
          <option value="Annullato">Annullato</option>
        </select>
      </div>

      {loading && <p>Caricamento...</p>}

      {/* "=== 0" dà true o false: così evitiamo la trappola dello 0. */}
      {!loading && !error && assignments.length === 0 && (
        <p>Nessuna assegnazione trovata</p>
      )}

      {assignments.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Dipendente</th>
              <th>Corso</th>
              <th>Categoria</th>
              <th>Assegnato il</th>
              <th>Scadenza</th>
              <th>Stato</th>
              <th>Completato il</th>
              <th>Azioni</th>
            </tr>
          </thead>
          <tbody>
            {assignments.map((assignment) => {
              return (
                <tr key={assignment.assignment_id}>
                  <td>{assignment.employee}</td>
                  <td>{assignment.title}</td>
                  <td>{assignment.category}</td>
                  <td>{formatDate(assignment.assigned_date)}</td>
                  <td>{formatDate(assignment.due_date)}</td>
                  <td data-status={assignment.status}>{assignment.status}</td>
                  <td>{formatDate(assignment.completed_date)}</td>
                  <td>
                    {/* Si può modificare o annullare solo ciò che non è ancora completato o annullato. */}
                    {(assignment.status === "In corso" ||
                      assignment.status === "Scaduto") && (
                      <>
                        <Link
                          to={
                            "/assignments/" + assignment.assignment_id + "/edit"
                          }
                        >
                          Modifica
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            cancel(assignment.assignment_id);
                          }}
                        >
                          Annulla
                        </button>
                      </>
                    )}
                    {/* "Elimina" non c'è per i completati: sono lo storico del dipendente. */}
                    {assignment.status !== "Completato" && (
                      <button
                        type="button"
                        className="danger"
                        onClick={() => {
                          remove(assignment.assignment_id);
                        }}
                      >
                        Elimina
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </main>
  );
}

export default Assignments;
