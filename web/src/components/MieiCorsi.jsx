import { useEffect, useState } from "react";
import { Link } from "react-router";
import { apiGet } from "../api.js";

function MieiCorsi() {
  const [assegnazioni, setAssegnazioni] = useState([]);
  const [categorie, setCategorie] = useState([]);
  const [filtroStato, setFiltroStato] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("");
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");

  // Quando la pagina si apre carica le mie assegnazioni e le categorie (una volta sola).
  // Il backend restituisce solo le assegnazioni dell'utente del token.
  useEffect(() => {
    async function caricaDati() {
      try {
        const datiAssegnazioni = await apiGet("/assegnazioni-corsi");
        const datiCategorie = await apiGet("/categorie");
        setAssegnazioni(datiAssegnazioni);
        setCategorie(datiCategorie);
      } catch (err) {
        setErrore(err.message);
      }
      setCaricamento(false);
    }

    caricaDati();
  }, []);

  // Riepilogo: conta su TUTTE le mie assegnazioni, non solo su quelle filtrate.
  const completati = assegnazioni.filter((assegnazione) => {
    return assegnazione.stato === "Completato";
  }).length;
  const daCompletare = assegnazioni.filter((assegnazione) => {
    return (
      assegnazione.stato === "In corso" || assegnazione.stato === "Scaduto"
    );
  }).length;
  const scaduti = assegnazioni.filter((assegnazione) => {
    return assegnazione.stato === "Scaduto";
  }).length;

  // Applica i filtri scelti. "" vuol dire "tutti".
  const filtrate = assegnazioni.filter((assegnazione) => {
    if (filtroStato === "Da completare") {
      if (
        assegnazione.stato !== "In corso" &&
        assegnazione.stato !== "Scaduto"
      ) {
        return false;
      }
    } else if (filtroStato !== "" && assegnazione.stato !== filtroStato) {
      return false;
    }
    // Il valore di un <select> è sempre testo: lo trasformo in numero per confrontarlo.
    if (
      filtroCategoria !== "" &&
      assegnazione.categoria_id !== Number(filtroCategoria)
    ) {
      return false;
    }
    return true;
  });

  return (
    <main className="largo">
      <h1>I miei corsi</h1>

      {caricamento && <p>Caricamento...</p>}
      {errore && <p role="alert">{errore}</p>}

      {!caricamento && !errore && (
        <>
          <p>
            Completati: <strong>{completati}</strong> - Da completare:{" "}
            <strong>{daCompletare}</strong> (di cui scaduti:{" "}
            <strong>{scaduti}</strong>)
          </p>

          <div className="filtri">
            <label htmlFor="stato">Stato</label>
            <select
              id="stato"
              value={filtroStato}
              onChange={(e) => setFiltroStato(e.target.value)}
            >
              <option value="">Tutti</option>
              <option value="Da completare">
                Da completare (in corso o scaduti)
              </option>
              <option value="In corso">In corso</option>
              <option value="Scaduto">Scaduto</option>
              <option value="Completato">Completato</option>
              <option value="Annullato">Annullato</option>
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
          </div>

          {/* "=== 0" dà true o false: così evitiamo la trappola dello 0. */}
          {filtrate.length === 0 && <p>Nessun corso trovato</p>}

          {filtrate.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>Corso</th>
                  <th>Categoria</th>
                  <th>Ore</th>
                  <th>Assegnato il</th>
                  <th>Scadenza</th>
                  <th>Stato</th>
                  <th>Completato il</th>
                </tr>
              </thead>
              <tbody>
                {filtrate.map((assegnazione) => {
                  return (
                    <tr key={assegnazione.assegnazione_id}>
                      <td>
                        {/* Il titolo porta al dettaglio, dove si può completare. */}
                        <Link
                          to={"/miei-corsi/" + assegnazione.assegnazione_id}
                        >
                          {assegnazione.titolo}
                        </Link>
                      </td>
                      <td>{assegnazione.categoria}</td>
                      <td>{assegnazione.durata_ore}</td>
                      <td>{assegnazione.data_assegnazione}</td>
                      <td>{assegnazione.data_scadenza}</td>
                      <td data-stato={assegnazione.stato}>
                        {assegnazione.stato}
                      </td>
                      <td>{assegnazione.data_completamento ?? "-"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </>
      )}
    </main>
  );
}

export default MieiCorsi;
