import { Routes, Route } from "react-router";
import Home from "./components/Home.jsx";
import Login from "./components/Login.jsx";
import Registrazione from "./components/Registrazione.jsx";
import NonTrovata from "./components/NonTrovata.jsx";
import Menu from "./components/Menu.jsx";

function App() {
  return (
    <>
      {/* Il menu sta fuori da Routes: così compare sopra a tutte le pagine. */}
      <Menu />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registrazione" element={<Registrazione />} />
        <Route path="*" element={<NonTrovata />} />
      </Routes>
    </>
  );
}

export default App;
