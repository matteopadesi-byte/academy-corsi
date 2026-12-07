// Indirizzo dell'API: tutte le chiamate partono da qui.
const BASE_URL = "/api";

// Prepara gli header da mandare insieme a ogni richiesta.
function creaHeaders() {
  const headers = {
    "Content-Type": "application/json",
  };

  // Se l'utente ha fatto il login, aggiunge il token.
  const token = localStorage.getItem("token");
  if (token) {
    headers.Authorization = "Bearer " + token;
  }

  return headers;
}

// Controlla la risposta del server.
// Se è un errore lo lancia, altrimenti restituisce i dati.
async function leggiRisposta(risposta) {
  const dati = await risposta.json();

  if (risposta.ok === false) {
    const errore = new Error(dati.errore);
    errore.stato = risposta.status;
    throw errore;
  }

  return dati;
}

// Chiede dei dati all'API. Es. apiGet("/richieste")
export async function apiGet(percorso) {
  const risposta = await fetch(BASE_URL + percorso, {
    method: "GET",
    headers: creaHeaders(),
  });

  return leggiRisposta(risposta);
}

// Manda dei dati all'API. Es. apiPost("/utenti/login", { email, password })
export async function apiPost(percorso, corpo) {
  const risposta = await fetch(BASE_URL + percorso, {
    method: "POST",
    headers: creaHeaders(),
    body: JSON.stringify(corpo),
  });

  return leggiRisposta(risposta);
}

// Modifica dei dati sull'API. Es. apiPut("/richieste/5", { dataInizio, ... })
export async function apiPut(percorso, corpo) {
  const risposta = await fetch(BASE_URL + percorso, {
    method: "PUT",
    headers: creaHeaders(),
    body: JSON.stringify(corpo),
  });

  return leggiRisposta(risposta);
}

// Elimina dei dati sull'API. Es. apiDelete("/richieste/5")
export async function apiDelete(percorso) {
  const risposta = await fetch(BASE_URL + percorso, {
    method: "DELETE",
    headers: creaHeaders(),
  });

  // 204 = eliminata, ma la risposta è vuota: non c'è niente da leggere con .json().
  if (risposta.status === 204) {
    return null;
  }

  return leggiRisposta(risposta);
}
