import express from "express";
import fs from "node:fs";
import path from "node:path";
import { config } from "./src/config/env.js";
import {
  rottaNonTrovata,
  gestioneErrori,
} from "./src/middlewares/gestioneErrori.js";
import rotte from "./src/routes/index.js";

const app = express();
// Cartella del frontend compilato (npm run build in web/): serve solo per il deploy.
const cartellaFrontend = path.join(import.meta.dirname, "..", "web", "dist");

// Legge il corpo JSON delle richieste e lo mette in req.body.
app.use(express.json());
// Tutte le API sotto /api (l'elenco è in src/routes/index.js).
app.use("/api", rotte);
// Un URL /api/... che non esiste risponde 404 in JSON.
app.use("/api", rottaNonTrovata);

// Nel deploy l'API serve anche le pagine React: ogni altro URL riceve index.html
// e poi è React Router a scegliere la pagina. In locale la cartella non c'è.
if (fs.existsSync(cartellaFrontend)) {
  app.use(express.static(cartellaFrontend));
  app.get("/{*percorso}", (req, res) => {
    res.sendFile(path.join(cartellaFrontend, "index.html"));
  });
}

app.use(rottaNonTrovata);
// Va per ultimo: riceve tutti gli errori lanciati prima (vedi gestioneErrori.js).
app.use(gestioneErrori);

app.listen(config.port, () => {
  console.log(`API su http://localhost:${config.port}`);
});
