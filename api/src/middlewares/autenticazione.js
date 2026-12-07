import { verificaToken } from '../utils/token.js';

export function autentica(req, res, next) {
  const intestazione = req.get('Authorization') ?? '';
  const [schema, token] = intestazione.split(' ');

  if (schema !== 'Bearer' || !token) {
    res.set('WWW-Authenticate', 'Bearer');
    return res.status(401).json({ errore: 'Token mancante' });
  }

  try {
    const payload = verificaToken(token);
    req.utente = { id: Number(payload.sub), ruolo: payload.ruolo };
    next();
  } catch (err) {
    res.set('WWW-Authenticate', 'Bearer error="invalid_token"');
    const errore = err.name === 'TokenExpiredError' ? 'Token scaduto' : 'Token non valido';
    return res.status(401).json({ errore });
  }
}

export function richiediRuolo(...ruoliAmmessi) {
  return (req, res, next) => {
    if (!req.utente) {
      res.set('WWW-Authenticate', 'Bearer');
      return res.status(401).json({ errore: 'Token mancante' });
    }
    if (!ruoliAmmessi.includes(req.utente.ruolo)) {
      return res.status(403).json({ errore: 'Operazione non consentita per il tuo ruolo' });
    }
    next();
  };
}

export const soloResponsabili = richiediRuolo('Responsabile');
export const soloDipendenti = richiediRuolo('Dipendente');
