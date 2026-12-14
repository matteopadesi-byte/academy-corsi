import { Router } from "express";
import { pool } from "../config.js";
import { authenticate } from "../middlewares.js";

// Rotte di /api/categories: per tutti gli utenti con il login
// (servono ai filtri e al form dei corsi).
const router = Router();

router.get("/", authenticate, async (req, res) => {
  const { rows } = await pool.query(
    "SELECT category_id, name FROM categories ORDER BY name",
  );
  res.json(rows);
});

export default router;
