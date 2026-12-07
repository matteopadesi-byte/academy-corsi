if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL non è impostata. Copia .env.example in .env e compila i valori.');
  process.exit(1);
}

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET non è impostata o è troppo corta (minimo 32 caratteri). Vedi .env.example.');
  process.exit(1);
}

export const config = {
  port: process.env.PORT ?? 3000,
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1h',
};
