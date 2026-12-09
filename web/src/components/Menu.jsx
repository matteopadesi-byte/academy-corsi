import { NavLink, useLocation, useNavigate } from "react-router";

function Menu() {
  const navigate = useNavigate();

  // useLocation fa ridisegnare il menu a ogni cambio di pagina:
  // così, dopo il login o dopo "Esci", rilegge subito token e ruolo.
  useLocation();

  const token = localStorage.getItem("token");
  const ruolo = localStorage.getItem("ruolo");

  // Senza login (pagine di accesso e registrazione) il menu non si vede.
  if (!token) {
    return null;
  }

  // Parte quando l'utente preme "Esci": butta via token e ruolo.
  function esci() {
    localStorage.removeItem("token");
    localStorage.removeItem("ruolo");
    navigate("/login");
  }

  // NavLink è come Link, ma aggiunge da solo la classe "active"
  // al link della pagina in cui ci si trova (per evidenziarlo nel CSS).
  return (
    <nav>
      <NavLink to="/" end>
        Home
      </NavLink>

      {/* Ogni ruolo vede solo i link delle sue pagine. */}
      {ruolo === "Dipendente" && (
        <NavLink to="/miei-corsi">I miei corsi</NavLink>
      )}
      {ruolo === "Referente" && <NavLink to="/corsi">Catalogo corsi</NavLink>}
      {ruolo === "Referente" && (
        <NavLink to="/assegnazioni">Assegnazioni</NavLink>
      )}
      {ruolo === "Referente" && (
        <NavLink to="/statistiche">Statistiche</NavLink>
      )}

      <button type="button" onClick={esci}>
        Esci
      </button>
    </nav>
  );
}

export default Menu;
