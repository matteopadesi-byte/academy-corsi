-- =====================================================================
-- Academy aziendale: dati di test
-- Da eseguire dopo schema.sql:
--   psql -U utente_app -d academy -f db/seed.sql
--
-- Tutti gli utenti hanno la stessa password: Password123!
-- (hash bcrypt con costo 12, generati con bcryptjs)
--
-- Utenti:
--   Referenti:  laura.bianchi@azienda.example, marco.ferri@azienda.example
--   Dipendenti: mario.rossi, giulia.verdi, luca.esposito, sara.colombo,
--               paolo.ricci (@azienda.example)
--               elena.marino@azienda.example non ha assegnazioni (caso "elenco vuoto")
--
-- Corsi:
--   - "Gestione del tempo": non attivo ma con assegnazioni (non eliminabile -> 409)
--   - "Excel base (edizione 2025)": non attivo e senza assegnazioni (eliminabile)
--   - "Public speaking": attivo e senza assegnazioni (eliminabile)
--
-- Assegnazioni (settembre-dicembre 2026, oggi = 8/12/2026):
--   - tutti gli stati; "Scaduto" = 'Assegnato' con scadenza passata
--   - mario.rossi ha un'assegnazione per ogni stato
--   - un completamento dopo la scadenza (sara.colombo, Sicurezza generale)
--   - più mesi, categorie e dipendenti per provare filtri e statistiche
-- =====================================================================

BEGIN;

-- Svuota le tabelle e riparte con gli id da 1, così lo script si può rieseguire.
TRUNCATE assegnazioni_corsi, corsi, categorie, utenti RESTART IDENTITY CASCADE;

-- ---------------------------------------------------------------------
-- Utenti
-- ---------------------------------------------------------------------
INSERT INTO utenti (nome, cognome, email, password_hash, ruolo) VALUES
  ('Laura', 'Bianchi',  'laura.bianchi@azienda.example', '$2a$12$alvKs7gYG3Fm/CS6HPdAgOOHXaDVcOmHZng.yRuqSpkFMZYQht7bq', 'Referente'),
  ('Marco', 'Ferri',    'marco.ferri@azienda.example',   '$2a$12$V/hu0XnTK/.vMmNH6aQUkeIVq11UCUOMKi6ldYo6Yo/cPnCcsJK3.', 'Referente'),
  ('Mario', 'Rossi',    'mario.rossi@azienda.example',   '$2a$12$0.2lKXVy15CaZvFuKABmNO2jVrivKAMeXFb/EXAkGQMqfiLjNcPXG', 'Dipendente'),
  ('Giulia','Verdi',    'giulia.verdi@azienda.example',  '$2a$12$AmGQZhj4j2aOMNQ9e/CsuOYLzHbxe4G51ZOG7DAb22N4FXjmzFTIe', 'Dipendente'),
  ('Luca',  'Esposito', 'luca.esposito@azienda.example', '$2a$12$F4y3zKQP0IZeaav07waANenMAJ6BPxjwqcTMsq8Z47vPR1iuIQKom', 'Dipendente'),
  ('Sara',  'Colombo',  'sara.colombo@azienda.example',  '$2a$12$TXrsMAO1kMSuf/1V05M1YeISdeNJxJG1/Iwfm7iEzw3BlPKhNiJEG', 'Dipendente'),
  ('Paolo', 'Ricci',    'paolo.ricci@azienda.example',   '$2a$12$9X53pOKYwLy.MlMK2wiYA.Tl5rSEhLzcFAFyPDf4Q6YxRu66zp6YW', 'Dipendente'),
  ('Elena', 'Marino',   'elena.marino@azienda.example',  '$2a$12$/mh2BxA78z.l0hHM3qSk9.S.qErJCbQbaSfE/WUayF2BDiJgLKNpu', 'Dipendente');

-- ---------------------------------------------------------------------
-- Categorie
-- ---------------------------------------------------------------------
INSERT INTO categorie (nome) VALUES
  ('Sicurezza'),
  ('Normativa e compliance'),
  ('Informatica'),
  ('Soft skills'),
  ('Lingue');

-- ---------------------------------------------------------------------
-- Corsi
-- L'id della categoria si ricava dal nome, così il seed non dipende
-- dai valori generati dalle colonne IDENTITY.
-- ---------------------------------------------------------------------
INSERT INTO corsi (titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo)
SELECT v.titolo, v.descrizione, c.categoria_id, v.durata_ore, v.obbligatorio, v.attivo
FROM (VALUES
  ('Sicurezza sul lavoro - formazione generale', 'Concetti di rischio, danno, prevenzione e protezione (D.Lgs. 81/08).',     'Sicurezza',              4,  true,  true),
  ('Antincendio rischio basso',                  'Prevenzione incendi, uso degli estintori e procedure di evacuazione.',     'Sicurezza',              4,  true,  true),
  ('Primo soccorso',                             'Gestione delle emergenze sanitarie in attesa dei soccorsi.',              'Sicurezza',              12, false, true),
  ('GDPR e protezione dei dati personali',       'Principi del Regolamento UE 2016/679 e buone pratiche in ufficio.',       'Normativa e compliance', 3,  true,  true),
  ('Modello 231 e codice etico',                 'Responsabilità amministrativa dell''ente e comportamenti corretti.',      'Normativa e compliance', 2,  true,  true),
  ('Sicurezza informatica e phishing',           'Riconoscere email sospette, password robuste e autenticazione a due fattori.', 'Informatica',        2,  true,  true),
  ('Excel avanzato',                             'Tabelle pivot, CERCA.X, grafici dinamici e introduzione a Power Query.',  'Informatica',            8,  false, true),
  ('Excel base (edizione 2025)',                 'Vecchia edizione del corso base, sostituita da Excel avanzato.',          'Informatica',            6,  false, false),
  ('Comunicazione efficace',                     'Ascolto attivo, feedback e gestione delle riunioni.',                     'Soft skills',            6,  false, true),
  ('Gestione del tempo',                         'Priorità, pianificazione settimanale e gestione delle interruzioni.',     'Soft skills',            4,  false, false),
  ('Public speaking',                            'Preparare e presentare un intervento davanti a un pubblico.',             'Soft skills',            8,  false, true),
  ('Inglese commerciale B1',                     'Email, telefonate e riunioni in inglese con clienti e fornitori.',        'Lingue',                 20, false, true)
) AS v(titolo, descrizione, categoria, durata_ore, obbligatorio, attivo)
JOIN categorie c ON c.nome = v.categoria;

-- ---------------------------------------------------------------------
-- Assegnazioni
-- Gli id di dipendenti e corsi si ricavano da email e titolo.
-- ---------------------------------------------------------------------
INSERT INTO assegnazioni_corsi
  (dipendente_id, corso_id, data_assegnazione, data_scadenza, stato, data_completamento)
SELECT u.utente_id,
       c.corso_id,
       v.data_assegnazione::date,
       v.data_scadenza::date,
       v.stato,
       v.data_completamento::date
FROM (VALUES
  -- Settembre 2026
  ('mario.rossi@azienda.example',   'Sicurezza sul lavoro - formazione generale', '2026-09-01', '2026-09-30', 'Completato', '2026-09-18'),
  ('giulia.verdi@azienda.example',  'Sicurezza sul lavoro - formazione generale', '2026-09-01', '2026-09-30', 'Completato', '2026-09-25'),
  ('luca.esposito@azienda.example', 'Sicurezza sul lavoro - formazione generale', '2026-09-01', '2026-09-30', 'Assegnato',  NULL),
  ('sara.colombo@azienda.example',  'Sicurezza sul lavoro - formazione generale', '2026-09-01', '2026-09-30', 'Completato', '2026-10-02'),
  ('paolo.ricci@azienda.example',   'GDPR e protezione dei dati personali',       '2026-09-07', '2026-10-31', 'Completato', '2026-10-10'),
  ('mario.rossi@azienda.example',   'Gestione del tempo',                         '2026-09-10', '2026-11-30', 'Annullato',  NULL),
  ('giulia.verdi@azienda.example',  'Gestione del tempo',                         '2026-09-10', '2026-11-30', 'Completato', '2026-10-20'),

  -- Ottobre 2026
  ('mario.rossi@azienda.example',   'GDPR e protezione dei dati personali',       '2026-10-01', '2026-11-30', 'Completato', '2026-11-12'),
  ('giulia.verdi@azienda.example',  'GDPR e protezione dei dati personali',       '2026-10-01', '2026-11-30', 'Assegnato',  NULL),
  ('mario.rossi@azienda.example',   'Sicurezza informatica e phishing',           '2026-10-05', '2026-10-31', 'Assegnato',  NULL),
  ('luca.esposito@azienda.example', 'Sicurezza informatica e phishing',           '2026-10-05', '2026-10-31', 'Completato', '2026-10-15'),
  ('sara.colombo@azienda.example',  'Sicurezza informatica e phishing',           '2026-10-05', '2026-10-31', 'Completato', '2026-10-28'),
  ('paolo.ricci@azienda.example',   'Excel avanzato',                             '2026-10-12', '2026-12-31', 'Assegnato',  NULL),
  ('luca.esposito@azienda.example', 'Comunicazione efficace',                     '2026-10-20', '2026-12-20', 'Annullato',  NULL),

  -- Novembre 2026
  ('mario.rossi@azienda.example',   'Antincendio rischio basso',                  '2026-11-03', '2027-01-31', 'Assegnato',  NULL),
  ('giulia.verdi@azienda.example',  'Antincendio rischio basso',                  '2026-11-03', '2027-01-31', 'Completato', '2026-11-20'),
  ('luca.esposito@azienda.example', 'Antincendio rischio basso',                  '2026-11-03', '2027-01-31', 'Assegnato',  NULL),
  ('sara.colombo@azienda.example',  'Modello 231 e codice etico',                 '2026-11-10', '2026-11-30', 'Assegnato',  NULL),
  ('paolo.ricci@azienda.example',   'Modello 231 e codice etico',                 '2026-11-10', '2026-11-30', 'Completato', '2026-11-25'),
  ('sara.colombo@azienda.example',  'Inglese commerciale B1',                     '2026-11-16', '2027-05-31', 'Assegnato',  NULL),

  -- Dicembre 2026
  ('mario.rossi@azienda.example',   'Excel avanzato',                             '2026-12-01', '2027-02-28', 'Assegnato',  NULL),
  ('giulia.verdi@azienda.example',  'Primo soccorso',                             '2026-12-01', '2027-03-31', 'Assegnato',  NULL),
  ('paolo.ricci@azienda.example',   'Sicurezza informatica e phishing',           '2026-12-02', '2026-12-31', 'Completato', '2026-12-04'),
  ('luca.esposito@azienda.example', 'Primo soccorso',                             '2026-12-03', '2027-03-31', 'Assegnato',  NULL)
) AS v(email, titolo, data_assegnazione, data_scadenza, stato, data_completamento)
JOIN utenti u ON u.email = v.email
JOIN corsi c  ON c.titolo = v.titolo;

COMMIT;
