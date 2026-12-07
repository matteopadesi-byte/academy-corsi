import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

export function firmaToken(utente) {
  return jwt.sign(
    { sub: String(utente.utente_id), ruolo: utente.ruolo },
    config.jwtSecret,
    { algorithm: 'HS256', expiresIn: config.jwtExpiresIn }
  );
}

export function verificaToken(token) {
  return jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
}
