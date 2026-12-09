import { ErroreHttp } from "./ErroreHttp.js";

// Vero se il valore è una stringa non vuota (spazi esclusi).
// Si usa per nome, cognome, email, titolo del corso...
export function isTestoValido(valore) {
  return typeof valore === "string" && valore.trim() !== "";
}

// Il :id dell'URL arriva sempre come testo: lo trasformo in numero.
// Se non è un intero positivo (es. /api/corsi/abc) rispondo 400.
export function leggiId(valore) {
  const id = Number(valore);
  if (!Number.isInteger(id) || id < 1) {
    throw new ErroreHttp(400, "Id non valido");
  }
  return id;
}

// Filtro facoltativo nell'URL (?categoriaId=3): se manca vale null,
// altrimenti deve essere un id valido.
export function leggiFiltroId(valore) {
  return valore ? leggiId(valore) : null;
}
