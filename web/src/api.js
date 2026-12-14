// Indirizzo dell'API: tutte le chiamate partono da qui.
const BASE_URL = "/api";

// Prepara gli header da mandare insieme a ogni richiesta.
function createHeaders() {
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
async function readResponse(response) {
  let data;
  try {
    data = await response.json();
  } catch {
    // Risposta senza JSON: succede quando l'API è spenta o si sta riavviando.
    throw new Error("Server non raggiungibile, riprova tra poco");
  }

  if (response.ok === false) {
    const error = new Error(data.error);
    error.status = response.status;
    throw error;
  }

  return data;
}

// Chiede dei dati all'API. Es. apiGet("/courses")
export async function apiGet(path) {
  const response = await fetch(BASE_URL + path, {
    method: "GET",
    headers: createHeaders(),
  });

  return readResponse(response);
}

// Manda dei dati all'API. Es. apiPost("/users/login", { email, password })
export async function apiPost(path, body) {
  const response = await fetch(BASE_URL + path, {
    method: "POST",
    headers: createHeaders(),
    body: JSON.stringify(body),
  });

  return readResponse(response);
}

// Modifica dei dati sull'API. Es. apiPut("/courses/5", { title, ... })
export async function apiPut(path, body) {
  const response = await fetch(BASE_URL + path, {
    method: "PUT",
    headers: createHeaders(),
    body: JSON.stringify(body),
  });

  return readResponse(response);
}

// Elimina dei dati sull'API. Es. apiDelete("/courses/5")
export async function apiDelete(path) {
  const response = await fetch(BASE_URL + path, {
    method: "DELETE",
    headers: createHeaders(),
  });

  // 204 = eliminato, ma la risposta è vuota: non c'è niente da leggere con .json().
  if (response.status === 204) {
    return null;
  }

  return readResponse(response);
}
