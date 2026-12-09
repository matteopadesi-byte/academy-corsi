import { useEffect, useState } from "react";
import { apiGet } from "../api.js";

// Riepilogo per mese e categoria (solo referente): assegnati, completati e
// percentuale di completamento, con filtri mese, categoria e dipendente.
function Statistiche() {
  const [righe, setRighe] = useState([]);
  const [categorie, setCategorie] = useState([]);
  const [dipendenti, setDipendenti] = useState([]);
  const [filtroMese, setFiltroMese] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("");
  const [filtroDipendente, setFiltroDipendente] = useState("");
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");

  // Gli elenchi per i menu a tendina dei filtri: li carico una volta.
  useEffect(() => {
    async function caricaElenchi() {
      try {
        const datiCategorie = await apiGet("/categorie");
        const datiDipendenti = await apiGet("/utenti/dipendenti");
        setCategorie(datiCategorie);
        setDipendenti(datiDipendenti);
      } catch (err) {
        setErrore(err.message);
      }
    }

    caricaElenchi();
  }, []);

  // I calcoli li fa il backend (query con GROUP BY): qui chiedo i dati con i filtri.
  // Ogni volta che cambia un filtro, useEffect riparte e ricarica la tabella.
  useEffect(() => {
    async function caricaStatistiche() {
      // Un filtro vuoto non si aggiunge: per il backend vuol dire "tutti".
      let percorso = "/statistiche/academy?";
      if (filtroMese !== "") {
        percorso = percorso + "mese=" + filtroMese + "&";
      }
      if (filtroCategoria !== "") {
        percorso = percorso + "categoriaId=" + filtroCategoria + "&";
      }
      if (filtroDipendente !== "") {
        percorso = percorso + "dipendenteId=" + filtroDipendente;
      }

      try {
        const dati = await apiGet(percorso);
        setRighe(dati);
      } catch (err) {
        setErrore(err.message);
      }
      setCaricamento(false);
    }

    caricaStatistiche();
  }, [filtroMese, filtroCategoria, filtroDipendente]);

  return (
    <main className="largo">
      <h1>Statistiche</h1>
      <p>
        Per ogni mese (della data di assegnazione) e categoria. Le assegnazioni
        annullate non sono contate.
      </p>

      {errore && <p role="alert">{errore}</p>}

      <div className="filtri">
        {/* type="month" mostra un selettore di mese e dà un valore come "2026-10". */}
        <label htmlFor="mese">Mese</label>
        <input
          id="mese"
          type="month"
          value={filtroMese}
          onChange={(e) => setFiltroMese(e.target.value)}
        />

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
      </div>

      {caricamento && <p>Caricamento...</p>}

      {/* "=== 0" dà true o false: così evitiamo la trappola dello 0. */}
      {!caricamento && !errore && righe.length === 0 && (
        <p>Nessun dato per i filtri scelti</p>
      )}

      {righe.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Mese</th>
              <th>Categoria</th>
              <th>Assegnati</th>
              <th>Completati</th>
              <th>Completamento</th>
            </tr>
          </thead>
          <tbody>
            {righe.map((riga) => {
              return (
                // Mese + categoria è unico in ogni riga: lo uso come key.
                <tr key={riga.mese + riga.categoria}>
                  <td>{riga.mese}</td>
                  <td>{riga.categoria}</td>
                  <td>{riga.numeroAssegnazioni}</td>
                  <td>{riga.numeroCompletamenti}</td>
                  <td>{riga.percentualeCompletamento}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </main>
  );
}

export default Statistiche;
