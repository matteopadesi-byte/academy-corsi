import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { apiGet, apiPost, apiPut } from "../api.js";

// Un solo form per creare e modificare un corso:
// /courses/new      -> nessun id: creazione
// /courses/5/edit   -> id = "5": modifica
function CourseForm() {
  const { id } = useParams();
  const isEdit = id !== undefined;
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [durationHours, setDurationHours] = useState("");
  const [mandatory, setMandatory] = useState(false);
  const [active, setActive] = useState(true);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState("");

  // Quando la pagina si apre carica le categorie e, in modifica, il corso.
  useEffect(() => {
    async function loadData() {
      try {
        const categoriesData = await apiGet("/categories");
        setCategories(categoriesData);

        // In modifica riempio il form con i dati attuali del corso.
        if (id !== undefined) {
          const course = await apiGet("/courses/" + id);
          setTitle(course.title);
          setDescription(course.description);
          // I campi del form lavorano con il testo: converto i numeri con String.
          setCategoryId(String(course.category_id));
          setDurationHours(String(course.duration_hours));
          setMandatory(course.mandatory);
          setActive(course.active);
        }
      } catch (err) {
        setError(err.message);
      }
    }

    loadData();
  }, [id]);

  // Parte quando il referente preme "Salva".
  async function handleSubmit(e) {
    e.preventDefault(); // evita che la pagina si ricarichi

    // Categoria e durata nei campi sono testo: all'API le mando come numeri.
    const course = {
      title: title,
      description: description,
      categoryId: Number(categoryId),
      durationHours: Number(durationHours),
      mandatory: mandatory,
      active: active,
    };

    try {
      if (isEdit) {
        await apiPut("/courses/" + id, course);
      } else {
        await apiPost("/courses", course);
      }
      alert(isEdit ? "Corso modificato" : "Corso creato");
      navigate("/courses");
    } catch (err) {
      // Es. "La durata deve essere un numero intero di ore maggiore di zero"
      setError(err.message);
    }
  }

  return (
    <main>
      <Link to="/courses">Torna al catalogo</Link>
      <h1>{isEdit ? "Modifica corso" : "Nuovo corso"}</h1>

      {/* required, min e l'opzione vuota del select sono la validazione del browser.
          Il controllo che conta resta quello del backend. */}
      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="title">Titolo</label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="description">Descrizione</label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="category">Categoria</label>
          <select
            id="category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
          >
            <option value="">Scegli una categoria</option>
            {categories.map((category) => {
              return (
                <option key={category.category_id} value={category.category_id}>
                  {category.name}
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label htmlFor="duration">Durata (ore)</label>
          <input
            id="duration"
            type="number"
            min="1"
            step="1"
            value={durationHours}
            onChange={(e) => setDurationHours(e.target.value)}
            required
          />
        </div>

        {/* Per le caselle di spunta si usano "checked" ed e.target.checked (true/false). */}
        <div>
          <label>
            <input
              type="checkbox"
              checked={mandatory}
              onChange={(e) => setMandatory(e.target.checked)}
            />
            Obbligatorio
          </label>
        </div>

        <div>
          <label>
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
            />
            Attivo (si può assegnare)
          </label>
        </div>

        <button type="submit">Salva</button>
      </form>

      {error && <p role="alert">{error}</p>}
    </main>
  );
}

export default CourseForm;
