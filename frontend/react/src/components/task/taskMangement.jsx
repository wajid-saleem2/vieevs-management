import { useState } from 'react';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';
import { useNavigate } from 'react-router-dom';

export default function TaskMangement() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();

  const [employees] = useState([
    { id: 1, name: 'Hassan Khalid' },
    { id: 2, name: 'Waqas Ahmad' },
    { id: 3, name: 'Babar 2' },
  ]);

  const [form, setForm] = useState({
    employeeId: '',
    title: '',
    description: '',
    dueDate: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setError('');
    setSuccess('');
  };

  const validate = () => {
    if (!form.employeeId) return 'Please select an employee';
    if (!form.title) return 'Task title is required';
    if (!form.dueDate) return 'Please select a due date';
    return null;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const err = validate();
    if (err) return setError(err);
    setSuccess('Task assigned successfully');
    setTimeout(() => {
      navigate('/dashboard');
    }, 1000);
  };

  return (
    <div className="min-h-screen flex bg-gray-100">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <main className="flex-1 flex flex-col">
        <NavBar onMenuToggle={() => setCollapsed((v) => !v)} collapsed={collapsed} />
        <div className="p-8">
          <h1 className="font-bold px-4 text-2xl">Task Management</h1>
          <div className="max-w-3xl mx-auto mt-6 bg-white p-6 rounded-lg shadow">
            {error && (
              <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 rounded-r text-sm text-red-800">{error}</div>
            )}
            {success && (
              <div className="mb-4 p-3 bg-green-50 border-l-4 border-green-500 rounded-r text-sm text-green-800">{success}</div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Select Employee</label>
                <select
                  name="employeeId"
                  value={form.employeeId}
                  onChange={handleChange}
                  className="w-full rounded-md border border-gray-300 bg-gray-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">-- Select --</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Task Title</label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  type="text"
                  placeholder="Enter task title"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 bg-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Enter task details"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 h-28 resize-y focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-200"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                  <input
                    name="dueDate"
                    value={form.dueDate}
                    onChange={handleChange}
                    type="date"
                    className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-200"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 bg-gradient-to-br from-blue-300 to-purple-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md text-white bg-gradient-to-br from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
                >
                  Assign Task
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
