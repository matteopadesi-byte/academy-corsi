import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { apiPost } from "../api.js";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errore, setErrore] = useState("");

  const navigate = useNavigate();

  // Parte quando l'utente preme "Accedi".
  async function accedi(e) {
    e.preventDefault(); // evita che la pagina si ricarichi

    try {
      const dati = await apiPost("/utenti/login", {
        email: email,
        password: password,
      });

      // Login riuscito: salva il token e il ruolo (il ruolo serve al menu).
      localStorage.setItem("token", dati.token);
      localStorage.setItem("ruolo", dati.utente.ruolo);

      // Login riuscito: va alla home, da lì si sceglie dove andare.
      navigate("/");
    } catch (err) {
      // Login fallito: mostra il messaggio del server.
      setErrore(err.message);
    }
  }

  return (
    <main>
      <h1>Accedi</h1>

      <form onSubmit={accedi}>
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
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button type="submit">Accedi</button>
      </form>

      {/* Il messaggio si vede solo se c'è un errore. */}
      {errore && <p role="alert">{errore}</p>}

      <p>
        Non hai un account? <Link to="/registrazione">Registrati</Link>
      </p>
    </main>
  );
}

export default Login;
