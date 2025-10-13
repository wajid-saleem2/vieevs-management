 import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';

export default function Dashboard() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const [employees] = useState([
    { id: 1, name: 'Hassan Khalid', designation: 'Frontend-Developer', email: 'hassankhalid@veeivs.com', number: '+923180123456' },
        { id: 2, name: 'Waqas Ahamd', designation: 'Full Stack Developer', email: 'waqasahamd@veeivs.com', number: '+923180123456' },
        { id: 3, name: 'Babar 2', designation: 'Full Stack Developer', email: 'babar2@veeivs.com', number: '+923180123456' },

   
  ]);
  const totalPages = Math.ceil(employees.length / pageSize);
  const start = (currentPage - 1) * pageSize;
  const currentRows = employees.slice(start, start + pageSize);

  return (
    <div className="min-h-screen flex bg-gray-100">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <main className="flex-1 flex flex-col">
        <NavBar onMenuToggle={() => setCollapsed((V) => !V)} collapsed={collapsed} />
        <div className="p-8">
          <h1 className="font-bold px-4 text-2xl">Dashboard</h1>
          <div className="max-w-6xl mx-auto">
            <div className="flex justify-end">
              <button
                onClick={() => navigate('/form')}
                className="inline-flex bg-gradient-to-br from-blue-500 to-purple-600 hover:from-purple-500 hover:to-blue-600 text-white py-3 px-4 rounded-lg font-medium shadow transition-colors duration-200"
              >
                Add Employee Details
              </button>
            </div>
            <div className="mt-6 bg-white rounded-lg shadow border-b overflow-hidden">
              <table className="min-w-full ">
                <thead className="bg-gradient-to-br from-blue-100 to-purple-100">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-black uppercase tracking-wider">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-black uppercase tracking-wider">Designation</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-black uppercase tracking-wider">Email</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-black uppercase tracking-wider">Number</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-black uppercase tracking-widern pr-20">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-gradient-to-br from-blue-50 to-purple-50">
                  {currentRows.map((emp) => (
                    <tr key={emp.id} className="hover:bg-gray-50">
                      <td className="px-6 py-3 text-sm text-black">{emp.name}</td>
                      <td className="px-6 py-3 text-sm text-black">{emp.designation}</td>
                      <td className="px-6 py-3 text-sm text-black">{emp.email}</td>
                      <td className="px-6 py-3 text-sm text-black">{emp.number}</td>
                      <td className="px-6 py-3 text-sm text-gray-700">
                        <div className="flex justify-end gap-2">
                          <button className="px-3 py-1 rounded-md bg-blue-600 text-white">Edit</button>
                          <button className="px-3 py-1 rounded-md bg-purple-600 text-white">Details</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className='flex justify-between mt-4'>
              <div></div>
              <div className="flex items-center gap-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className={`px-3 py-1 rounded-md border ${currentPage === 1 ? 'text-gray-400 border-gray-200' : 'text-gray-700 border-gray-300 hover:bg-gray-50'}`}
                >
                  Previous
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    onClick={() => setCurrentPage(n)}
                    className={`w-9 h-9 rounded-md border text-sm ${n === currentPage ? 'bg-gradient-to-br from-blue-500 to-purple-600 text-white border-transparent' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                  >
                    {n}
                  </button>
                ))}
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className={`px-3 py-1 rounded-md border ${currentPage === totalPages ? 'text-gray-400 border-gray-200' : 'text-gray-700 border-gray-300 hover:bg-gray-50'}`}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
