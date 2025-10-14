 import { useEffect, useState } from 'react';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';
import { useNavigate } from 'react-router-dom';
import API from '../../api.config';

export default function TaskMangement() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [tasks, setTasks] = useState([]);

  const [form, setForm] = useState({
    employeeId: '',
    title: '',
    description: '',
    dueDate: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isHROrAdmin = user?.role === 'HR' || user?.is_superuser;

  useEffect(() => {
    const init = async () => {
      const currentUser = API.getCurrentUser();
      setUser(currentUser);
      if (currentUser) {
        if (isHROrAdmin) {
          try {
            const emps = await API.getEmployees();
            setEmployees(emps.map(e => ({ id: e.id, name: e.full_name || e.personal_email || `Employee ${e.id}`, user: e.user })));
          } catch {}
        } else {
          try {
            const emps = await API.getEmployees();
            const me = emps.find(e => e.user === currentUser.id);
            if (me) {
              setForm(f => ({ ...f, employeeId: String(me.id) }));
            }
          } catch {}
        }

        try {
          if (isHROrAdmin) {
            const allTasks = await API.getTasks();
            setTasks(allTasks || []);
          } else {
            const myTasks = await API.getMyTasks();
            setTasks(myTasks || []);
          }
        } catch {}
      }
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHROrAdmin]);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    const err = validate();
    if (err) return setError(err);
    try {
      const payload = {
        title: form.title,
        description: form.description,
        due_date: form.dueDate,
        employee: Number(form.employeeId),
      };
      await API.createTask(payload);
      setSuccess('Task assigned successfully');
      setForm(f => ({ ...f, title: '', description: '', dueDate: '' }));
      if (isHROrAdmin) {
        const allTasks = await API.getTasks();
        setTasks(allTasks || []);
      } else {
        const myTasks = await API.getMyTasks();
        setTasks(myTasks || []);
      }
    } catch (e2) {
      setError(e2.message || 'Failed to create task');
    }
  };

  const updateTaskStatus = async (task, status) => {
    try {
      await API.patchTask(task.id, { status });
      if (isHROrAdmin) {
        const allTasks = await API.getTasks();
        setTasks(allTasks || []);
      } else {
        const myTasks = await API.getMyTasks();
        setTasks(myTasks || []);
      }
    } catch (e2) {
      setError(e2.message || 'Failed to update status');
    }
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
              {isHROrAdmin ? (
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
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Assign To</label>
                  <input
                    type="text"
                    value={employees.find(e => String(e.id) === String(form.employeeId))?.name || user?.email || 'Me'}
                    readOnly
                    className="w-full rounded-md border border-gray-300 px-3 py-2 bg-gray-100"
                  />
                </div>
              )}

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

          <div className="max-w-5xl mx-auto mt-8 bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">Tasks</h2>
            {tasks.length === 0 ? (
              <p className="text-gray-600">No tasks found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="text-left text-sm font-semibold text-gray-700 px-4 py-2">Title</th>
                      <th className="text-left text-sm font-semibold text-gray-700 px-4 py-2">Assignee</th>
                      <th className="text-left text-sm font-semibold text-gray-700 px-4 py-2">Due Date</th>
                      <th className="text-left text-sm font-semibold text-gray-700 px-4 py-2">Status</th>
                      <th className="text-center text-sm font-semibold text-gray-700 px-4 py-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {tasks.map(t => (
                      <tr key={t.id}>
                        <td className="px-4 py-2 text-sm text-gray-900">{t.title}</td>
                        <td className="px-4 py-2 text-sm text-gray-700">{t.employee_name || t.employee || '-'}</td>
                        <td className="px-4 py-2 text-sm text-gray-700">{t.due_date ? new Date(t.due_date).toLocaleDateString() : '-'}</td>
                        <td className="px-4 py-2 text-sm">
                          <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${t.status === 'COMPLETED' ? 'bg-green-100 text-green-700' : t.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-700'}`}>
                            {t.status || 'UNKNOWN'}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-sm">
                          <div className="flex items-center justify-center gap-2">
                            <button onClick={() => updateTaskStatus(t, 'COMPLETED')} className="px-3 py-1 rounded bg-green-500 text-white hover:bg-green-600">Complete</button>
                            <button onClick={() => updateTaskStatus(t, 'PENDING')} className="px-3 py-1 rounded bg-yellow-500 text-white hover:bg-yellow-600">Pending</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
