// Legge le impostazioni dal file .env (lo carica "node --env-file=.env").
// Se manca qualcosa di indispensabile l'API non parte e spiega il perché.
if (!process.env.DATABASE_URL) {
  console.error(
    "DATABASE_URL non è impostata. Copia .env.example in .env e compila i valori.",
  );
  process.exit(1);
}

// La chiave che firma i token: se è corta, è facile da indovinare.
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error(
    "JWT_SECRET non è impostata o è troppo corta (minimo 32 caratteri). Vedi .env.example.",
  );
  process.exit(1);
}

// "??" usa il valore a destra solo se quello a sinistra manca.
export const config = {
  port: process.env.PORT ?? 3000,
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "1h",
};
