import * as statisticheService from "../services/statisticheService.js";

export async function academy(req, res) {
  res.json(await statisticheService.academy(req.query));
}
