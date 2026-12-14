import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { apiGet } from "../api.js";

// Le sezioni della dashboard: ogni ruolo vede solo le sue.
const SECTIONS = {
  Dipendente: [
    {
      path: "/my-courses",
      title: "I miei corsi",
      description: "Corsi assegnati, scadenze, riepilogo e completamento",
    },
  ],
  Referente: [
    {
      path: "/courses",
      title: "Catalogo corsi",
      description: "Crea, modifica, disattiva o elimina i corsi",
    },
    {
      path: "/assignments",
      title: "Assegnazioni",
      description: "Assegna i corsi ai dipendenti, filtra e annulla",
    },
    {
      path: "/statistics",
      title: "Statistiche",
      description: "Assegnati, completati e percentuale per mese e categoria",
    },
  ],
};

function Home() {
  // null finché non sappiamo chi è l'utente.
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");

  // Serve per cambiare pagina dal codice.
  const navigate = useNavigate();

  // useEffect esegue questo codice quando la pagina si apre.
  useEffect(() => {
    async function loadUser() {
      try {
        // Chiede all'API: "di chi è questo token?"
        const data = await apiGet("/users/me");
        setUser(data);
      } catch (err) {
        if (err.status === 401) {
          // Token mancante, scaduto o non valido: si torna al login.
          localStorage.removeItem("token");
          localStorage.removeItem("role");
          navigate("/login", { replace: true });
        } else {
          // Altro problema. Es. "Server non raggiungibile"
          setError(err.message);
        }
      }
    }

    loadUser();
  }, [navigate]);

  if (error) {
    return (
      <main>
        <p role="alert">{error}</p>
      </main>
    );
  }

  // Mentre aspettiamo la risposta dell'API.
  if (!user) {
    return (
      <main>
        <p>Caricamento...</p>
      </main>
    );
  }

  // Le sezioni del ruolo dell'utente ("?? []": se il ruolo non è previsto, nessuna).
  const sections = SECTIONS[user.role] ?? [];

  return (
    <main>
      <h1>Ciao {user.firstName}</h1>
      <p>
        {user.email} ({user.role})
      </p>

      {/* Dashboard: un riquadro cliccabile per ogni sezione del proprio ruolo. */}
      <div className="sections">
        {sections.map((section) => {
          return (
            <Link key={section.path} to={section.path}>
              <strong>{section.title}</strong>
              <span>{section.description}</span>
            </Link>
          );
        })}
      </div>
    </main>
  );
}

export default Home;
