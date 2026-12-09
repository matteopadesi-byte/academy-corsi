// Un errore che sa già quale codice HTTP rispondere (400, 404, 409...).
// I service fanno: throw new ErroreHttp(404, "Corso non trovato");
// poi gestioneErrori lo trasforma nella risposta { errore: "Corso non trovato" }.
export class ErroreHttp extends Error {
  constructor(stato, messaggio) {
    super(messaggio);
    this.stato = stato;
  }
}
