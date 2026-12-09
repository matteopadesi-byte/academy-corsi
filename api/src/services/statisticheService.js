import * as statisticheRepository from "../repositories/statisticheRepository.js";
import { ErroreHttp } from "../utils/ErroreHttp.js";
import { leggiFiltroId } from "../utils/validazione.js";

// Filtri facoltativi: mese (AAAA-MM), categoriaId, dipendenteId.
export async function academy(query) {
  // /^\d{4}-\d{2}$/ vuol dire: 4 cifre, un trattino, 2 cifre (es. 2026-10).
  if (query.mese && !/^\d{4}-\d{2}$/.test(query.mese)) {
    throw new ErroreHttp(400, "Il mese deve essere nel formato AAAA-MM");
  }

  return statisticheRepository.academy({
    mese: query.mese || null,
    categoriaId: leggiFiltroId(query.categoriaId),
    dipendenteId: leggiFiltroId(query.dipendenteId),
  });
}
