import express from "express";
import fs from "node:fs";
import path from "node:path";
import { config } from "./src/config.js";
import { errorHandler, notFound } from "./src/middlewares.js";
import users from "./src/routes/users.js";
import categories from "./src/routes/categories.js";
import courses from "./src/routes/courses.js";
import assignments from "./src/routes/assignments.js";
import statistics from "./src/routes/statistics.js";

const app = express();

// Legge il corpo JSON delle richieste e lo mette in req.body.
app.use(express.json());

// ===== API: un file di src/routes per ogni argomento =====

app.use("/api/users", users);
app.use("/api/categories", categories);
app.use("/api/courses", courses);
app.use("/api/course-assignments", assignments);
app.use("/api/statistics", statistics);
app.use("/api", notFound);

// ===== Frontend compilato (solo nel deploy) =====
// Se esiste web/dist l'API serve anche le pagine React: ogni altro URL riceve
// index.html e poi React Router sceglie la pagina. In locale la cartella non c'è.

const frontendDir = path.join(import.meta.dirname, "..", "web", "dist");
if (fs.existsSync(frontendDir)) {
  app.use(express.static(frontendDir));
  app.get("/{*path}", (req, res) => {
    res.sendFile(path.join(frontendDir, "index.html"));
  });
}

// ===== Errori e avvio =====

app.use(notFound);
// Va per ultimo: riceve tutti gli errori lanciati nelle rotte.
app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`API su http://localhost:${config.port}`);
});
