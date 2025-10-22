import "./App.css";
import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./components/authentication/Login";
import ProtectedRoute from "./components/authentication/ProtectedRoute";
import Dashboard from "./components/dashboard/dasboard";
import FormComponent from "./components/forms/form";
import EmployDetails from "./components/employ/employDetails";
import EditEmployee from "./components/employ/editEmployee";
import ViewProfile from "./pages/employProfile";
import TaskMangement from "./components/task/taskMangement";
import TodoList from "./components/task/TodoList";
import TeamManagement from "./components/team/TeamManagement";
import ProjectManagement from "./components/project/ProjectManagement";
import ProjectDetails from "./components/project/ProjectDetails";
import AttendanceManagement from "./components/attendance/AttendanceManagement";
import AttendanceSheet from "./components/attendance/AttendanceSheet";
import WorkingHoursManagement from "./components/attendance/WorkingHoursManagement";
import SalaryManagement from "./components/salary/SalaryManagement";
import PaymentHistory from "./components/salary/PaymentHistory";
import Layout from "./components/layout/Layout";
function App() {
  return (
    <>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Login />} />
        
        {/* Complete Profile Route (requires authentication but not profile completion) */}
        <Route 
          path="/complete-profile" 
          element={
            <ProtectedRoute requireProfileCompletion={false}>
              <FormComponent />
            </ProtectedRoute>
          } 
        />
        
        {/* Protected Routes (require authentication AND profile completion) */}
        <Route
          element={
            <ProtectedRoute requireProfileCompletion={true}>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/form" element={<FormComponent />} />
          <Route path="/employDetails" element={<EmployDetails />} />
          <Route path="/taskMangement" element={<TaskMangement />} />
          <Route path="/employee/:id" element={<ViewProfile />} />
          <Route path="/employee/edit/:id" element={<EditEmployee />} />
          <Route path="/my-profile" element={<ViewProfile />} />
          <Route path="/teams" element={<TeamManagement />} />
          <Route path="/projects" element={<ProjectManagement />} />
          <Route path="/project/:id" element={<ProjectDetails />} />
          <Route path="/tasks" element={<TodoList />} />
          {/* <Route path="/attendance" element={<AttendanceSheet />} /> */}
          <Route path="/attendance/manage" element={<AttendanceManagement />} />
          <Route path="/attendance/sheet" element={<AttendanceSheet />} />
          <Route path="/attendance/working-hours" element={<WorkingHoursManagement />} />
          <Route path="/salary" element={<SalaryManagement />} />
          <Route path="/payment-history" element={<PaymentHistory />} />
        </Route>
        {/* Catch all - redirect to login */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
