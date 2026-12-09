import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { apiGet, apiPost, apiPut } from "../api.js";

// Un solo form per creare e modificare un corso:
// /corsi/nuovo      -> nessun id: creazione
// /corsi/5/modifica -> id = "5": modifica
function FormCorso() {
  const { id } = useParams();
  const modifica = id !== undefined;
  const navigate = useNavigate();

  const [titolo, setTitolo] = useState("");
  const [descrizione, setDescrizione] = useState("");
  const [categoriaId, setCategoriaId] = useState("");
  const [durataOre, setDurataOre] = useState("");
  const [obbligatorio, setObbligatorio] = useState(false);
  const [attivo, setAttivo] = useState(true);
  const [categorie, setCategorie] = useState([]);
  const [errore, setErrore] = useState("");

  // Quando la pagina si apre carica le categorie e, in modifica, il corso.
  useEffect(() => {
    async function caricaDati() {
      try {
        const datiCategorie = await apiGet("/categorie");
        setCategorie(datiCategorie);

        // In modifica riempio il form con i dati attuali del corso.
        if (id !== undefined) {
          const corso = await apiGet("/corsi/" + id);
          setTitolo(corso.titolo);
          setDescrizione(corso.descrizione);
          // I campi del form lavorano con il testo: converto i numeri con String.
          setCategoriaId(String(corso.categoria_id));
          setDurataOre(String(corso.durata_ore));
          setObbligatorio(corso.obbligatorio);
          setAttivo(corso.attivo);
        }
      } catch (err) {
        setErrore(err.message);
      }
    }

    caricaDati();
  }, [id]);

  // Parte quando il referente preme "Salva".
  async function salva(e) {
    e.preventDefault(); // evita che la pagina si ricarichi

    // Categoria e durata nei campi sono testo: all'API le mando come numeri.
    const corso = {
      titolo: titolo,
      descrizione: descrizione,
      categoriaId: Number(categoriaId),
      durataOre: Number(durataOre),
      obbligatorio: obbligatorio,
      attivo: attivo,
    };

    try {
      if (modifica) {
        await apiPut("/corsi/" + id, corso);
      } else {
        await apiPost("/corsi", corso);
      }
      alert(modifica ? "Corso modificato" : "Corso creato");
      navigate("/corsi");
    } catch (err) {
      // Es. "La durata deve essere un numero intero di ore maggiore di zero"
      setErrore(err.message);
    }
  }

  return (
    <main>
      <Link to="/corsi">Torna al catalogo</Link>
      <h1>{modifica ? "Modifica corso" : "Nuovo corso"}</h1>

      {/* required, min e l'opzione vuota del select sono la validazione del browser.
          Il controllo che conta resta quello del backend. */}
      <form onSubmit={salva}>
        <div>
          <label htmlFor="titolo">Titolo</label>
          <input
            id="titolo"
            type="text"
            value={titolo}
            onChange={(e) => setTitolo(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="descrizione">Descrizione</label>
          <textarea
            id="descrizione"
            value={descrizione}
            onChange={(e) => setDescrizione(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="categoria">Categoria</label>
          <select
            id="categoria"
            value={categoriaId}
            onChange={(e) => setCategoriaId(e.target.value)}
            required
          >
            <option value="">Scegli una categoria</option>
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

        <div>
          <label htmlFor="durata">Durata (ore)</label>
          <input
            id="durata"
            type="number"
            min="1"
            step="1"
            value={durataOre}
            onChange={(e) => setDurataOre(e.target.value)}
            required
          />
        </div>

        {/* Per le caselle di spunta si usano "checked" ed e.target.checked (true/false). */}
        <div>
          <label>
            <input
              type="checkbox"
              checked={obbligatorio}
              onChange={(e) => setObbligatorio(e.target.checked)}
            />
            Obbligatorio
          </label>
        </div>

        <div>
          <label>
            <input
              type="checkbox"
              checked={attivo}
              onChange={(e) => setAttivo(e.target.checked)}
            />
            Attivo (si può assegnare)
          </label>
        </div>

        <button type="submit">Salva</button>
      </form>

      {errore && <p role="alert">{errore}</p>}
    </main>
  );
}

export default FormCorso;
