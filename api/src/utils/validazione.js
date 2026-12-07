import { ErroreHttp } from './ErroreHttp.js';

const MASSIMO_INTEGER = 2147483647;

export function isIdValido(valore) {
  return Number.isInteger(valore) && valore >= 1 && valore <= MASSIMO_INTEGER;
}

export function leggiId(valore) {
  const id = /^\d+$/.test(valore) ? Number(valore) : NaN;
  if (!isIdValido(id)) {
    throw new ErroreHttp(400, 'Id non valido');
  }
  return id;
}

export function dataDiOggi() {
  const oggi = new Date();
  const mese = String(oggi.getMonth() + 1).padStart(2, '0');
  const giorno = String(oggi.getDate()).padStart(2, '0');
  return `${oggi.getFullYear()}-${mese}-${giorno}`;
}

export function isDataValida(valore) {
  if (typeof valore !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valore)) {
    return false;
  }
  const data = new Date(`${valore}T00:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valore;
}
