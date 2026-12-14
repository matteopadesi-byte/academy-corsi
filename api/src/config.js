import pg from "pg";

// ===== Impostazioni lette dal file .env =====
// Se manca qualcosa di indispensabile l'API non parte e spiega il perché.

if (!process.env.DATABASE_URL) {
  console.error(
    "DATABASE_URL non è impostata. Copia .env.example in .env e compila i valori.",
  );
  process.exit(1);
}

// La chiave che firma i token: se è corta è facile da indovinare.
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error(
    "JWT_SECRET non è impostata o è troppo corta (minimo 32 caratteri). Vedi .env.example.",
  );
  process.exit(1);
}

export const config = {
  port: process.env.PORT ?? 3000,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "1h",
};

// ===== Collegamento al database =====

// 1082 è il tipo DATE di Postgres: lo lasciamo come testo "AAAA-MM-GG".
// Altrimenti diventa un Date JavaScript e, per il fuso orario, può slittare al giorno prima.
pg.types.setTypeParser(1082, (value) => value);

// Il pool tiene aperti alcuni collegamenti e li riusa: tutte le query passano da qui.
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
