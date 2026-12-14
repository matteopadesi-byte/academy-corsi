import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { apiPost } from "../api.js";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const navigate = useNavigate();

  // Parte quando l'utente preme "Accedi".
  async function handleSubmit(e) {
    e.preventDefault(); // evita che la pagina si ricarichi

    try {
      const data = await apiPost("/users/login", {
        email: email,
        password: password,
      });

      // Login riuscito: salva il token e il ruolo (il ruolo serve al menu).
      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.user.role);

      // Va alla home, da lì si sceglie dove andare.
      navigate("/");
    } catch (err) {
      // Login fallito: mostra il messaggio del server.
      setError(err.message);
    }
  }

  return (
    <main>
      <h1>Accedi</h1>

      <form onSubmit={handleSubmit}>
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
      {error && <p role="alert">{error}</p>}

      <p>
        Non hai un account? <Link to="/register">Registrati</Link>
      </p>
    </main>
  );
}

export default Login;
