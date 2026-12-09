import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { apiPost } from "../api.js";

function Registrazione() {
  const [nome, setNome] = useState("");
  const [cognome, setCognome] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ruolo, setRuolo] = useState("Dipendente");
  const [errore, setErrore] = useState("");

  const navigate = useNavigate();

  // Parte quando l'utente preme "Registrati".
  async function registra(e) {
    e.preventDefault(); // evita che la pagina si ricarichi

    try {
      await apiPost("/utenti/register", {
        nome: nome,
        cognome: cognome,
        email: email,
        password: password,
        ruolo: ruolo,
      });

      // Registrazione riuscita: avvisa l'utente e va al login.
      alert("Registrazione completata, ora puoi accedere");
      navigate("/login");
    } catch (err) {
      // Registrazione fallita: mostra il messaggio del server.
      setErrore(err.message);
    }
  }

  return (
    <main>
      <h1>Registrati</h1>

      <form onSubmit={registra}>
        <div>
          <label htmlFor="nome">Nome</label>
          <input
            id="nome"
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="cognome">Cognome</label>
          <input
            id="cognome"
            type="text"
            value={cognome}
            onChange={(e) => setCognome(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="password">Password (almeno 8 caratteri)</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="ruolo">Ruolo</label>
          <select
            id="ruolo"
            value={ruolo}
            onChange={(e) => setRuolo(e.target.value)}
          >
            <option value="Dipendente">Dipendente</option>
            <option value="Referente">Referente</option>
          </select>
        </div>

        <button type="submit">Registrati</button>
      </form>

      {/* Il messaggio si vede solo se c'è un errore. */}
      {errore && <p role="alert">{errore}</p>}

      <p>
        Hai già un account? <Link to="/login">Accedi</Link>
      </p>
    </main>
  );
}

export default Registrazione;
