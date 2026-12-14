import { useEffect, useState } from "react";
import { Link } from "react-router";
import { apiDelete, apiGet, apiPut } from "../api.js";

// Catalogo dei corsi (solo referente): elenco con filtri, modifica, disattiva, elimina.
function Courses() {
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Le categorie servono solo per il menu a tendina: le carico una volta.
  useEffect(() => {
    async function loadCategories() {
      try {
        const data = await apiGet("/categories");
        setCategories(data);
      } catch (err) {
        setError(err.message);
      }
    }

    loadCategories();
  }, []);

  // I corsi li chiedo all'API con i filtri scelti (es. /courses?categoryId=4&active=true).
  // Ogni volta che cambia un filtro, useEffect riparte e ricarica l'elenco.
  useEffect(() => {
    async function loadCourses() {
      // Un filtro vuoto non si aggiunge: per il backend vuol dire "tutti".
      let path = "/courses?";
      if (categoryFilter !== "") {
        path = path + "categoryId=" + categoryFilter + "&";
      }
      if (activeFilter !== "") {
        path = path + "active=" + activeFilter;
      }

      try {
        const data = await apiGet(path);
        setCourses(data);
        setError(""); // dati arrivati: tolgo un eventuale errore precedente
      } catch (err) {
        // Es. un dipendente che scrive /courses a mano: "Operazione non consentita..."
        setError(err.message);
      }
      setLoading(false);
    }

    loadCourses();
  }, [categoryFilter, activeFilter]);

  // Parte quando il referente preme "Disattiva".
  async function deactivate(id) {
    try {
      await apiPut("/courses/" + id + "/deactivate", {});
      // Aggiorno solo quel corso nell'elenco, senza ricaricare la pagina:
      // { ...course, active: false } è una copia del corso con "active" cambiato.
      setCourses(
        courses.map((course) => {
          if (course.course_id === id) {
            return { ...course, active: false };
          }
          return course;
        }),
      );
      setError("");
      setMessage("Corso disattivato: non si potrà più assegnare");
    } catch (err) {
      setMessage("");
      setError(err.message);
    }
  }

  // Parte quando il referente preme "Elimina".
  async function remove(id) {
    if (!confirm("Vuoi eliminare definitivamente questo corso?")) {
      return;
    }

    try {
      await apiDelete("/courses/" + id);
      // Tolgo il corso dall'elenco: filter tiene tutti tranne quello eliminato.
      setCourses(
        courses.filter((course) => {
          return course.course_id !== id;
        }),
      );
      setError("");
      setMessage("Corso eliminato");
    } catch (err) {
      // Es. 409 "Il corso ha delle assegnazioni: non si può eliminare..."
      setMessage("");
      setError(err.message);
    }
  }

  return (
    <main className="wide">
      <h1>Catalogo corsi</h1>
      <Link to="/courses/new">Nuovo corso</Link>

      {error && <p role="alert">{error}</p>}
      {message && <p className="success">{message}</p>}

      <div className="filters">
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

        <label htmlFor="active">Stato del corso</label>
        <select
          id="active"
          value={activeFilter}
          onChange={(e) => setActiveFilter(e.target.value)}
        >
          <option value="">Tutti</option>
          <option value="true">Attivi</option>
          <option value="false">Non attivi</option>
        </select>
      </div>

      {loading && <p>Caricamento...</p>}

      {/* "=== 0" dà true o false: così evitiamo la trappola dello 0. */}
      {!loading && !error && courses.length === 0 && (
        <p>Nessun corso trovato</p>
      )}

      {courses.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Corso</th>
              <th>Categoria</th>
              <th>Ore</th>
              <th>Obbligatorio</th>
              <th>Stato</th>
              <th>Azioni</th>
            </tr>
          </thead>
          <tbody>
            {courses.map((course) => {
              return (
                <tr key={course.course_id}>
                  <td>
                    <strong>{course.title}</strong>
                    <br />
                    {course.description}
                  </td>
                  <td>{course.category}</td>
                  <td>{course.duration_hours}</td>
                  <td>{course.mandatory ? "Sì" : "No"}</td>
                  <td data-status={course.active ? "Attivo" : "Non attivo"}>
                    {course.active ? "Attivo" : "Non attivo"}
                  </td>
                  <td>
                    <Link to={"/courses/" + course.course_id + "/edit"}>
                      Modifica
                    </Link>
                    {/* "Disattiva" compare solo se il corso è ancora attivo. */}
                    {course.active && (
                      <button
                        type="button"
                        onClick={() => {
                          deactivate(course.course_id);
                        }}
                      >
                        Disattiva
                      </button>
                    )}
                    {/* "Elimina" c'è sempre: se il corso ha assegnazioni il backend risponde 409. */}
                    <button
                      type="button"
                      className="danger"
                      onClick={() => {
                        remove(course.course_id);
                      }}
                    >
                      Elimina
                    </button>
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

export default Courses;
