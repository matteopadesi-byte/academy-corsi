import { ErroreHttp } from '../utils/ErroreHttp.js';

export function rottaNonTrovata(req, res) {
  res.status(404).json({ errore: 'Rotta non trovata' });
}

export function gestioneErrori(err, req, res, next) {
  if (err instanceof ErroreHttp) {
    return res.status(err.stato).json({ errore: err.message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ errore: 'JSON non valido' });
  }
  console.error(err);
  res.status(500).json({ errore: 'Errore interno del server' });
}
