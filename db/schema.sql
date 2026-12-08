-- =====================================================================
-- Academy aziendale: gestione di percorsi formativi interni
-- Schema del database - PostgreSQL 17
--
-- Esecuzione (da eseguire in un database dedicato, ad esempio "academy"):
--   psql -U utente_app -d academy -f db/schema.sql
--
-- ATTENZIONE: lo script elimina e ricrea le tabelle, quindi cancella
-- tutti i dati presenti. Serve a poter ripartire da zero durante lo sviluppo.
-- =====================================================================

BEGIN;

DROP TABLE IF EXISTS assegnazioni_corsi;
DROP TABLE IF EXISTS corsi;
DROP TABLE IF EXISTS categorie;
DROP TABLE IF EXISTS utenti;

-- ---------------------------------------------------------------------
-- Utenti
-- La password non viene mai salvata in chiaro: si salva solo l'hash bcrypt.
-- ---------------------------------------------------------------------
CREATE TABLE utenti (
    utente_id      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome           VARCHAR(50)  NOT NULL CHECK (btrim(nome) <> ''),
    cognome        VARCHAR(50)  NOT NULL CHECK (btrim(cognome) <> ''),
    email          VARCHAR(100) NOT NULL UNIQUE CHECK (position('@' IN email) > 1),
    password_hash  VARCHAR(255) NOT NULL,
    ruolo          VARCHAR(20)  NOT NULL DEFAULT 'Dipendente'
                   CHECK (ruolo IN ('Dipendente', 'Referente')),
    data_creazione TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- Categorie dei corsi (Sicurezza, Informatica, ...)
-- ---------------------------------------------------------------------
CREATE TABLE categorie (
    categoria_id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome           VARCHAR(100) NOT NULL UNIQUE CHECK (btrim(nome) <> '')
);

-- ---------------------------------------------------------------------
-- Corsi del catalogo Academy
-- Un corso non attivo resta nel catalogo ma non si può più assegnare.
-- ---------------------------------------------------------------------
CREATE TABLE corsi (
    corso_id       INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titolo         VARCHAR(150) NOT NULL CHECK (btrim(titolo) <> ''),
    descrizione    TEXT         NOT NULL DEFAULT '',
    categoria_id   INTEGER      NOT NULL REFERENCES categorie (categoria_id),
    durata_ore     INTEGER      NOT NULL CHECK (durata_ore > 0),
    obbligatorio   BOOLEAN      NOT NULL DEFAULT false,
    attivo         BOOLEAN      NOT NULL DEFAULT true
);

-- ---------------------------------------------------------------------
-- Assegnazioni dei corsi ai dipendenti
--
-- Nel database si salvano solo gli stati Assegnato, Completato, Annullato.
-- "Scaduto" si calcola in lettura: un'assegnazione ancora 'Assegnato'
-- con data_scadenza < oggi viene mostrata come 'Scaduto'.
--
-- corso_id senza ON DELETE: un corso con assegnazioni non si può eliminare
-- (il backend risponde 409 prima di arrivare qui, il vincolo fa da rete).
-- ---------------------------------------------------------------------
CREATE TABLE assegnazioni_corsi (
    assegnazione_id    INTEGER     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    corso_id           INTEGER     NOT NULL REFERENCES corsi (corso_id),
    dipendente_id      INTEGER     NOT NULL REFERENCES utenti (utente_id) ON DELETE CASCADE,
    data_assegnazione  DATE        NOT NULL DEFAULT CURRENT_DATE,
    data_scadenza      DATE        NOT NULL,
    stato              VARCHAR(20) NOT NULL DEFAULT 'Assegnato'
                       CHECK (stato IN ('Assegnato', 'Completato', 'Annullato')),
    data_completamento DATE,

    CONSTRAINT assegnazioni_scadenza_ck CHECK (data_scadenza >= data_assegnazione),
    CONSTRAINT assegnazioni_completamento_ck CHECK (data_completamento >= data_assegnazione),

    -- La data di completamento c'è solo (e sempre) se il corso è completato.
    CONSTRAINT assegnazioni_stato_ck CHECK (
        (stato = 'Completato') = (data_completamento IS NOT NULL)
    )
);

COMMIT;
