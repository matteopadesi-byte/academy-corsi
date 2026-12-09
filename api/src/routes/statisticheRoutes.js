import { Router } from "express";
import * as statisticheController from "../controllers/statisticheController.js";
import { autentica, soloReferenti } from "../middlewares/autenticazione.js";

const router = Router();

// Le statistiche sono visibili solo ai referenti (regola della traccia).
router.get("/academy", autentica, soloReferenti, statisticheController.academy);

export default router;
