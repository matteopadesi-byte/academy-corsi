import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { apiGet, apiPost } from "../api.js";

// Oggi nel formato AAAA-MM-GG, quello usato dai campi type="date".
function oggi() {
  const data = new Date();
  const mese = String(data.getMonth() + 1).padStart(2, "0");
  const giorno = String(data.getDate()).padStart(2, "0");
  return data.getFullYear() + "-" + mese + "-" + giorno;
}

// Form "Assegna un corso" (solo referente).
function NuovaAssegnazione() {
  const navigate = useNavigate();

  const [dipendenteId, setDipendenteId] = useState("");
  const [corsoId, setCorsoId] = useState("");
  const [dataAssegnazione, setDataAssegnazione] = useState(oggi());
  const [dataScadenza, setDataScadenza] = useState("");
  const [dipendenti, setDipendenti] = useState([]);
  const [corsi, setCorsi] = useState([]);
  const [errore, setErrore] = useState("");

  // Carica i dipendenti e SOLO i corsi attivi: un corso non attivo
  // non deve essere proposto per nuove assegnazioni (regola della traccia).
  useEffect(() => {
    async function caricaElenchi() {
      try {
        const datiDipendenti = await apiGet("/utenti/dipendenti");
        const datiCorsi = await apiGet("/corsi?attivo=true");
        setDipendenti(datiDipendenti);
        setCorsi(datiCorsi);
      } catch (err) {
        setErrore(err.message);
      }
    }

    caricaElenchi();
  }, []);

  // Parte quando il referente preme "Assegna".
  async function assegna(e) {
    e.preventDefault(); // evita che la pagina si ricarichi

    try {
      // Gli id nei menu a tendina sono testo: all'API li mando come numeri.
      await apiPost("/assegnazioni-corsi", {
        dipendenteId: Number(dipendenteId),
        corsoId: Number(corsoId),
        dataAssegnazione: dataAssegnazione,
        dataScadenza: dataScadenza,
      });
      alert("Corso assegnato");
      navigate("/assegnazioni");
    } catch (err) {
      // Es. "La scadenza non può essere precedente alla data di assegnazione"
      setErrore(err.message);
    }
  }

  return (
    <main>
      <Link to="/assegnazioni">Torna alle assegnazioni</Link>
      <h1>Assegna un corso</h1>

      <form onSubmit={assegna}>
        <div>
          <label htmlFor="dipendente">Dipendente</label>
          <select
            id="dipendente"
            value={dipendenteId}
            onChange={(e) => setDipendenteId(e.target.value)}
            required
          >
            <option value="">Scegli un dipendente</option>
            {dipendenti.map((dipendente) => {
              return (
                <option key={dipendente.utente_id} value={dipendente.utente_id}>
                  {dipendente.cognome} {dipendente.nome}
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label htmlFor="corso">Corso (solo quelli attivi)</label>
          <select
            id="corso"
            value={corsoId}
            onChange={(e) => setCorsoId(e.target.value)}
            required
          >
            <option value="">Scegli un corso</option>
            {corsi.map((corso) => {
              return (
                <option key={corso.corso_id} value={corso.corso_id}>
                  {corso.titolo}
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label htmlFor="dataAssegnazione">Data di assegnazione</label>
          <input
            id="dataAssegnazione"
            type="date"
            value={dataAssegnazione}
            onChange={(e) => setDataAssegnazione(e.target.value)}
            required
          />
        </div>

        <div>
          {/* min: il calendario non lascia scegliere una scadenza prima dell'assegnazione. */}
          <label htmlFor="dataScadenza">Scadenza</label>
          <input
            id="dataScadenza"
            type="date"
            min={dataAssegnazione}
            value={dataScadenza}
            onChange={(e) => setDataScadenza(e.target.value)}
            required
          />
        </div>

        <button type="submit">Assegna</button>
      </form>

      {errore && <p role="alert">{errore}</p>}
    </main>
  );
}

export default NuovaAssegnazione;
