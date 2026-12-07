import bcrypt from 'bcryptjs';

export function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export function verificaPassword(password, hash) {
  return bcrypt.compare(password, hash);
}
