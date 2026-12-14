import { Navigate } from "react-router";

// Protegge una pagina nel frontend:
// - senza login rimanda alla pagina di accesso;
// - con il ruolo sbagliato mostra un messaggio al posto della pagina.
// È solo una comodità per l'utente: la protezione vera è nel backend (401/403),
// perché il ruolo salvato in localStorage si può cambiare a mano dal browser.
function RequireRole({ role, children }) {
  const token = localStorage.getItem("token");
  const userRole = localStorage.getItem("role");

  if (!token) {
    // replace: la pagina protetta non resta nella cronologia del tasto "Indietro".
    return <Navigate to="/login" replace />;
  }

  if (userRole !== role) {
    return (
      <main>
        <p role="alert">Questa pagina non è disponibile per il tuo ruolo.</p>
      </main>
    );
  }

  // children è la pagina scritta dentro <RequireRole>...</RequireRole> in App.jsx.
  return children;
}

export default RequireRole;
