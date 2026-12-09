import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { apiGet } from "../api.js";

// Le sezioni della dashboard: ogni ruolo vede solo le sue.
const SEZIONI = {
  Dipendente: [
    {
      percorso: "/miei-corsi",
      titolo: "I miei corsi",
      descrizione: "Corsi assegnati, scadenze, riepilogo e completamento",
    },
  ],
  Referente: [
    {
      percorso: "/corsi",
      titolo: "Catalogo corsi",
      descrizione: "Crea, modifica, disattiva o elimina i corsi",
    },
    {
      percorso: "/assegnazioni",
      titolo: "Assegnazioni",
      descrizione: "Assegna i corsi ai dipendenti, filtra e annulla",
    },
    {
      percorso: "/statistiche",
      titolo: "Statistiche",
      descrizione: "Assegnati, completati e percentuale per mese e categoria",
    },
  ],
};

function Home() {
  // null finché non sappiamo chi è l'utente.
  const [utente, setUtente] = useState(null);
  const [errore, setErrore] = useState("");

  // Serve per cambiare pagina dal codice.
  const navigate = useNavigate();

  // useEffect esegue questo codice quando la pagina si apre.
  useEffect(() => {
    async function caricaUtente() {
      try {
        // Chiede all'API: "di chi è questo token?"
        const dati = await apiGet("/utenti/me");
        setUtente(dati);
      } catch (err) {
        if (err.stato === 401) {
          // Token mancante, scaduto o non valido: si torna al login.
          localStorage.removeItem("token");
          localStorage.removeItem("ruolo");
          navigate("/login", { replace: true });
        } else {
          // Altro problema. Es. "Server non raggiungibile"
          setErrore(err.message);
        }
      }
    }

    caricaUtente();
  }, [navigate]);

  if (errore) {
    return (
      <main>
        <p role="alert">{errore}</p>
      </main>
    );
  }

  // Mentre aspettiamo la risposta dell'API.
  if (!utente) {
    return (
      <main>
        <p>Caricamento...</p>
      </main>
    );
  }

  // Le sezioni del ruolo dell'utente ("?? []": se il ruolo non è previsto, nessuna).
  const sezioni = SEZIONI[utente.ruolo] ?? [];

  return (
    <main>
      <h1>Ciao {utente.nome}</h1>
      <p>
        {utente.email} ({utente.ruolo})
      </p>

      {/* Dashboard: un riquadro cliccabile per ogni sezione del proprio ruolo. */}
      <div className="sezioni">
        {sezioni.map((sezione) => {
          return (
            <Link key={sezione.percorso} to={sezione.percorso}>
              <strong>{sezione.titolo}</strong>
              <span>{sezione.descrizione}</span>
            </Link>
          );
        })}
      </div>
    </main>
  );
}

export default Home;
