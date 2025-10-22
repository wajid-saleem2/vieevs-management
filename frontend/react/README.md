# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

---

# VeeIVS Management System — Frontend Documentation

This document describes the React frontend of the VeeIVS Management System. It covers setup, architecture, routing, authentication, API layer, and key workflows implemented across modules: Employees, Teams, Projects/Tasks, Attendance, and Finance/Salary.

## Tech Stack

- React 19 (Vite)
- React Router DOM 7
- Tailwind CSS 4
- lucide-react (icons)
- SweetAlert2 (alerts)
- React Toastify (toasts)

See `frontend/react/package.json` for exact versions and scripts.

## Getting Started

1. Install Node.js (LTS) and npm.
2. Install dependencies:
   - `npm install`
3. Run the app:
   - `npm run dev` (Vite dev server)
4. Optional:
   - `npm run build`
   - `npm run preview`

Backend API is expected at `http://localhost:8000`. Base paths are hardcoded in `src/api.config.js`:

- Auth/User/Employee: `http://localhost:8000/api/auth`
- Project/Team/Task: `http://localhost:8000/api/project`
- Attendance: `http://localhost:8000/api/attendance`
- Finance/Salary: `http://localhost:8000/api/finance`

If your backend runs elsewhere, update the URLs in `src/api.config.js`.

## Project Structure

- `src/App.jsx` — Route definitions
- `src/main.jsx` — App entry, `BrowserRouter`
- `src/api.config.js` — Centralized API client and endpoints
- `src/components/` — Feature modules
  - `authentication/` — `Login.jsx`, `ProtectedRoute.jsx`
  - `navbar/` — `navBar.jsx`
  - `sideBar/` — `sideBar.jsx`
  - `employ/` — list, edit, create employee
  - `project/` — projects and project details
  - `task/` — task list (`todoList.jsx`), legacy `taskMangement.jsx`
  - `attendance/` — attendance grid and working hours templates
  - `salary/` — salary management, payments, history
  - `setting/` — app settings UI
- `src/pages/employProfile.jsx` — employee profile page

## Routing

Defined in `src/App.jsx`.

- Public:
  - `/` → `Login`
- Authenticated (profile completion may be required):
  - `/complete-profile` → `FormComponent` (auth required, profile completion not enforced)
  - `/dashboard` → `Dashboard`
  - `/form` → `FormComponent`
  - `/employDetails` → `EmployDetails`
  - `/employee/:id` → `ViewProfile`
  - `/employee/edit/:id` → `EditEmployee`
  - `/my-profile` → `ViewProfile`
  - `/teams` → `TeamManagement`
  - `/projects` → `ProjectManagement`
  - `/project/:id` → `ProjectDetails`
  - `/tasks` → `TodoList`
  - `/attendance/manage` → `AttendanceManagement`
  - `/attendance/working-hours` → `WorkingHoursManagement`
  - `/salary` → `SalaryManagement`
  - `/payment-history` → `PaymentHistory`

Note: Sidebar includes a link to `/settings` (`components/sideBar/sideBar.jsx`), but the route is not defined in `App.jsx` yet.

## Authentication and Authorization

- `src/components/authentication/Login.jsx` handles login and sets tokens/user in `localStorage` via `API.login()`.
- `src/components/authentication/ProtectedRoute.jsx` guards routes:
  - Checks `API.isAuthenticated()`.
  - Optionally enforces employee profile completion for non-admin roles.
- Tokens and user info are stored in `localStorage` (`access_token`, `refresh_token`, `user`).
- `API.refreshAccessToken()` handles 401 by refreshing tokens; on failure, tokens are cleared and redirected to `/`.

Roles used for UI gating: `HR`, `ADMIN`, `PM`, `EMPLOYEE`, `SUPERUSER` (checked in components like `sideBar.jsx`).

## API Layer (`src/api.config.js`)

- Central `API` class wraps `fetch` with:
  - Auth headers and token refresh retry.
  - JSON/text response parsing with validation error formatting.
  - Helpers for `FormData` uploads (files, salary receipts, attendance CSV).

High-level endpoints:

- Auth/User/Employee (base: `/api/auth`)
  - `login`, `logout`, `getUsers`, `getEmployee`, `updateEmployee`, `completeProfile`, `uploadFile`, etc.
- Project/Team/Task (base: `/api/project`)
  - `getTeams`, `createTeam`, `getProjects`, `createProject`, `getTasks`, `updateTask`, etc.
- Attendance (base: `/api/attendance`)
  - Records CRUD, `uploadAttendanceCSV`, `downloadSampleCSV`, `getAttendanceSummary`, working-hours templates (assign/remove employees).
- Finance/Salary (base: `/api/finance`)
  - Salary calculations (`calculateAllSalaries`, `recalculateSalary`, `getSalaryBreakdown`), payments (`createSalaryPayment` supports `FormData`).

## Key Modules and Workflows

- Employees
  - List, search, filter: `components/employ/employDetails.jsx`
  - Edit profile with documents: `components/employ/editEmployee.jsx`
  - Profile view: `pages/employProfile.jsx`
- Projects/Tasks
  - Manage projects/teams: `components/project/ProjectManagement.jsx`
  - Project details with tasks: `components/project/ProjectDetails.jsx`
  - Personal tasks board: `components/task/todoList.jsx`
- Attendance
  - Manage records, import CSV: `components/attendance/AttendanceManagement.jsx`
  - Working hours templates: `components/attendance/WorkingHoursManagement.jsx`
- Finance/Salary
  - Calculate/recalculate salaries: `components/salary/SalaryManagement.jsx`
  - Record payments with receipt upload: `components/salary/SalaryPaymentModal.jsx`
  - Payment history: `components/salary/PaymentHistory.jsx`
- Settings
  - UI preferences stored in `localStorage` (`app_settings`): `components/setting/Settings.jsx` (route not yet wired).

## UI/UX

- Tailwind CSS utility classes for styling.
- lucide-react icons.
- SweetAlert2 dialogs and React Toastify notifications.

## Known Issues / TODO

- Add `/settings` route in `src/App.jsx` or remove the sidebar link.
- Logout UX:
  - `navBar.jsx` has no active logout button though pages pass `onLogout`.
  - `sideBar.jsx` logout only navigates; should call `API.logout()` or `API.clearTokens()` before redirect.
- Attendance sample CSV download:
  - `API.downloadSampleCSV()` already performs the download.
  - Ensure `AttendanceManagement.handleDownloadSample()` does not attempt to re-download the response.
- Legacy task component `components/task/taskMangement.jsx` and route `/taskMangement` appear obsolete; prefer `/tasks` with `todoList.jsx`.
- Minor typos in forms (e.g., `rows={2}d`, email placeholders) to be cleaned.
- Remove or implement empty placeholders: `components/forms/form.api.js`, `components/dashboard/attendance.jsx`.

## Build and Deploy

- Build: `npm run build` (Vite outputs to `dist/`).
- Preview: `npm run preview`.
- Serve `dist/` with a static server or via your hosting of choice. Ensure backend API URLs are reachable from the deployed origin (CORS).

## Conventions

- Keep imports at top of files, prefer functional components and hooks.
- Centralize all HTTP calls in `src/api.config.js`.
- Use `ProtectedRoute` for route protection and role/profile gating.
