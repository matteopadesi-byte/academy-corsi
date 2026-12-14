import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { apiPost } from "../api.js";

function Register() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Dipendente");
  const [error, setError] = useState("");

  const navigate = useNavigate();

  // Parte quando l'utente preme "Registrati".
  async function handleSubmit(e) {
    e.preventDefault(); // evita che la pagina si ricarichi

    try {
      await apiPost("/users/register", {
        firstName: firstName,
        lastName: lastName,
        email: email,
        password: password,
        role: role,
      });

      // Registrazione riuscita: avvisa l'utente e va al login.
      alert("Registrazione completata, ora puoi accedere");
      navigate("/login");
    } catch (err) {
      // Registrazione fallita: mostra il messaggio del server.
      setError(err.message);
    }
  }

  return (
    <main>
      <h1>Registrati</h1>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="firstName">Nome</label>
          <input
            id="firstName"
            type="text"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="lastName">Cognome</label>
          <input
            id="lastName"
            type="text"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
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
            minLength={8}
            required
          />
        </div>

        <div>
          <label htmlFor="role">Ruolo</label>
          <select
            id="role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="Dipendente">Dipendente</option>
            <option value="Referente">Referente</option>
          </select>
        </div>

        <button type="submit">Registrati</button>
      </form>

      {/* Il messaggio si vede solo se c'è un errore. */}
      {error && <p role="alert">{error}</p>}

      <p>
        Hai già un account? <Link to="/login">Accedi</Link>
      </p>
    </main>
  );
}

export default Register;
