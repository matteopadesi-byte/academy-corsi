import * as categorieRepository from "../repositories/categorieRepository.js";

// Nessuna regola da controllare: il service passa solo i dati.
export async function elenco() {
  return categorieRepository.elenco();
}
