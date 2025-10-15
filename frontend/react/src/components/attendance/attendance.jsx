 import { useEffect, useState } from 'react';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';
import API from '../../api.config';

export default function Attendance() {
  const [collapsed, setCollapsed] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchEmployees = async () => {
      setLoading(true);
      try {
        const data = await API.getEmployees();
        const sorted = (data || []).slice().sort((a, b) => {
          const an = (a.full_name || '').toString();
          const bn = (b.full_name || '').toString();
          return an.localeCompare(bn);
        });
        setEmployees(sorted);
      } catch (e) {
        console.error('Failed to load employees', e);
      } finally {
        setLoading(false);
      }
    };
    fetchEmployees();
  }, []);

  const today = new Date();
  const [selectedDate, setSelectedDate] = useState(
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  );

  // attendanceByDate: { [YYYY-MM-DD]: { [empId]: 'P'|'A'|'L'|'H' } }
  const [attendanceByDate, setAttendanceByDate] = useState({});
  const [timeByDate, setTimeByDate] = useState({}); // { [date]: { [empId]: { h, m } } }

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

  const getTime = (dateKey, empId) => timeByDate?.[dateKey]?.[empId] || { h: '', m: '', ampm: 'PM' };
  const setTime = (dateKey, empId, next) => {
    setTimeByDate((prev) => ({
      ...prev,
      [dateKey]: {
        ...(prev[dateKey] || {}),
        [empId]: { ...(prev[dateKey]?.[empId] || {}), ...next },
      },
    }));
  };

  const isWeekend = (dateStr) => {
    const d = new Date(dateStr);
    const day = d.getDay(); // 0=Sun, 6=Sat
    return day === 0 || day === 6;
  };

  useEffect(() => {
    if (!selectedDate || !employees.length) return;
    if (!isWeekend(selectedDate)) return;
    setAttendanceByDate((prev) => {
      const existing = prev[selectedDate] || {};
      const updated = { ...existing };
      employees.forEach((emp) => {
        if (!updated[emp.id]) {
          updated[emp.id] = 'H';
        }
      });
      if (updated === existing) return prev;
      return { ...prev, [selectedDate]: updated };
    });
  }, [selectedDate, employees]);

  const buildPayload = () => {
    const byDate = attendanceByDate?.[selectedDate] || {};
    const records = Object.entries(byDate)
      .filter(([, status]) => !!status)
      .map(([employeeId, status]) => {
        const time = getTime(selectedDate, Number(employeeId));
        const base = { employee_id: Number(employeeId), status };
        if (status === 'P') {
          return { ...base, hours: time.h || '', minutes: time.m || '', am_pm: time.ampm || 'AM' };
        }
        return base;
      });
    return { date: selectedDate, records };
  };

  const handleSubmit = async () => {
    const payload = buildPayload();
    if (!payload.records.length) {
      alert('No attendance selected to submit.');
      return;
    }
    setSubmitting(true);
    try {
      await API.request('/attendance/', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      alert('Attendance saved successfully');
    } catch (e) {
      console.error('Failed to submit attendance', e);
      alert(e.message || 'Failed to submit attendance');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-gray-100">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <main className="flex-1 flex flex-col">
        <NavBar onMenuToggle={() => setCollapsed((v) => !v)} collapsed={collapsed} />
        <div className="p-8">
          <h1 className="font-bold px-4 text-2xl">Attendance</h1>

          <div className="max-w-5xl mx-auto mt-6 bg-gradient-to-br from-blue-500/50 to-purple-600/50 p-4 rounded-lg shadow">
            <div className="flex flex-wrap items-center gap-4 mb-4">
              <div className="flex items-center gap-2">
                <label className="text-sm text-white">Date</label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="rounded-md border border-gray-300 bg-gray-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="ml-auto text-sm text-white flex items-center gap-3">
                <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-500 inline-block"/> P</span>
                <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-yellow-500 inline-block"/> L</span>
                <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-500 inline-block"/> A</span>
                <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-500 inline-block"/> H</span>
              </div>
            </div>

            <div className="overflow-hidden rounded-lg border">
              <table className="min-w-full text-center p-2">
                <thead className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-white">#</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-white">Employee</th>
                    <th className="px-4 py-2 text-center text-xs font-semibold text-white">P</th>
                    <th className="px-4 py-2 text-center text-xs font-semibold text-white">L</th>
                    <th className="px-4 py-2 text-center text-xs font-semibold text-white">A</th>
                    <th className="px-4 py-2 text-center text-xs font-semibold text-white">H</th>
                    <th className="px-4 py-2 text-center text-xs font-semibold text-white">Time (HH::MM)</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-6 text-center text-sm text-gray-600">Loading employees...</td>
                    </tr>
                  ) : employees.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-6 text-center text-sm text-gray-600">No employees found</td>
                    </tr>
                  ) : employees.map((emp, idx) => {
                    const status = getStatus(selectedDate, emp.id);
                    const color = status === 'P' ? 'bg-green-50' : status === 'A' ? 'bg-red-50' : status === 'L' ? 'bg-yellow-50' : status === 'H' ? 'bg-blue-50' : '';
                    const tm = getTime(selectedDate, emp.id);
                    return (
                      <tr key={emp.id} className={`hover:bg-gray-50 ${color}`}>
                        <td className="px-4 py-2 text-sm text-gray-700">{idx + 1}</td>
                        <td className="px-4 py-2 text-sm text-gray-900">{emp.full_name || emp.name || 'N/A'}</td>
                        <td className="px-4 py-2 text-center">
                          <input
                            type="checkbox"
                            className="w-5 h-5 rounded accent-green-500"
                            checked={status === 'P'}
                            onChange={(e) => setStatus(selectedDate, emp.id, e.target.checked ? 'P' : '')}
                          />
                        </td>
                        <td className="px-4 py-2 text-center">
                          <input
                            type="checkbox"
                            className="w-5 h-5 rounded accent-yellow-500"
                            checked={status === 'L'}
                            onChange={(e) => setStatus(selectedDate, emp.id, e.target.checked ? 'L' : '')}
                          />
                        </td>
                        <td className="px-4 py-2 text-center">
                          <input
                            type="checkbox"
                            className="w-5 h-5 rounded accent-red-500"
                            checked={status === 'A'}
                            onChange={(e) => setStatus(selectedDate, emp.id, e.target.checked ? 'A' : '')}
                          />
                        </td>
                        <td className="px-4 py-2 text-center">
                          <input
                            type="checkbox"
                            className="w-5 h-5 rounded accent-blue-500"
                            checked={status === 'H'}
                            onChange={(e) => setStatus(selectedDate, emp.id, e.target.checked ? 'H' : '')}
                          />
                        </td>
                        <td className="px-4 py-2 text-center">
                          {status === 'P' ? (
                            <div className="inline-flex items-center gap-2">
                              <input
                                type="number"
                                min="1"
                                max="12"
                                placeholder="HH"
                                value={tm.h}
                                onChange={(e) => {
                                  const digits = e.target.value.replace(/\D/g, '').slice(0, 2);
                                  let num = digits === '' ? '' : Math.max(1, Math.min(12, parseInt(digits, 10)));
                                  setTime(selectedDate, emp.id, { h: num === '' ? '' : String(num).padStart(2, '0') });
                                }}
                                className="w-14 px-2 py-1 border rounded"
                              />
                              <span className="text-gray-500">::</span>
                              <input
                                type="number"
                                min="0"
                                max="59"
                                placeholder="MM"
                                value={tm.m}
                                onChange={(e) => {
                                  const digits = e.target.value.replace(/\D/g, '').slice(0, 2);
                                  let num = digits === '' ? '' : Math.max(0, Math.min(59, parseInt(digits, 10)));
                                  setTime(selectedDate, emp.id, { m: num === '' ? '' : String(num).padStart(2, '0') });
                                }}
                                className="w-14 px-2 py-1 border rounded"
                              />
                              <select
                                value={tm.ampm || 'AM'}
                                onChange={(e) => setTime(selectedDate, emp.id, { ampm: e.target.value })}
                                className="px-2 py-1 border rounded"
                              >
                                <option value="AM">AM</option>
                                <option value="PM">PM</option>
                              </select>
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400">--</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex items-center justify-end">
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className={`px-5 py-2 rounded-lg text-white shadow ${submitting ? 'opacity-60 cursor-not-allowed bg-gray-400' : 'bg-gradient-to-br from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700'}`}
              >
                {submitting ? 'Submitting...' : 'Submit'}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

