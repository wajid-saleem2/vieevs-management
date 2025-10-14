 import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';
import API from '../../api.config';

export default function Dashboard() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Get user data from localStorage
    const userData = API.getCurrentUser();
    setUser(userData);
  }, []);

  const handleLogout = async () => {
    try {
      await API.logout();
      navigate('/');
    } catch (error) {
      console.error('Logout error:', error);
      // Even if API call fails, clear local data and redirect
      API.clearTokens();
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen flex bg-gray-100">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <main className="flex-1 flex flex-col">
        <NavBar 
          onMenuToggle={() => setCollapsed((v) => !v)} 
          collapsed={collapsed}
          user={user}
          onLogout={handleLogout}
        />
        <div className="p-8">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
            {user && (
              <p className="text-gray-600 mt-2">
                Welcome back, {user.email} 
                {user.role_display && ` (${user.role_display})`}
              </p>
            )}
          </div>
          <div className="max-w-6xl mx-auto">
            <div className="flex justify-end">
              <button
                onClick={() => navigate('/form')}
                className="inline-flex bg-gradient-to-br from-blue-500 to-purple-600 hover:from-purple-500 hover:to-blue-600 text-white py-3 px-4 rounded-lg font-medium shadow transition-colors duration-200"
              >
                Add Employee Details
              </button>
            </div>
            <div className='flex justify-between mt-4'>
              <div className=' flex gap-24 border-1 border-gray-300 p-3 rounded-lg'>
                
              
              <h1 className='ml-10'>Name </h1>
             
              <h1>Designation</h1>
                           <h1>Email </h1>

              <h1> Number</h1>
              <h1>Edit </h1>
              <h1>Details</h1>  
              <div></div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
