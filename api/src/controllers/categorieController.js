import * as categorieService from "../services/categorieService.js";

export async function elenco(req, res) {
  res.json(await categorieService.elenco());
}
