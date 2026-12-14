import { Routes, Route } from "react-router";
import Home from "./components/Home.jsx";
import Login from "./components/Login.jsx";
import Register from "./components/Register.jsx";
import NotFound from "./components/NotFound.jsx";
import Menu from "./components/Menu.jsx";
import RequireRole from "./components/RequireRole.jsx";
import MyCourses from "./components/MyCourses.jsx";
import CourseDetail from "./components/CourseDetail.jsx";
import Courses from "./components/Courses.jsx";
import CourseForm from "./components/CourseForm.jsx";
import Assignments from "./components/Assignments.jsx";
import AssignmentForm from "./components/AssignmentForm.jsx";
import Statistics from "./components/Statistics.jsx";

function App() {
  return (
    <>
      {/* Il menu sta fuori da Routes: così compare sopra a tutte le pagine. */}
      <Menu />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Pagine del dipendente: RequireRole le mostra solo a chi ha quel ruolo. */}
        <Route
          path="/my-courses"
          element={
            <RequireRole role="Dipendente">
              <MyCourses />
            </RequireRole>
          }
        />
        <Route
          path="/my-courses/:id"
          element={
            <RequireRole role="Dipendente">
              <CourseDetail />
            </RequireRole>
          }
        />

        {/* Catalogo del referente: lo stesso CourseForm serve per creare e modificare. */}
        <Route
          path="/courses"
          element={
            <RequireRole role="Referente">
              <Courses />
            </RequireRole>
          }
        />
        <Route
          path="/courses/new"
          element={
            <RequireRole role="Referente">
              <CourseForm />
            </RequireRole>
          }
        />
        <Route
          path="/courses/:id/edit"
          element={
            <RequireRole role="Referente">
              <CourseForm />
            </RequireRole>
          }
        />

        {/* Assegnazioni del referente: lo stesso AssignmentForm serve per assegnare e modificare. */}
        <Route
          path="/assignments"
          element={
            <RequireRole role="Referente">
              <Assignments />
            </RequireRole>
          }
        />
        <Route
          path="/assignments/new"
          element={
            <RequireRole role="Referente">
              <AssignmentForm />
            </RequireRole>
          }
        />
        <Route
          path="/assignments/:id/edit"
          element={
            <RequireRole role="Referente">
              <AssignmentForm />
            </RequireRole>
          }
        />

        {/* Statistiche: solo per il referente. */}
        <Route
          path="/statistics"
          element={
            <RequireRole role="Referente">
              <Statistics />
            </RequireRole>
          }
        />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

export default App;
