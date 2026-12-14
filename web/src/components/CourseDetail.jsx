import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { apiGet, apiPut } from "../api.js";
import { formatDate } from "../dates.js";

function CourseDetail() {
  // L'id dell'assegnazione arriva dall'URL: /my-courses/5 -> id = "5"
  const { id } = useParams();

  const [assignment, setAssignment] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Carica l'assegnazione quando la pagina si apre.
  // Se è di un altro dipendente, il backend risponde 404 e mostriamo l'errore.
  useEffect(() => {
    async function loadAssignment() {
      try {
        const data = await apiGet("/course-assignments/" + id);
        setAssignment(data);
      } catch (err) {
        setError(err.message);
      }
    }

    loadAssignment();
  }, [id]);

  // Parte quando il dipendente preme "Segna come completato".
  async function complete() {
    if (!confirm("Confermi di aver completato questo corso?")) {
      return;
    }

    try {
      // Il backend restituisce l'assegnazione aggiornata: la mettiamo nello stato.
      const data = await apiPut("/course-assignments/" + id + "/complete", {});
      setAssignment(data);
      setError("");
      setMessage("Corso segnato come completato");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main>
      <Link to="/my-courses">Torna ai miei corsi</Link>

      {error && <p role="alert">{error}</p>}
      {message && <p className="success">{message}</p>}
      {!assignment && !error && <p>Caricamento...</p>}

      {assignment && (
        <>
          <h1>{assignment.title}</h1>
          <p>{assignment.description}</p>
          <p>Categoria: {assignment.category}</p>
          <p>Durata: {assignment.duration_hours} ore</p>
          <p>Obbligatorio: {assignment.mandatory ? "Sì" : "No"}</p>
          <p>Assegnato il: {formatDate(assignment.assigned_date)}</p>
          <p>Scadenza: {formatDate(assignment.due_date)}</p>
          <p>
            Stato:{" "}
            <strong data-status={assignment.status}>{assignment.status}</strong>
          </p>
          {assignment.completed_date && (
            <p>Completato il: {formatDate(assignment.completed_date)}</p>
          )}

          {/* Il pulsante c'è solo se il corso si può ancora completare. */}
          {(assignment.status === "In corso" ||
            assignment.status === "Scaduto") && (
            <button type="button" onClick={complete}>
              Segna come completato
            </button>
          )}
        </>
      )}
    </main>
  );
}

export default CourseDetail;
