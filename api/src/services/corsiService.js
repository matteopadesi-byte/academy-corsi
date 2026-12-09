import * as corsiRepository from "../repositories/corsiRepository.js";
import { ErroreHttp } from "../utils/ErroreHttp.js";
import { isTestoValido, leggiFiltroId, leggiId } from "../utils/validazione.js";

// Controlla i dati del form e li restituisce "puliti".
// Sono le validazioni della traccia: titolo, categoria, durata > 0.
function leggiDatiCorso(dati) {
  if (!isTestoValido(dati.titolo)) {
    throw new ErroreHttp(400, "Il titolo è obbligatorio");
  }
  const categoriaId = Number(dati.categoriaId);
  if (!Number.isInteger(categoriaId) || categoriaId < 1) {
    throw new ErroreHttp(400, "La categoria è obbligatoria");
  }
  const durataOre = Number(dati.durataOre);
  if (!Number.isInteger(durataOre) || durataOre <= 0) {
    throw new ErroreHttp(
      400,
      "La durata deve essere un numero intero di ore maggiore di zero",
    );
  }
  return {
    titolo: dati.titolo.trim(),
    descrizione:
      typeof dati.descrizione === "string" ? dati.descrizione.trim() : "",
    categoriaId,
    durataOre,
    obbligatorio: dati.obbligatorio === true,
    // Un corso nuovo è attivo, a meno che non arrivi esplicitamente false.
    attivo: dati.attivo !== false,
  };
}

export async function elenco(query) {
  if (query.attivo && query.attivo !== "true" && query.attivo !== "false") {
    throw new ErroreHttp(400, "Il filtro attivo deve essere true o false");
  }
  return corsiRepository.elenco({
    categoriaId: leggiFiltroId(query.categoriaId),
    // Dall'URL arriva testo: "true" -> true, "false" -> false, niente -> null.
    attivo: query.attivo ? query.attivo === "true" : null,
  });
}

export async function dettaglio(idTesto) {
  const corso = await corsiRepository.trovaPerId(leggiId(idTesto));
  if (!corso) {
    throw new ErroreHttp(404, "Corso non trovato");
  }
  return corso;
}

export async function crea(dati) {
  const corso = leggiDatiCorso(dati);
  try {
    // "return await" serve: senza await l'errore non verrebbe preso dal catch.
    return await corsiRepository.inserisci(corso);
  } catch (err) {
    // 23503 = chiave esterna violata: la categoria indicata non esiste.
    if (err.code === "23503") {
      throw new ErroreHttp(400, "Categoria non esistente");
    }
    throw err;
  }
}

export async function modifica(idTesto, dati) {
  const id = leggiId(idTesto);
  const datiCorso = leggiDatiCorso(dati);
  let corso;
  try {
    corso = await corsiRepository.modifica(id, datiCorso);
  } catch (err) {
    if (err.code === "23503") {
      throw new ErroreHttp(400, "Categoria non esistente");
    }
    throw err;
  }
  if (!corso) {
    throw new ErroreHttp(404, "Corso non trovato");
  }
  return corso;
}

export async function disattiva(idTesto) {
  const corso = await corsiRepository.disattiva(leggiId(idTesto));
  if (!corso) {
    throw new ErroreHttp(404, "Corso non trovato");
  }
  return corso;
}

export async function elimina(idTesto) {
  const id = leggiId(idTesto);
  let cancellate;
  try {
    cancellate = await corsiRepository.elimina(id);
  } catch (err) {
    // 23503 qui vuol dire: ci sono assegnazioni che puntano a questo corso.
    // È la regola della traccia, garantita dalla chiave esterna nel database.
    if (err.code === "23503") {
      throw new ErroreHttp(
        409,
        "Il corso ha delle assegnazioni: non si può eliminare, puoi solo disattivarlo",
      );
    }
    throw err;
  }
  if (cancellate === 0) {
    throw new ErroreHttp(404, "Corso non trovato");
  }
}
