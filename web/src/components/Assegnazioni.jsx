import { useEffect, useState } from "react";
import { Link } from "react-router";
import { apiGet, apiPut } from "../api.js";

// Tutte le assegnazioni (solo referente): filtri per dipendente, corso,
// categoria e stato, pulsante "Annulla".
function Assegnazioni() {
  const [assegnazioni, setAssegnazioni] = useState([]);
  const [dipendenti, setDipendenti] = useState([]);
  const [corsi, setCorsi] = useState([]);
  const [categorie, setCategorie] = useState([]);
  const [filtroDipendente, setFiltroDipendente] = useState("");
  const [filtroCorso, setFiltroCorso] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("");
  const [filtroStato, setFiltroStato] = useState("");
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const [messaggio, setMessaggio] = useState("");

  // Gli elenchi per i menu a tendina dei filtri: li carico una volta.
  useEffect(() => {
    async function caricaElenchi() {
      try {
        const datiDipendenti = await apiGet("/utenti/dipendenti");
        const datiCorsi = await apiGet("/corsi");
        const datiCategorie = await apiGet("/categorie");
        setDipendenti(datiDipendenti);
        setCorsi(datiCorsi);
        setCategorie(datiCategorie);
      } catch (err) {
        setErrore(err.message);
      }
    }

    caricaElenchi();
  }, []);

  // Le assegnazioni le chiedo all'API con i filtri scelti.
  // Ogni volta che cambia un filtro, useEffect riparte e ricarica l'elenco.
  useEffect(() => {
    async function caricaAssegnazioni() {
      // Un filtro vuoto non si aggiunge: per il backend vuol dire "tutti".
      let percorso = "/assegnazioni-corsi?";
      if (filtroDipendente !== "") {
        percorso = percorso + "dipendenteId=" + filtroDipendente + "&";
      }
      if (filtroCorso !== "") {
        percorso = percorso + "corsoId=" + filtroCorso + "&";
      }
      if (filtroCategoria !== "") {
        percorso = percorso + "categoriaId=" + filtroCategoria + "&";
      }
      if (filtroStato !== "") {
        // encodeURIComponent: "In corso" ha uno spazio, nell'URL diventa "In%20corso".
        percorso = percorso + "stato=" + encodeURIComponent(filtroStato);
      }

      try {
        const dati = await apiGet(percorso);
        setAssegnazioni(dati);
      } catch (err) {
        setErrore(err.message);
      }
      setCaricamento(false);
    }

    caricaAssegnazioni();
  }, [filtroDipendente, filtroCorso, filtroCategoria, filtroStato]);

  // Parte quando il referente preme "Annulla".
  async function annulla(id) {
    if (!confirm("Vuoi annullare questa assegnazione?")) {
      return;
    }

    try {
      // Il backend restituisce l'assegnazione aggiornata (stato Annullato).
      const aggiornata = await apiPut(
        "/assegnazioni-corsi/" + id + "/annulla",
        {},
      );

      // Sostituisco solo quella riga nell'elenco, senza ricaricare la pagina.
      setAssegnazioni(
        assegnazioni.map((assegnazione) => {
          if (assegnazione.assegnazione_id === id) {
            return aggiornata;
          }
          return assegnazione;
        }),
      );
      setErrore("");
      setMessaggio("Assegnazione annullata");
    } catch (err) {
      // Es. 409 "Si può annullare solo un'assegnazione In corso o Scaduta"
      setMessaggio("");
      setErrore(err.message);
    }
  }

  return (
    <main className="largo">
      <h1>Assegnazioni</h1>
      <Link to="/assegnazioni/nuova">Assegna un corso</Link>

      {errore && <p role="alert">{errore}</p>}
      {messaggio && <p className="conferma">{messaggio}</p>}

      <div className="filtri">
        <label htmlFor="dipendente">Dipendente</label>
        <select
          id="dipendente"
          value={filtroDipendente}
          onChange={(e) => setFiltroDipendente(e.target.value)}
        >
          <option value="">Tutti</option>
          {dipendenti.map((dipendente) => {
            return (
              <option key={dipendente.utente_id} value={dipendente.utente_id}>
                {dipendente.cognome} {dipendente.nome}
              </option>
            );
          })}
        </select>

        <label htmlFor="corso">Corso</label>
        <select
          id="corso"
          value={filtroCorso}
          onChange={(e) => setFiltroCorso(e.target.value)}
        >
          <option value="">Tutti</option>
          {corsi.map((corso) => {
            return (
              <option key={corso.corso_id} value={corso.corso_id}>
                {corso.titolo}
              </option>
            );
          })}
        </select>

        <label htmlFor="categoria">Categoria</label>
        <select
          id="categoria"
          value={filtroCategoria}
          onChange={(e) => setFiltroCategoria(e.target.value)}
        >
          <option value="">Tutte</option>
          {categorie.map((categoria) => {
            return (
              <option
                key={categoria.categoria_id}
                value={categoria.categoria_id}
              >
                {categoria.nome}
              </option>
            );
          })}
        </select>

        <label htmlFor="stato">Stato</label>
        <select
          id="stato"
          value={filtroStato}
          onChange={(e) => setFiltroStato(e.target.value)}
        >
          <option value="">Tutti</option>
          <option value="In corso">In corso</option>
          <option value="Scaduto">Scaduto</option>
          <option value="Completato">Completato</option>
          <option value="Annullato">Annullato</option>
        </select>
      </div>

      {caricamento && <p>Caricamento...</p>}

      {/* "=== 0" dà true o false: così evitiamo la trappola dello 0. */}
      {!caricamento && !errore && assegnazioni.length === 0 && (
        <p>Nessuna assegnazione trovata</p>
      )}

      {assegnazioni.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Dipendente</th>
              <th>Corso</th>
              <th>Categoria</th>
              <th>Assegnato il</th>
              <th>Scadenza</th>
              <th>Stato</th>
              <th>Completato il</th>
              <th>Azioni</th>
            </tr>
          </thead>
          <tbody>
            {assegnazioni.map((assegnazione) => {
              return (
                <tr key={assegnazione.assegnazione_id}>
                  <td>{assegnazione.dipendente}</td>
                  <td>{assegnazione.titolo}</td>
                  <td>{assegnazione.categoria}</td>
                  <td>{assegnazione.data_assegnazione}</td>
                  <td>{assegnazione.data_scadenza}</td>
                  <td data-stato={assegnazione.stato}>{assegnazione.stato}</td>
                  <td>{assegnazione.data_completamento ?? "-"}</td>
                  <td>
                    {/* Si può annullare solo ciò che non è ancora completato o annullato. */}
                    {(assegnazione.stato === "In corso" ||
                      assegnazione.stato === "Scaduto") && (
                      <button
                        type="button"
                        className="elimina"
                        onClick={() => {
                          annulla(assegnazione.assegnazione_id);
                        }}
                      >
                        Annulla
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </main>
  );
}

export default Assegnazioni;
