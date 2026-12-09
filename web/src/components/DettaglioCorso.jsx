import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { apiGet, apiPut } from "../api.js";

function DettaglioCorso() {
  // L'id dell'assegnazione arriva dall'URL: /miei-corsi/5 -> id = "5"
  const { id } = useParams();

  const [assegnazione, setAssegnazione] = useState(null);
  const [errore, setErrore] = useState("");
  const [messaggio, setMessaggio] = useState("");

  // Carica l'assegnazione quando la pagina si apre.
  // Se è di un altro dipendente, il backend risponde 404 e mostriamo l'errore.
  useEffect(() => {
    async function caricaAssegnazione() {
      try {
        const dati = await apiGet("/assegnazioni-corsi/" + id);
        setAssegnazione(dati);
      } catch (err) {
        setErrore(err.message);
      }
    }

    caricaAssegnazione();
  }, [id]);

  // Parte quando il dipendente preme "Segna come completato".
  async function completa() {
    if (!confirm("Confermi di aver completato questo corso?")) {
      return;
    }

    try {
      // Il backend restituisce l'assegnazione aggiornata: la mettiamo nello stato.
      const dati = await apiPut("/assegnazioni-corsi/" + id + "/completa", {});
      setAssegnazione(dati);
      setErrore("");
      setMessaggio("Corso segnato come completato");
    } catch (err) {
      setErrore(err.message);
    }
  }

  return (
    <main>
      <Link to="/miei-corsi">Torna ai miei corsi</Link>

      {errore && <p role="alert">{errore}</p>}
      {messaggio && <p className="conferma">{messaggio}</p>}
      {!assegnazione && !errore && <p>Caricamento...</p>}

      {assegnazione && (
        <>
          <h1>{assegnazione.titolo}</h1>
          <p>{assegnazione.descrizione}</p>
          <p>Categoria: {assegnazione.categoria}</p>
          <p>Durata: {assegnazione.durata_ore} ore</p>
          <p>Obbligatorio: {assegnazione.obbligatorio ? "Sì" : "No"}</p>
          <p>Assegnato il: {assegnazione.data_assegnazione}</p>
          <p>Scadenza: {assegnazione.data_scadenza}</p>
          <p>
            Stato:{" "}
            <strong data-stato={assegnazione.stato}>
              {assegnazione.stato}
            </strong>
          </p>
          {assegnazione.data_completamento && (
            <p>Completato il: {assegnazione.data_completamento}</p>
          )}

          {/* Il pulsante c'è solo se il corso si può ancora completare. */}
          {(assegnazione.stato === "In corso" ||
            assegnazione.stato === "Scaduto") && (
            <button type="button" onClick={completa}>
              Segna come completato
            </button>
          )}
        </>
      )}
    </main>
  );
}

export default DettaglioCorso;
