import { Routes, Route } from "react-router";
import Home from "./components/Home.jsx";
import Login from "./components/Login.jsx";
import Registrazione from "./components/Registrazione.jsx";
import NonTrovata from "./components/NonTrovata.jsx";
import Menu from "./components/Menu.jsx";
import MieiCorsi from "./components/MieiCorsi.jsx";
import DettaglioCorso from "./components/DettaglioCorso.jsx";
import Corsi from "./components/Corsi.jsx";
import FormCorso from "./components/FormCorso.jsx";
import SoloRuolo from "./components/SoloRuolo.jsx";
import Assegnazioni from "./components/Assegnazioni.jsx";
import NuovaAssegnazione from "./components/NuovaAssegnazione.jsx";
import Statistiche from "./components/Statistiche.jsx";

function App() {
  return (
    <>
      {/* Il menu sta fuori da Routes: così compare sopra a tutte le pagine. */}
      <Menu />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registrazione" element={<Registrazione />} />
        {/* Pagine del dipendente: SoloRuolo le mostra solo a chi ha quel ruolo. */}
        <Route
          path="/miei-corsi"
          element={
            <SoloRuolo ruolo="Dipendente">
              <MieiCorsi />
            </SoloRuolo>
          }
        />
        <Route
          path="/miei-corsi/:id"
          element={
            <SoloRuolo ruolo="Dipendente">
              <DettaglioCorso />
            </SoloRuolo>
          }
        />

        {/* Catalogo del referente: lo stesso FormCorso serve per creare e modificare. */}
        <Route
          path="/corsi"
          element={
            <SoloRuolo ruolo="Referente">
              <Corsi />
            </SoloRuolo>
          }
        />
        <Route
          path="/corsi/nuovo"
          element={
            <SoloRuolo ruolo="Referente">
              <FormCorso />
            </SoloRuolo>
          }
        />
        <Route
          path="/corsi/:id/modifica"
          element={
            <SoloRuolo ruolo="Referente">
              <FormCorso />
            </SoloRuolo>
          }
        />

        {/* Assegnazioni del referente: elenco con filtri e form "Assegna". */}
        <Route
          path="/assegnazioni"
          element={
            <SoloRuolo ruolo="Referente">
              <Assegnazioni />
            </SoloRuolo>
          }
        />
        <Route
          path="/assegnazioni/nuova"
          element={
            <SoloRuolo ruolo="Referente">
              <NuovaAssegnazione />
            </SoloRuolo>
          }
        />

        {/* Statistiche: solo per il referente. */}
        <Route
          path="/statistiche"
          element={
            <SoloRuolo ruolo="Referente">
              <Statistiche />
            </SoloRuolo>
          }
        />

        <Route path="*" element={<NonTrovata />} />
      </Routes>
    </>
  );
}

export default App;
