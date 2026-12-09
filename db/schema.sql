-- Academy aziendale: schema del database (PostgreSQL 17)
-- Cancella e ricrea le tabelle: si può rieseguire quando serve.

BEGIN;

DROP VIEW IF EXISTS vista_assegnazioni;

DROP TABLE IF EXISTS assegnazioni_corsi;
DROP TABLE IF EXISTS corsi;
DROP TABLE IF EXISTS categorie;
DROP TABLE IF EXISTS utenti;

CREATE TABLE utenti (
    utente_id     INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome          VARCHAR(50)  NOT NULL CHECK (btrim(nome) <> ''),
    cognome       VARCHAR(50)  NOT NULL CHECK (btrim(cognome) <> ''),
    email         VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    ruolo         VARCHAR(20)  NOT NULL CHECK (ruolo IN ('Dipendente', 'Referente'))
);

CREATE TABLE categorie (
    categoria_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome         VARCHAR(100) NOT NULL UNIQUE CHECK (btrim(nome) <> '')
);

-- Un corso non attivo resta nel catalogo ma non si può più assegnare.
CREATE TABLE corsi (
    corso_id     INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titolo       VARCHAR(150) NOT NULL CHECK (btrim(titolo) <> ''),
    descrizione  TEXT         NOT NULL DEFAULT '',
    categoria_id INTEGER      NOT NULL REFERENCES categorie (categoria_id),
    durata_ore   INTEGER      NOT NULL CHECK (durata_ore > 0),
    obbligatorio BOOLEAN      NOT NULL DEFAULT false,
    attivo       BOOLEAN      NOT NULL DEFAULT true
);

-- "Scaduto" non si salva: si calcola in lettura ('In corso' con data_scadenza < oggi).
-- corso_id senza ON DELETE: un corso con assegnazioni non si può eliminare.
CREATE TABLE assegnazioni_corsi (
    assegnazione_id    INTEGER     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    corso_id           INTEGER     NOT NULL REFERENCES corsi (corso_id),
    dipendente_id      INTEGER     NOT NULL REFERENCES utenti (utente_id),
    data_assegnazione  DATE        NOT NULL DEFAULT CURRENT_DATE,
    data_scadenza      DATE        NOT NULL,
    stato              VARCHAR(20) NOT NULL DEFAULT 'In corso'
                       CHECK (stato IN ('In corso', 'Completato', 'Annullato')),
    data_completamento DATE,

    CHECK (data_scadenza >= data_assegnazione),
    CHECK (data_completamento >= data_assegnazione),
    -- La data di completamento c'è se e solo se il corso è completato.
    CHECK ((stato = 'Completato') = (data_completamento IS NOT NULL))
);

-- Assegnazioni con i dati di corso, categoria e dipendente.
-- Lo stato "Scaduto" si calcola qui: 'In corso' con scadenza già passata.
CREATE VIEW vista_assegnazioni AS
SELECT a.assegnazione_id,
       a.corso_id,
       c.titolo,
       c.descrizione,
       c.categoria_id,
       cat.nome AS categoria,
       c.durata_ore,
       c.obbligatorio,
       a.dipendente_id,
       u.nome || ' ' || u.cognome AS dipendente,
       a.data_assegnazione,
       a.data_scadenza,
       a.data_completamento,
       CASE WHEN a.stato = 'In corso' AND a.data_scadenza < CURRENT_DATE
            THEN 'Scaduto' ELSE a.stato END AS stato
FROM assegnazioni_corsi a
JOIN corsi c ON c.corso_id = a.corso_id
JOIN categorie cat ON cat.categoria_id = c.categoria_id
JOIN utenti u ON u.utente_id = a.dipendente_id;

COMMIT;
