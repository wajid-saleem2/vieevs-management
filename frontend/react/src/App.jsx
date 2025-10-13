import "./App.css";
import { Routes, Route, Navigate } from "react-router-dom";
import AuthSystem from "./components/authentication/auth";
import Dashboard from "./components/dashboard/dasboard";
import FormComponent from "./components/forms/form";
import AddEmployee from "./components/employ/addEmployee";
// import LeftEmploys from "./components/employ/leftEmploys";
import TaskMangement from "./components/task/taskMangement";
import Attendance from "./components/attendance/attendance";
function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<AuthSystem />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/taskMangement" element={<TaskMangement />} />
        <Route path="/addEmployee" element={<AddEmployee />} />
        <Route path="/leftEmploys" element={<AddEmployee />} />
        <Route path="/attendance" element={<Attendance />} />
        <Route path="/form" element={<FormComponent />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
