-- Academy aziendale: schema del database (PostgreSQL 17)
-- Cancella e ricrea le tabelle: si può rieseguire quando serve.
-- I nomi sono in inglese; i valori mostrati nell'app (ruoli, stati) restano in italiano.

BEGIN;

DROP VIEW IF EXISTS assignments_view;

DROP TABLE IF EXISTS course_assignments;
DROP TABLE IF EXISTS courses;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
    user_id       INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    first_name    VARCHAR(50)  NOT NULL CHECK (btrim(first_name) <> ''),
    last_name     VARCHAR(50)  NOT NULL CHECK (btrim(last_name) <> ''),
    email         VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL CHECK (role IN ('Dipendente', 'Referente'))
);

CREATE TABLE categories (
    category_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE CHECK (btrim(name) <> '')
);

-- Un corso non attivo resta nel catalogo ma non si può più assegnare.
CREATE TABLE courses (
    course_id      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title          VARCHAR(150) NOT NULL CHECK (btrim(title) <> ''),
    description    TEXT         NOT NULL DEFAULT '',
    category_id    INTEGER      NOT NULL REFERENCES categories (category_id),
    duration_hours INTEGER      NOT NULL CHECK (duration_hours > 0),
    mandatory      BOOLEAN      NOT NULL DEFAULT false,
    active         BOOLEAN      NOT NULL DEFAULT true
);

-- "Scaduto" non si salva: si calcola in lettura ('In corso' con due_date < oggi).
-- course_id senza ON DELETE: un corso con assegnazioni non si può eliminare.
CREATE TABLE course_assignments (
    assignment_id  INTEGER     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id      INTEGER     NOT NULL REFERENCES courses (course_id),
    employee_id    INTEGER     NOT NULL REFERENCES users (user_id),
    assigned_date  DATE        NOT NULL DEFAULT CURRENT_DATE,
    due_date       DATE        NOT NULL,
    status         VARCHAR(20) NOT NULL DEFAULT 'In corso'
                   CHECK (status IN ('In corso', 'Completato', 'Annullato')),
    completed_date DATE,

    CHECK (due_date >= assigned_date),
    CHECK (completed_date >= assigned_date),
    -- La data di completamento c'è se e solo se il corso è completato.
    CHECK ((status = 'Completato') = (completed_date IS NOT NULL))
);

-- Assegnazioni con i dati di corso, categoria e dipendente.
-- Lo stato "Scaduto" si calcola qui: 'In corso' con scadenza già passata.
CREATE VIEW assignments_view AS
SELECT a.assignment_id,
       a.course_id,
       c.title,
       c.description,
       c.category_id,
       cat.name AS category,
       c.duration_hours,
       c.mandatory,
       a.employee_id,
       u.first_name || ' ' || u.last_name AS employee,
       a.assigned_date,
       a.due_date,
       a.completed_date,
       CASE WHEN a.status = 'In corso' AND a.due_date < CURRENT_DATE
            THEN 'Scaduto' ELSE a.status END AS status
FROM course_assignments a
JOIN courses c ON c.course_id = a.course_id
JOIN categories cat ON cat.category_id = c.category_id
JOIN users u ON u.user_id = a.employee_id;

COMMIT;
