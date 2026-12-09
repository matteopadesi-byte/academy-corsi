import { Router } from "express";
import * as categorieController from "../controllers/categorieController.js";
import { autentica } from "../middlewares/autenticazione.js";

const router = Router();

// Per tutti gli utenti collegati: servono ai filtri e al form dei corsi.
router.get("/", autentica, categorieController.elenco);

export default router;
