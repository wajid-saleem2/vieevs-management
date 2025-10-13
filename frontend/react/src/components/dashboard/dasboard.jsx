 import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';

export default function Dashboard() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-screen flex bg-gray-100">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <main className="flex-1 flex flex-col">
        <NavBar onMenuToggle={() => setCollapsed((v) => !v)} collapsed={collapsed} />
        <div className="p-8">
          <h1 className="font-bold px-4">Dashboard</h1>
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
