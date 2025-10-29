 import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import logo from '../../assets/logo.svg';

import {
  Clock,
   ClipboardCheck,
    Home,
    User2Icon,
    ListTodoIcon,
    Settings ,
    LogOut,
    Users,
    UserCircle,
    FolderKanban,
    UsersRound,
    Calendar,
    Banknote,
    Receipt,
    Package
    } from "lucide-react";
import API from '../../api.config';

export default function Sidebar({ collapsed = false, onToggle = () => {} }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const location = useLocation();

  useEffect(() => {
    const currentUser = API.getCurrentUser();
    setUser(currentUser);
  }, []);

  const sidetab =
    "flex items-center gap-3 px-4 py-3 transition-all duration-200 border-l-4 border-transparent";
  const active = " bg-[#316fba] text-[#FFB800] border-l-[#FFB800] rounded-r-lg";

  // Check if user is HR or Admin
  const isHROrAdmin = user?.role === 'HR' || user?.role_display === 'Administrator'
  const isHRAdminOrPM = user?.role === 'HR' || user?.role_display === 'Administrator' || user?.role === 'PM' || user?.is_superuser;

  return (
    <>
      <style>{`
        .nav-scrollable::-webkit-scrollbar {
          display: none;
        }
        .nav-scrollable {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
      <div
        className={`${
          collapsed ? "w-20" : "w-[300px]"
        } min-h-screen sticky top-0 bg-gradient-to-br from-[#0077FF] to-[#100c7A] text-white flex flex-col justify-between rounded-tl-[2px] rounded-bl-[2px] gap-[29px] fixed z-30 overflow-visible`}
      >
      <div className="p-2">
        <div
      className={`font-bold mb-6 fill-white pt-4 pb-6 border-b border-white/20 ${
        collapsed ? " text-center text-lg fill-white" : " text-xl"
      }`}
    >
      {collapsed ? (
        <div className="py-6">
          <span className="block text-center">V</span>
        </div>
      ) : (
        <img
          src={logo}
          alt="VEEIVS Logo"
          className="mx-auto transition-all duration-300 h-[36px] w-[278px] mt-[33px] mr-[11px] ml-[11px] mb-4 invert brightness-0"
          style={{ filter: 'brightness(0) invert(1)' }}
        />

      )}
    </div>
        {/* <div
          className={`font-bold mb-6 ${
            collapsed ? "text-center text-lg" : "text-xl"
          }`}
        >
          {collapsed ? "V" : "VEEIVS"}
        </div> */}
        <div className="flex-1 overflow-y-auto nav-scrollable" style={{ maxHeight: 'calc(100vh - 250px)' }}>
          <nav className="space-y-2">
          {/* Dashboard - Available for all users */}
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `${sidetab} ${isActive ? active : "hover:bg-white/10"} ${
                collapsed ? "justify-center" : ""
              }`
            }
          >
            <span className="inline-flex w-5 h-5 items-center justify-center">
              <Home alt="Home" className="w-5 h-5 " />
            </span>
            {!collapsed && <span>Home</span>}
          </NavLink>

          {/* Conditional rendering based on user role */}
          {isHROrAdmin ? (
            // HR/Admin sees Employee Details
            <NavLink
              to="/employDetails"
              className={({ isActive }) =>
                `${sidetab} ${isActive ? active : "hover:bg-white/10"} ${
                  collapsed ? "justify-center" : ""
                }`
              }
            >
              <span className="inline-flex w-5 h-5 items-center justify-center ">
                <Users alt="employees" className="w-5 h-5 " />
              </span>
              {!collapsed && <span>Employees</span>}
            </NavLink>
          ) : (
            // Regular employees see My Profile
            <NavLink
              to="/my-profile"
              className={({ isActive }) =>
                `${sidetab} ${isActive ? active : "hover:bg-white/10"} ${
                  collapsed ? "justify-center" : ""
                }`
              }
            >
              <span className="inline-flex w-5 h-5 items-center justify-center ">
                <UserCircle alt="profile" className="w-5 h-5 " />
              </span>
              {!collapsed && <span>My Profile</span>}
            </NavLink>
          )}

          {/* Teams - Only for HR/Admin/PM */}
          {isHRAdminOrPM && (
            <NavLink
              to="/teams"
              className={({ isActive }) =>
                `${sidetab} ${isActive ? active : "hover:bg-white/10"} ${
                  collapsed ? "justify-center" : ""
                }`
              }
            >
              <span className="inline-flex w-5 h-5 items-center justify-center ">
                <UsersRound alt="teams" className="w-5 h-5 " />
              </span>
              {!collapsed && <span>Teams</span>}
            </NavLink>
          )}

          {/* Projects - Only for HR/Admin/PM */}
          {isHRAdminOrPM && (
            <NavLink
              to="/projects"
              className={({ isActive }) =>
                `${sidetab} ${isActive ? active : "hover:bg-white/10"} ${
                  collapsed ? "justify-center" : ""
                }`
              }
            >
              <span className="inline-flex w-5 h-5 items-center justify-center ">
                <FolderKanban alt="projects" className="w-5 h-5 " />
              </span>
              {!collapsed && <span>Projects</span>}
            </NavLink>
          )}

          {/* Tasks - Only for regular employees (not HR/Admin/PM) */}
          {!isHRAdminOrPM && (
            <NavLink
              to="/tasks"
              className={({ isActive }) =>
                `${sidetab} ${isActive ? active : "hover:bg-white/10"} ${
                  collapsed ? "justify-center" : ""
                }`
              }
            >
              <span className="inline-flex w-5 h-5 items-center justify-center ">
                <ListTodoIcon alt="tasks" className="w-5 h-5 " />
              </span>
              {!collapsed && <span>My Tasks</span>}
            </NavLink>
          )}

        {/* Attendance - Available for all users */}
          <NavLink
            to="/attendance/manage"
            className={({ isActive }) =>
              `${sidetab} ${isActive ? active : "hover:bg-white/10"} ${
                collapsed ? "justify-center" : ""
              }`
            }
          >
            <span className="inline-flex w-5 h-5 items-center justify-center ">
              <Calendar alt="attendance" className="w-5 h-5 " />
            </span>
            {!collapsed && <span>Attendance</span>}
          </NavLink>
          {/* {isHROrAdmin && (
            <NavLink
              to="/settings/working-hours"
              className={({ isActive }) =>
                `${sidetab} ${isActive ? active : "hover:bg-white/10"} ${
                  collapsed ? "justify-center" : ""
                }`
              }
            >
              <span className="inline-flex w-5 h-5 items-center justify-center ">
                <Clock alt="working-hours" className="w-5 h-5 " />
              </span>
              {!collapsed && <span>Working Hours</span>}
            </NavLink>
          )} */}

  <NavLink
            to="/salary"
            className={({ isActive }) =>
              `${sidetab} ${isActive ? active : "hover:bg-white/10"} ${
                collapsed ? "justify-center" : ""
              }`
            }
          >
            <span className="inline-flex w-5 h-5 items-center justify-center ">
              <Banknote alt="salary" className="w-5 h-5 " />
            </span>
            {!collapsed && <span>Salary</span>}
          </NavLink>

          {isHROrAdmin && (
            <NavLink
              to="/inventory"
              end
              className={({ isActive }) =>
                `${sidetab} ${isActive ? active : "hover:bg-white/10"} ${
                  collapsed ? "justify-center" : ""
                }`
              }
            >
              <span className="inline-flex w-5 h-5 items-center justify-center ">
                <Package alt="inventory" className="w-5 h-5 " />
              </span>
              {!collapsed && <span>Inventory</span>}
            </NavLink>
          )}
          {isHROrAdmin && (
            <NavLink
              to="/inventory/allocations"
              className={({ isActive }) =>
                `${sidetab} ${isActive ? active : "hover:bg-white/10"} ${
                  collapsed ? "justify-center" : ""
                }`
              }
            >
              <span className="inline-flex w-5 h-5 items-center justify-center ">
                <Package alt="inventory" className="w-5 h-5 " />
              </span>
              {!collapsed && <span>Allocation</span>}
            </NavLink>
          )}

          {/* {(user?.role === 'HR' || user?.role === 'ADMIN' || user?.is_superuser) && (
            <NavLink
              to="/payment-history"
              className={({ isActive }) =>
                `${sidetab} ${isActive ? active : "hover:bg-white/10"} ${
                  collapsed ? "justify-center" : ""
                }`
              }
            >
              <span className="inline-flex w-5 h-5 items-center justify-center ">
                <Receipt alt="payment-history" className="w-5 h-5 " />
              </span>
              {!collapsed && <span>Payment History</span>}
            </NavLink>
          )} */}

          {/* <NavLink
            to="/settings"
            className={() =>
              `${sidetab} ${location.pathname.startsWith('/settings') ? active : "hover:bg-white/10"} ${
                collapsed ? "justify-center" : ""
              }`
            }
          >
            <span className="inline-flex w-5 h-5 items-center justify-center ">
              <Settings alt="settings" className="w-5 h-5 " />
            </span>
            {!collapsed && <span>Settings</span>}
          </NavLink> */}

          {/* <NavLink
            to="/taskMangement"
            className={({ isActive }) =>
              `${sidetab} ${isActive ? active : "hover:bg-white/10"} ${
                collapsed ? "justify-center" : ""
              }`
            }
          >
            <span className="inline-flex w-5 h-5 items-center justify-center ">
              <ListTodoIcon alt="dashboard" className="w-5 h-5 " />
            </span>
            {!collapsed && <span>Task Management</span>}
          </NavLink> */}

          {/* <NavLink
            to="/leftEmploys"
            className={({ isActive }) =>
              `${sidetab} ${isActive ? active : "hover:bg-white/10"} ${
                collapsed ? "justify-center" : ""
              }`
            }
          >
            <span className="inline-flex w-5 h-5 items-center justify-center ">
              <img src={"remove-user.png"} alt="user" className="w-12 h-8  brightness-0 invert" />
            </span>
            {!collapsed && <span>Left Employs</span>}
          </NavLink> */}

          {/* <NavLink
            to="/attendance"
            className={({ isActive }) =>
              `${sidetab} ${isActive ? active : "hover:bg-white/10"} ${
                collapsed ? "justify-center" : ""
              }`
            }
          >
            <span className="inline-flex w-5 h-5 items-center justify-center">
              <ClipboardCheck alt="attendance" className="w-5 h-5" />
            </span>
            {!collapsed && <span>Attendance</span>}
          </NavLink> */}
            {/* <NavLink
            to="/Projects"
            className={({ isActive }) =>
              `${sidetab} ${isActive ? active : "hover:bg-white/10"} ${
                collapsed ? "justify-center" : ""
              }`
            }
          >
            <span className="inline-flex w-5 h-5 items-center justify-center">
              <Users alt="Home" className="w-5 h-5" />
            </span>
            {!collapsed && <span>Projects</span>}
          </NavLink> */}
          {/* <NavLink
            to="/setting"
            className={({ isActive }) =>
              `${sidetab} ${isActive ? active : "hover:bg-white/10"} ${
                collapsed ? "justify-center" : ""
              }`
            }
          >
            <span className="inline-flex w-5 h-5 items-center justify-center">
              <Settings alt="Home" className="w-5 h-5" />
            </span>
            {!collapsed && <span>Settings</span>}
          </NavLink> */}
          </nav>
        </div>
      </div>

      <div className="p-4 border-t border-white/20 text-center align-center justify-center">
        <button
          onClick={async () => {
            try {
              await API.logout();
            } catch (error) {
              console.error('Logout error:', error);
            } finally {
              navigate("/");
            }
          }}
          className={`w-full ${collapsed ? "px-1 " : "px-4 "} py-2 hover:bg-white/10 transition-colors   `}
        >
          {collapsed ? (
            <span className="flex justify-center p-3 ">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-md border bg-[#FFB502]">
                <LogOut alt="logout" className="w-5 h-5 text-white" />
              </span>
            </span>
          ) : (
              <span className="flex items-center justify-between text-white w-full">
                <span className="flex items-center gap-3">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-md border bg-[#FFB502]">
                    <LogOut alt="logout" className="w-5 h-5 text-white" />
                  </span>
                  <span className="font-bold text-[12px] leading-5 tracking-normal">Logout</span>
                </span>
                <span className="text-white text-lg leading-none">&#8250;</span>
              </span>
          )}
        </button>
      </div>
    </div>
    </>
  );
}

