import { useEffect, useState } from "react";
import { apiGet } from "../api.js";

// Riepilogo per mese e categoria (solo referente): assegnati, completati e
// percentuale di completamento, con filtri mese, categoria e dipendente.
function Statistics() {
  const [rows, setRows] = useState([]);
  const [categories, setCategories] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [monthFilter, setMonthFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Gli elenchi per i menu a tendina dei filtri: li carico una volta.
  useEffect(() => {
    async function loadLists() {
      try {
        const categoriesData = await apiGet("/categories");
        const employeesData = await apiGet("/users/employees");
        setCategories(categoriesData);
        setEmployees(employeesData);
      } catch (err) {
        setError(err.message);
      }
    }

    loadLists();
  }, []);

  // I calcoli li fa il backend (query con GROUP BY): qui chiedo i dati con i filtri.
  // Ogni volta che cambia un filtro, useEffect riparte e ricarica la tabella.
  useEffect(() => {
    async function loadStatistics() {
      // Un filtro vuoto non si aggiunge: per il backend vuol dire "tutti".
      let path = "/statistics/academy?";
      if (monthFilter !== "") {
        path = path + "month=" + monthFilter + "&";
      }
      if (categoryFilter !== "") {
        path = path + "categoryId=" + categoryFilter + "&";
      }
      if (employeeFilter !== "") {
        path = path + "employeeId=" + employeeFilter;
      }

      try {
        const data = await apiGet(path);
        setRows(data);
        setError(""); // dati arrivati: tolgo un eventuale errore precedente
      } catch (err) {
        setError(err.message);
      }
      setLoading(false);
    }

    loadStatistics();
  }, [monthFilter, categoryFilter, employeeFilter]);

  return (
    <main className="wide">
      <h1>Statistiche</h1>
      <p>
        Per ogni mese (della data di assegnazione) e categoria. Le assegnazioni
        annullate non sono contate.
      </p>

      {error && <p role="alert">{error}</p>}

      <div className="filters">
        {/* type="month" mostra un selettore di mese e dà un valore come "2026-10". */}
        <label htmlFor="month">Mese</label>
        <input
          id="month"
          type="month"
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
        />

        <label htmlFor="category">Categoria</label>
        <select
          id="category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="">Tutte</option>
          {categories.map((category) => {
            return (
              <option key={category.category_id} value={category.category_id}>
                {category.name}
              </option>
            );
          })}
        </select>

        <label htmlFor="employee">Dipendente</label>
        <select
          id="employee"
          value={employeeFilter}
          onChange={(e) => setEmployeeFilter(e.target.value)}
        >
          <option value="">Tutti</option>
          {employees.map((employee) => {
            return (
              <option key={employee.user_id} value={employee.user_id}>
                {employee.last_name} {employee.first_name}
              </option>
            );
          })}
        </select>
      </div>

      {loading && <p>Caricamento...</p>}

      {/* "=== 0" dà true o false: così evitiamo la trappola dello 0. */}
      {!loading && !error && rows.length === 0 && (
        <p>Nessun dato per i filtri scelti</p>
      )}

      {/* Grafico: una barra per riga, larga quanto la percentuale di completamento.
          Niente librerie: ogni barra è un div con width = percentuale. */}
      {rows.length > 0 && (
        <section className="chart" aria-label="Grafico del completamento">
          <h2>Percentuale di completamento</h2>
          {rows.map((row) => {
            return (
              <div
                key={row.month + row.category}
                className="chart-row"
                // title: il riquadro che compare tenendo il mouse sulla riga.
                title={
                  row.completedCount +
                  " completati su " +
                  row.assignmentCount +
                  " assegnati"
                }
              >
                <span>
                  {row.month} {row.category}
                </span>
                <div className="chart-track">
                  <div
                    className="chart-bar"
                    style={{ width: Number(row.completionRate) + "%" }}
                  ></div>
                </div>
                <span>{Number(row.completionRate)}%</span>
              </div>
            );
          })}
        </section>
      )}

      {rows.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Mese</th>
              <th>Categoria</th>
              <th>Assegnati</th>
              <th>Completati</th>
              <th>Completamento</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              return (
                // Mese + categoria è unico in ogni riga: lo uso come key.
                <tr key={row.month + row.category}>
                  <td>{row.month}</td>
                  <td>{row.category}</td>
                  <td>{row.assignmentCount}</td>
                  <td>{row.completedCount}</td>
                  <td>{row.completionRate}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </main>
  );
}

export default Statistics;
