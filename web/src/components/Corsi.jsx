import { useEffect, useState } from "react";
import { Link } from "react-router";
import { apiDelete, apiGet, apiPut } from "../api.js";

// Catalogo dei corsi (solo referente): elenco con filtri, modifica, disattiva, elimina.
function Corsi() {
  const [corsi, setCorsi] = useState([]);
  const [categorie, setCategorie] = useState([]);
  const [filtroCategoria, setFiltroCategoria] = useState("");
  const [filtroAttivo, setFiltroAttivo] = useState("");
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const [messaggio, setMessaggio] = useState("");

  // Le categorie servono solo per il menu a tendina: le carico una volta.
  useEffect(() => {
    async function caricaCategorie() {
      try {
        const dati = await apiGet("/categorie");
        setCategorie(dati);
      } catch (err) {
        setErrore(err.message);
      }
    }

    caricaCategorie();
  }, []);

  // I corsi li chiedo all'API con i filtri scelti (es. /corsi?categoriaId=4&attivo=true).
  // Ogni volta che cambia un filtro, useEffect riparte e ricarica l'elenco.
  useEffect(() => {
    async function caricaCorsi() {
      // Un filtro vuoto non si aggiunge: per il backend vuol dire "tutti".
      let percorso = "/corsi?";
      if (filtroCategoria !== "") {
        percorso = percorso + "categoriaId=" + filtroCategoria + "&";
      }
      if (filtroAttivo !== "") {
        percorso = percorso + "attivo=" + filtroAttivo;
      }

      try {
        const dati = await apiGet(percorso);
        setCorsi(dati);
      } catch (err) {
        // Es. un dipendente che scrive /corsi a mano: "Operazione non consentita..."
        setErrore(err.message);
      }
      setCaricamento(false);
    }

    caricaCorsi();
  }, [filtroCategoria, filtroAttivo]);

  // Parte quando il referente preme "Disattiva".
  async function disattiva(id) {
    try {
      await apiPut("/corsi/" + id + "/disattiva", {});

      // Aggiorno solo quel corso nell'elenco, senza ricaricare la pagina:
      // { ...corso, attivo: false } è una copia del corso con "attivo" cambiato.
      setCorsi(
        corsi.map((corso) => {
          if (corso.corso_id === id) {
            return { ...corso, attivo: false };
          }
          return corso;
        }),
      );
      setErrore("");
      setMessaggio("Corso disattivato: non si potrà più assegnare");
    } catch (err) {
      setMessaggio("");
      setErrore(err.message);
    }
  }

  // Parte quando il referente preme "Elimina".
  async function elimina(id) {
    if (!confirm("Vuoi eliminare definitivamente questo corso?")) {
      return;
    }

    try {
      await apiDelete("/corsi/" + id);

      // Tolgo il corso dall'elenco: filter tiene tutti tranne quello eliminato.
      setCorsi(
        corsi.filter((corso) => {
          return corso.corso_id !== id;
        }),
      );
      setErrore("");
      setMessaggio("Corso eliminato");
    } catch (err) {
      // Es. 409 "Il corso ha delle assegnazioni: non si può eliminare..."
      setMessaggio("");
      setErrore(err.message);
    }
  }

  return (
    <main className="largo">
      <h1>Catalogo corsi</h1>
      <Link to="/corsi/nuovo">Nuovo corso</Link>

      {errore && <p role="alert">{errore}</p>}
      {messaggio && <p className="conferma">{messaggio}</p>}

      <div className="filtri">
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

        <label htmlFor="attivo">Stato del corso</label>
        <select
          id="attivo"
          value={filtroAttivo}
          onChange={(e) => setFiltroAttivo(e.target.value)}
        >
          <option value="">Tutti</option>
          <option value="true">Attivi</option>
          <option value="false">Non attivi</option>
        </select>
      </div>

      {caricamento && <p>Caricamento...</p>}

      {/* "=== 0" dà true o false: così evitiamo la trappola dello 0. */}
      {!caricamento && !errore && corsi.length === 0 && (
        <p>Nessun corso trovato</p>
      )}

      {corsi.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Corso</th>
              <th>Categoria</th>
              <th>Ore</th>
              <th>Obbligatorio</th>
              <th>Stato</th>
              <th>Azioni</th>
            </tr>
          </thead>
          <tbody>
            {corsi.map((corso) => {
              return (
                <tr key={corso.corso_id}>
                  <td>
                    <strong>{corso.titolo}</strong>
                    <br />
                    {corso.descrizione}
                  </td>
                  <td>{corso.categoria}</td>
                  <td>{corso.durata_ore}</td>
                  <td>{corso.obbligatorio ? "Sì" : "No"}</td>
                  <td data-stato={corso.attivo ? "Attivo" : "Non attivo"}>
                    {corso.attivo ? "Attivo" : "Non attivo"}
                  </td>
                  <td>
                    <Link to={"/corsi/" + corso.corso_id + "/modifica"}>
                      Modifica
                    </Link>

                    {/* "Disattiva" compare solo se il corso è ancora attivo. */}
                    {corso.attivo && (
                      <button
                        type="button"
                        onClick={() => {
                          disattiva(corso.corso_id);
                        }}
                      >
                        Disattiva
                      </button>
                    )}

                    {/* "Elimina" c'è sempre: se il corso ha assegnazioni il backend risponde 409. */}
                    <button
                      type="button"
                      className="elimina"
                      onClick={() => {
                        elimina(corso.corso_id);
                      }}
                    >
                      Elimina
                    </button>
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

export default Corsi;
