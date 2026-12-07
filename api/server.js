import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './src/config/env.js';
import { logChiamate } from './src/middlewares/logChiamate.js';
import { rottaNonTrovata, gestioneErrori } from './src/middlewares/gestioneErrori.js';
import rotte from './src/routes/index.js';

const app = express();
const cartellaFrontend = path.join(import.meta.dirname, '..', 'web', 'dist');

app.use(logChiamate);
app.use(express.json());
app.use('/api', rotte);
app.use('/api', rottaNonTrovata);

if (fs.existsSync(cartellaFrontend)) {
  app.use(express.static(cartellaFrontend));
  app.get('/{*percorso}', (req, res) => {
    res.sendFile(path.join(cartellaFrontend, 'index.html'));
  });
}

app.use(rottaNonTrovata);
app.use(gestioneErrori);

app.listen(config.port, () => {
  console.log(`API su http://localhost:${config.port}`);
});
