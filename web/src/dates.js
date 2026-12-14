// Il backend manda le date come testo "AAAA-MM-GG" (es. "2026-09-30").
// Questa funzione le mostra all'italiana: "30/09/2026".
// Se la data manca (es. corso non ancora completato) mostra "-".
export function formatDate(date) {
  if (!date) {
    return "-";
  }
  const [year, month, day] = date.split("-");
  return day + "/" + month + "/" + year;
}
