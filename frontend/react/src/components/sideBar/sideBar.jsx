 import { NavLink, useNavigate } from 'react-router-dom';
import {Home} from 'lucide-react'
import {LayoutDashboardIcon} from 'lucide-react'
import {Settings} from 'lucide-react'
import {LogOut} from 'lucide-react'
export default function Sidebar({ collapsed = false, onToggle = () => {} }) {
  const navigate = useNavigate();

  const sidetab = 'flex items-center gap-3 px-3 py-2 rounded-lg transition-colors';
  const active = 'bg-white/20 text-white';

  return (
    <div className={`${collapsed ? 'w-20' : 'w-64'} h-screen bg-gradient-to-br from-blue-500 to-purple-600 text-white flex flex-col justify-between relative`}> 
      <div className="p-4">
        <div className={`font-bold mb-6 ${collapsed ? 'text-center text-lg' : 'text-xl'}`}>{collapsed ? 'V' : 'VEEIVS'}</div>
        <nav className="space-y-2">
          <NavLink
            to="/dashboard"
            className={({ isActive }) => `${sidetab} ${isActive ? active : 'hover:bg-white/10'} ${collapsed ? 'justify-center' : ''}`}
          >
            <span className="inline-flex w-5 h-5 items-center justify-center">
                                           <Home alt="Home" className="w-5 h-5 " />

            </span>
            {!collapsed && <span>Home</span>}
          </NavLink>
          <NavLink
            to="/dashboard"
            className={({ isActive }) => `${sidetab} ${isActive ? active : 'hover:bg-white/10'} ${collapsed ? 'justify-center' : ''}`}
          >
            <span className="inline-flex w-5 h-5 items-center justify-center ">
                             <LayoutDashboardIcon alt="dashboard" className="w-5 h-5 " />
             </span>
            {!collapsed && <span>Dashboard</span>}
          </NavLink>
          <NavLink
            to="/dashboard"
            className={({ isActive }) => `${sidetab} ${isActive ? active : 'hover:bg-white/10'} ${collapsed ? 'justify-center' : ''}`}
          >
            <span className="inline-flex w-5 h-5 items-center justify-center">
      <Settings alt="Home" className="w-5 h-5" />
            </span>
            {!collapsed && <span>Settings</span>}
          </NavLink>
        </nav>
      </div>

      <div className="p-4">
        <button
          onClick={() => navigate('/')}
          className={`w-full ${collapsed ? 'px-0' : 'px-4'} py-2 text-left rounded-lg bg-white/10 hover:bg-white/20`}
        >
          {collapsed ? (
            <span className="flex justify-center">
      <LogOut alt="Home" className="w-5 h-5 " />
            </span>
          ) : (

            'Logout'
          )}
        </button>
      </div>

    </div>
  );
}
