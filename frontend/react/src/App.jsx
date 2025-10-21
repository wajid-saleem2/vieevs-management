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
import WorkingHoursSettings from "./components/settings/WorkingHoursSettings";
import SalaryManagement from "./components/salary/SalaryManagement";
import PaymentHistory from "./components/salary/PaymentHistory";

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
          path="/dashboard" 
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/form" 
          element={
            <ProtectedRoute>
              <FormComponent />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/employDetails" 
          element={
            <ProtectedRoute requireProfileCompletion={true}>
              <EmployDetails />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/taskMangement" 
          element={
            <ProtectedRoute requireProfileCompletion={true}>
              <TaskMangement />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/employee/:id" 
          element={
            <ProtectedRoute requireProfileCompletion={true}>
              <ViewProfile />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/employee/edit/:id" 
          element={
            <ProtectedRoute requireProfileCompletion={true}>
              <EditEmployee />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/my-profile" 
          element={
            <ProtectedRoute requireProfileCompletion={true}>
              <ViewProfile />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/teams" 
          element={
            <ProtectedRoute requireProfileCompletion={true}>
              <TeamManagement />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/projects" 
          element={
            <ProtectedRoute requireProfileCompletion={true}>
              <ProjectManagement />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/project/:id" 
          element={
            <ProtectedRoute requireProfileCompletion={true}>
              <ProjectDetails />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/tasks" 
          element={
            <ProtectedRoute requireProfileCompletion={true}>
              <TodoList />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/attendance" 
          element={
            <ProtectedRoute requireProfileCompletion={true}>
              <AttendanceSheet />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/attendance/manage" 
          element={
            <ProtectedRoute requireProfileCompletion={true}>
              <AttendanceManagement />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/attendance/sheet" 
          element={
            <ProtectedRoute requireProfileCompletion={true}>
              <AttendanceSheet />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/attendance/working-hours" 
          element={
            <ProtectedRoute requireProfileCompletion={true}>
              <WorkingHoursManagement />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/settings/working-hours" 
          element={
            <ProtectedRoute requireProfileCompletion={true}>
              <WorkingHoursSettings />
            </ProtectedRoute>
          }
        />
           <Route 
          path="/salary" 
          element={
            <ProtectedRoute requireProfileCompletion={true}>
              <SalaryManagement />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/payment-history" 
          element={
            <ProtectedRoute requireProfileCompletion={true}>
              <PaymentHistory />
            </ProtectedRoute>
          } 
        />
        {/* Catch all - redirect to login */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
