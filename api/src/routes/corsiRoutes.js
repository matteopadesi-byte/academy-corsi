import { Router } from "express";
import * as corsiController from "../controllers/corsiController.js";
import { autentica, soloReferenti } from "../middlewares/autenticazione.js";

const router = Router();

// Tutto il catalogo è solo per il referente: prima il login, poi il ruolo.
router.use(autentica, soloReferenti);

router.get("/", corsiController.elenco);
router.get("/:id", corsiController.dettaglio);
router.post("/", corsiController.crea);
router.put("/:id", corsiController.modifica);
router.put("/:id/disattiva", corsiController.disattiva);
router.delete("/:id", corsiController.elimina);

export default router;
