import { Router } from "express";
import * as assegnazioniController from "../controllers/assegnazioniController.js";
import {
  autentica,
  soloDipendenti,
  soloReferenti,
} from "../middlewares/autenticazione.js";

const router = Router();

// Tutte le rotte di questo file richiedono il login.
router.use(autentica);

// Elenco e dettaglio: entrambi i ruoli (il service limita il dipendente alle sue).
router.get("/", assegnazioniController.elenco);
router.get("/:id", assegnazioniController.dettaglio);
// Completare tocca solo al dipendente; assegnare e annullare solo al referente.
router.put("/:id/completa", soloDipendenti, assegnazioniController.completa);
router.post("/", soloReferenti, assegnazioniController.crea);
router.put("/:id/annulla", soloReferenti, assegnazioniController.annulla);

export default router;
