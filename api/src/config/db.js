import pg from "pg";
import { config } from "./env.js";

// 1082 è il tipo DATE di Postgres: lo lasciamo come testo "AAAA-MM-GG".
// Senza questa riga pg lo trasforma in un Date JavaScript e, per il fuso
// orario, la data può slittare al giorno prima (es. 2026-09-30 -> 29/09).
pg.types.setTypeParser(1082, (valore) => valore);

export const pool = new pg.Pool({ connectionString: config.databaseUrl });
