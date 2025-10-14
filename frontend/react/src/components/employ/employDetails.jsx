 import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';
import API from '../../api.config';

export default function EmployDetails() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const userData = API.getCurrentUser();
    setUser(userData);
  }, []);

  const handleLogout = async () => {
    try {
      await API.logout();
      navigate('/');
    } catch (error) {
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
          <h1 className="text-3xl font-bold text-gray-800">Employ Details</h1>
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
      </main>
    </div>
  );
}
