import { useMemo, useState } from 'react';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';

export default function Attendance() {
  const [collapsed, setCollapsed] = useState(false);

  const employees = useMemo(
    () => [
      { id: 1, name: 'Babar 2' },
      { id: 2, name: 'Hassan Khalid' },
      { id: 3, name: 'Waqas Ahmad' },
    ].sort((a, b) => a.name.localeCompare(b.name)),
    []
  );

  const today = new Date();
  const [selectedDate, setSelectedDate] = useState(
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  );

  // attendanceByDate: { [YYYY-MM-DD]: { [empId]: 'P'|'A'|'L'|'H' } }
  const [attendanceByDate, setAttendanceByDate] = useState({});

  const getStatus = (dateKey, empId) => attendanceByDate?.[dateKey]?.[empId] || '';
  const setStatus = (dateKey, empId, value) => {
    setAttendanceByDate((prev) => ({
      ...prev,
      [dateKey]: {
        ...(prev[dateKey] || {}),
        [empId]: value,
      },
    }));
  };

  return (
    <div className="min-h-screen flex bg-gray-100">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <main className="flex-1 flex flex-col">
        <NavBar onMenuToggle={() => setCollapsed((v) => !v)} collapsed={collapsed} />
        <div className="p-8">
          <h1 className="font-bold px-4 text-2xl">Attendance</h1>

          <div className="max-w-5xl mx-auto mt-6 bg-white p-4 rounded-lg shadow">
            <div className="flex flex-wrap items-center gap-4 mb-4">
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-700">Date</label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="rounded-md border border-gray-300 bg-gray-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="ml-auto text-sm text-gray-600 flex items-center gap-3">
                <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-500 inline-block"/> P</span>
                <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-500 inline-block"/> A</span>
                <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-yellow-500 inline-block"/> L</span>
                <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-500 inline-block"/> H</span>
              </div>
            </div>

            <div className="overflow-hidden rounded-lg border">
              <table className="min-w-full">
                <thead className="bg-gradient-to-br from-blue-100 to-purple-100">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-black">#</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-black">Employee</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-black">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {employees.map((emp, idx) => {
                    const status = getStatus(selectedDate, emp.id);
                    const color = status === 'P' ? 'bg-green-50' : status === 'A' ? 'bg-red-50' : status === 'L' ? 'bg-yellow-50' : status === 'H' ? 'bg-blue-50' : '';
                    return (
                      <tr key={emp.id} className={`hover:bg-gray-50 ${color}`}>
                        <td className="px-4 py-2 text-sm text-gray-700">{idx + 1}</td>
                        <td className="px-4 py-2 text-sm text-gray-900">{emp.name}</td>
                        <td className="px-4 py-2">
                          <select
                            value={status}
                            onChange={(e) => setStatus(selectedDate, emp.id, e.target.value)}
                            className="rounded-md border border-gray-300 px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="">--</option>
                            <option value="P">Present</option>
                            <option value="A">Absent</option>
                            <option value="L">Leave</option>
                            <option value="H">Holiday</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

