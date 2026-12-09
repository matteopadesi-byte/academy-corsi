import { Router } from "express";
import utentiRoutes from "./utentiRoutes.js";
import categorieRoutes from "./categorieRoutes.js";
import assegnazioniRoutes from "./assegnazioniRoutes.js";
import corsiRoutes from "./corsiRoutes.js";
import statisticheRoutes from "./statisticheRoutes.js";

// "Centralino" delle rotte: server.js lo monta su /api,
// qui ogni risorsa riceve il suo prefisso (/api + /utenti + /login = /api/utenti/login).
const router = Router();

router.use("/utenti", utentiRoutes);
router.use("/categorie", categorieRoutes);
router.use("/assegnazioni-corsi", assegnazioniRoutes);
router.use("/corsi", corsiRoutes);
router.use("/statistiche", statisticheRoutes);

export default router;
