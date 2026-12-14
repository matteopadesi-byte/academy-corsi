import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { apiGet, apiPost, apiPut } from "../api.js";

// Oggi nel formato AAAA-MM-GG, quello usato dai campi type="date".
function today() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() + "-" + month + "-" + day;
}

// Un solo form per assegnare e modificare un'assegnazione (solo referente),
// come CourseForm:
// /assignments/new      -> nessun id: nuova assegnazione
// /assignments/5/edit   -> id = "5": modifica
function AssignmentForm() {
  const { id } = useParams();
  const isEdit = id !== undefined;
  const navigate = useNavigate();

  const [employeeId, setEmployeeId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [assignedDate, setAssignedDate] = useState(today());
  const [dueDate, setDueDate] = useState("");
  const [employees, setEmployees] = useState([]);
  const [courses, setCourses] = useState([]);
  const [error, setError] = useState("");

  // Carica i dipendenti e SOLO i corsi attivi: un corso non attivo
  // non deve essere proposto per nuove assegnazioni (regola della traccia).
  // In modifica carica anche l'assegnazione e riempie il form.
  useEffect(() => {
    async function loadData() {
      try {
        const employeesData = await apiGet("/users/employees");
        const coursesData = await apiGet("/courses?active=true");
        setEmployees(employeesData);

        if (id !== undefined) {
          const assignment = await apiGet("/course-assignments/" + id);
          // I menu a tendina lavorano con il testo: converto gli id con String.
          setEmployeeId(String(assignment.employee_id));
          setCourseId(String(assignment.course_id));
          setAssignedDate(assignment.assigned_date);
          setDueDate(assignment.due_date);

          // Se il corso attuale è stato disattivato non è nell'elenco:
          // lo aggiungo, così si può tenere (il backend lo permette).
          const found = coursesData.some((course) => {
            return course.course_id === assignment.course_id;
          });
          if (!found) {
            coursesData.push({
              course_id: assignment.course_id,
              title: assignment.title + " (non attivo)",
            });
          }
        }
        setCourses(coursesData);
      } catch (err) {
        setError(err.message);
      }
    }

    loadData();
  }, [id]);

  // Parte quando il referente preme "Assegna" o "Salva".
  async function handleSubmit(e) {
    e.preventDefault(); // evita che la pagina si ricarichi

    // Gli id nei menu a tendina sono testo: all'API li mando come numeri.
    const assignment = {
      employeeId: Number(employeeId),
      courseId: Number(courseId),
      assignedDate: assignedDate,
      dueDate: dueDate,
    };

    try {
      if (isEdit) {
        await apiPut("/course-assignments/" + id, assignment);
      } else {
        await apiPost("/course-assignments", assignment);
      }
      alert(isEdit ? "Assegnazione modificata" : "Corso assegnato");
      navigate("/assignments");
    } catch (err) {
      // Es. "La scadenza non può essere precedente alla data di assegnazione"
      setError(err.message);
    }
  }

  return (
    <main>
      <Link to="/assignments">Torna alle assegnazioni</Link>
      <h1>{isEdit ? "Modifica assegnazione" : "Assegna un corso"}</h1>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="employee">Dipendente</label>
          <select
            id="employee"
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            required
          >
            <option value="">Scegli un dipendente</option>
            {employees.map((employee) => {
              return (
                <option key={employee.user_id} value={employee.user_id}>
                  {employee.last_name} {employee.first_name}
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label htmlFor="course">Corso (solo quelli attivi)</label>
          <select
            id="course"
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            required
          >
            <option value="">Scegli un corso</option>
            {courses.map((course) => {
              return (
                <option key={course.course_id} value={course.course_id}>
                  {course.title}
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label htmlFor="assignedDate">Data di assegnazione</label>
          <input
            id="assignedDate"
            type="date"
            value={assignedDate}
            onChange={(e) => setAssignedDate(e.target.value)}
            required
          />
        </div>

        <div>
          {/* min: il calendario non lascia scegliere una scadenza prima dell'assegnazione. */}
          <label htmlFor="dueDate">Scadenza</label>
          <input
            id="dueDate"
            type="date"
            min={assignedDate}
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            required
          />
        </div>

        <button type="submit">{isEdit ? "Salva" : "Assegna"}</button>
      </form>

      {error && <p role="alert">{error}</p>}
    </main>
  );
}

export default AssignmentForm;
