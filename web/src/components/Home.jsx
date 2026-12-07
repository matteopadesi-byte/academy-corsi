import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { apiGet } from "../api.js";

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

  return (
    <main>
      <h1>Ciao {utente.nome}</h1>
      <p>
        {utente.email} ({utente.ruolo})
      </p>
      {/* Ogni ruolo vede solo il link alla sua pagina. */}
      {utente.ruolo === "Dipendente" && (
        <Link to="/richieste">Va alle tue richieste</Link>
      )}
      {utente.ruolo === "Responsabile" && (
        <Link to="/da-approvare">Richieste da approvare</Link>
      )}
      {utente.ruolo === "Responsabile" && (
        <Link to="/statistiche">Statistiche</Link>
      )}
      {utente.ruolo === "Responsabile" && (
        <Link to="/calendario">Calendario delle assenze</Link>
      )}
    </main>
  );
}

export default Home;
