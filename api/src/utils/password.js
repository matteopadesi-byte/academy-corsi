import bcrypt from "bcryptjs";

// Trasforma la password in un hash bcrypt (12 = costo: più è alto, più è lento
// da calcolare e quindi più difficile da indovinare per tentativi).
export function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

// Confronta la password scritta al login con l'hash salvato nel database.
export function verificaPassword(password, hash) {
  return bcrypt.compare(password, hash);
}
