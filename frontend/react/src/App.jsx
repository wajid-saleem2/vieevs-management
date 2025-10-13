import "./App.css";
import { Routes, Route, Navigate } from "react-router-dom";
import AuthSystem from "./components/authentication/auth";
import Dashboard from "./components/dashboard/dasboard";
import FormComponent from "./components/forms/form";
function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<AuthSystem />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/form" element={<FormComponent />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
