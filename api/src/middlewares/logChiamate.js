export function logChiamate(req, res, next) {
  const inizio = process.hrtime.bigint();

  res.on('finish', () => {
    const durataMs = Number(process.hrtime.bigint() - inizio) / 1e6;
    const percorso = req.originalUrl.split('?')[0];
    const utente = req.utente?.id ?? '-';

    console.log(
      `${new Date().toISOString()} ${req.method} ${percorso} ${res.statusCode} ${durataMs.toFixed(0)}ms utente=${utente}`
    );
  });

  next();
}
