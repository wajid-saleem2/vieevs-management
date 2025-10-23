import { NavLink } from 'react-router-dom';
import API from '../../api.config';
import { useEffect, useState } from 'react';
import { ArrowRight, SearchIcon, TextWrap, LogOut, User } from 'lucide-react'
import { ArrowLeft } from 'lucide-react'
import { Bell } from 'lucide-react'
import { Text } from 'lucide-react'

export default function NavBar({ onMenuToggle = null, collapsed = false, user = null, onLogout = null }) {
  const [displayName, setDisplayName] = useState('User');
  const [roleLabel, setRoleLabel] = useState('');

  useEffect(() => {
    const cu = user || (API && API.getCurrentUser ? API.getCurrentUser() : null) || {};
    setRoleLabel(cu?.role_display || cu?.role || '');
    // Try to get exact name from employee details
    const load = async () => {
      try {
        if (API?.getEmployees && cu?.id) {
          const emps = await API.getEmployees();
          const me = emps?.find((e) => e.user === cu.id);
          const exact = me?.full_name || me?.name;
          if (exact) {
            setDisplayName(exact);
            return;
          }
        }
        const fallback = (cu.first_name || cu.name || cu.full_name || cu.username || cu.email || 'User').toString().replace(/@.*/, '');
        setDisplayName(fallback);
      } catch {
        const fallback = (cu.first_name || cu.name || cu.full_name || cu.username || cu.email || 'User').toString().replace(/@.*/, '');
        setDisplayName(fallback);
      }
    };
    load();
  }, [user]);
  return (
    <header className="w-full bg-white shadow sticky top-0 z-40">
      <div className="mx-auto px-3 py-5 flex items-center gap-3 relative">
        {onMenuToggle && (
          <button
            onClick={onMenuToggle}
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#FFB502] text-white shadow z-50"
            style={{ left: collapsed ? '1px' : '1px' }}
            aria-label="Toggle sidebar"
            title="Toggle sidebar"
          >
            {collapsed ? (
              <span className="flex justify-center">
                <ArrowRight alt="Home" className="w-3 h-3 " />
              </span>
            ) : (
              <span className="flex justify-center">
                <ArrowLeft alt="Home" className="w-3 h-3 " />
              </span>
            )}
          </button>
        )}
        {/* spacer so content doesn't shift left due to absolute button */}
        <div className="w-10" />

        {/* Greeting */}
        <div className="hidden md:flex flex-col leading-tight">
          <span className="text-lg md:text-2xl font-extrabold text-[#0077FF]">Hello, {displayName}</span>
          {roleLabel ? <span className="text-sm text-gray-500">{roleLabel}</span> : null}
        </div>

        <div className="flex-1" />

        <div className="relative w-full max-w-md bg-white rounded-lg border">
          <input
            type="text"
            placeholder="Search..."
            className="w-full rounded-lg border-0 pl-10 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-600 ">
            <span className="flex justify-center ">
              <SearchIcon alt="Home" className="w-5 h-5 0" />
            </span>
          </span>
        </div>

        <div className="flex-1" />

        <div className="flex items-center gap-2">
          <button className="relative inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#0077FF] text-white">
            <span className="flex justify-center">
              <Bell alt="Home" className="w-5 h-5 " />
            </span>
          </button>
          <button className="relative inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#0077FF] text-white">
            <span className="flex justify-center">
              <Text alt="Home" className="w-5 h-5 " />
            </span>
          </button>

          {/* User Info */}
          {/* {user && (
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
          )} */}

          {/* Logout Button */}
          {/* {onLogout && (
            <button
              onClick={onLogout}
              className="ml-2 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white font-medium transition-colors"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden md:inline">Logout</span>
            </button>
          )} */}
        </div>
      </div>
    </header>
  );
}

