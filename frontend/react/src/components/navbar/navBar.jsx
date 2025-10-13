import { NavLink } from 'react-router-dom';
import { ArrowRight, SearchIcon, TextWrap, LogOut, User } from 'lucide-react'
import { ArrowLeft } from 'lucide-react'
import { Bell } from 'lucide-react'
import { Text } from 'lucide-react'

export default function NavBar({ onMenuToggle = null, collapsed = false, user = null, onLogout = null }) {
  return (
    <header className="w-full bg-white shadow sticky top-0 z-40">
      <div className="mx-auto px-4 py-3 flex items-center gap-3">
        {onMenuToggle && (
          <button
            onClick={onMenuToggle}
            className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-gradient-to-br from-blue-500 to-purple-600 text-white"
            aria-label="Toggle sidebar"
          >
            {collapsed ? (
              <span className="flex justify-center">
                <ArrowRight alt="Home" className="w-5 h-5 " />
              </span>
            ) : (
              <span className="flex justify-center">
                <ArrowLeft alt="Home" className="w-5 h-5 " />
              </span>
            )}
          </button>
        )}

        <nav className="flex items-center gap-4">
          <NavLink to="/dashboard" className="text-gray-700 hover:text-blue-600 font-medium">Home</NavLink>
          <NavLink to="#contact" className="text-gray-700 hover:text-blue-600 font-medium">Contact</NavLink>
        </nav>

        <div className="flex-1" />

        <div className="relative w-full max-w-md bg-gray-200 rounded-lg">
          <input
            type="text"
            placeholder="Search..."
            className="w-full rounded-lg border border-gray-300 pl-10 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 ">
            <span className="flex justify-center ">
              <SearchIcon alt="Home" className="w-5 h-5 0" />
            </span>
          </span>
        </div>

        <div className="flex-1" />

        <div className="flex items-center gap-2">
          <button className="relative inline-flex items-center justify-center w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white">
            <span className="flex justify-center">
              <Bell alt="Home" className="w-5 h-5 " />
            </span>
          </button>
          <button className="relative inline-flex items-center justify-center w-9 h-9 rounded-full bg-gradient-to-br from-purple-600 to-blue-500 text-white">
            <span className="flex justify-center">
              <Text alt="Home" className="w-5 h-5 " />
            </span>
          </button>

          {/* User Info */}
          {user && (
            <div className="flex items-center gap-2 ml-4 pl-4 border-l border-gray-300">
              <div className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-gray-300 text-gray-700">
                <User className="w-5 h-5" />
              </div>
              <div className="hidden md:block">
                <p className="text-sm font-medium text-gray-700">{user.email}</p>
                {user.role_display && (
                  <p className="text-xs text-gray-500">{user.role_display}</p>
                )}
              </div>
            </div>
          )}

          {/* Logout Button */}
          {onLogout && (
            <button
              onClick={onLogout}
              className="ml-2 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white font-medium transition-colors"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden md:inline">Logout</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

