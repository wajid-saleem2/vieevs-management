import { useEffect, useState } from 'react';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';
import API from '../../api.config';
import { Banknote, Calendar, ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';

export default function Salary() {
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [attendanceData, setAttendanceData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [currentMonth, setCurrentMonth] = useState({ start: null, end: null });
  const [dateRange, setDateRange] = useState([]);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [bonuses, setBonuses] = useState({});
  const [showBonusModal, setShowBonusModal] = useState(false);
  const [bonusEmployee, setBonusEmployee] = useState(null);
  const [bonusAmount, setBonusAmount] = useState('');

  const isHRAdminOrPM = user?.role === 'HR' || user?.role === 'ADMIN' || user?.role === 'PM' || user?.is_superuser || user?.role_display === 'Administrator';

  useEffect(() => {
    const init = async () => {
      const u = API.getCurrentUser();
      setUser(u);

      const today = new Date();
      let initYear, initMonth;
      if (today.getDate() < 21) {
        initYear = today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear();
        initMonth = today.getMonth() === 0 ? 12 : today.getMonth();
      } else {
        initYear = today.getFullYear();
        initMonth = today.getMonth() + 1;
      }
      setSelectedYear(initYear);
      setSelectedMonth(initMonth);

      if (u && (u.role === 'HR' || u.role === 'ADMIN' || u.role === 'PM' || u.is_superuser || u.role_display === 'Administrator')) {
        try {
          const list = await API.getEmployees();
          const active = list.filter(e => e.is_active);
          setEmployees(active);
        } catch (e) {
          console.error('Failed to fetch employees:', e);
        }
      } else if (u) {
        try {
          const list = await API.getEmployees();
          const selfEmp = list.find(e => (e.user === u.id));
          if (selfEmp) {
            setEmployees([selfEmp]);
          } else {
            // Fallback if not found
            setEmployees([{
              id: u.id,
              user: u.id,
              full_name: u.full_name || u.username,
              employee_code: u.employee_code,
              user_email: u.email,
              salary: null
            }]);
          }
        } catch (e) {
          console.error('Failed to fetch employee record for current user:', e);
          setEmployees([{
            id: u.id,
            user: u.id,
            full_name: u.full_name || u.username,
            employee_code: u.employee_code,
            user_email: u.email,
            salary: null
          }]);
        }
      }

      calculateMonthRange(initYear, initMonth);
      await fetchAttendanceData(initYear, initMonth);
      setLoading(false);
    };
    init();
  }, []);

  useEffect(() => {
    if (!loading && selectedYear && selectedMonth) {
      calculateMonthRange(selectedYear, selectedMonth);
      fetchAttendanceData(selectedYear, selectedMonth);
    }
  }, [selectedYear, selectedMonth]);

  const calculateMonthRange = (year, month) => {
    const startDate = new Date(year, month - 1, 21);
    let endDate;
    if (month === 12) {
      endDate = new Date(year + 1, 0, 20);
    } else {
      endDate = new Date(year, month, 20);
    }
    setCurrentMonth({ start: startDate, end: endDate });

    const dates = [];
    const cur = new Date(startDate);
    while (cur <= endDate) {
      dates.push(new Date(cur));
      cur.setDate(cur.getDate() + 1);
    }
    setDateRange(dates);
  };

  const fetchAttendanceData = async (year, month) => {
    setDataLoading(true);
    try {
      // Use same source as AttendanceManagement for consistency
      const attendances = await API.getAttendances();
      setAttendanceData(attendances || []);
    } catch (error) {
      console.error('Failed to fetch attendance data:', error);
    } finally {
      setDataLoading(false);
    }
  };

  const getMonthName = (month) => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[month - 1];
  };

  const getMonthRangeDisplay = () => {
    const startMonth = getMonthName(selectedMonth);
    const endMonth = selectedMonth === 12 ? getMonthName(1) : getMonthName(selectedMonth + 1);
    const endYear = selectedMonth === 12 ? selectedYear + 1 : selectedYear;
    if (selectedYear !== endYear) {
      return `${startMonth} ${selectedYear} - ${endMonth} ${endYear}`;
    }
    return `${startMonth} - ${endMonth} ${selectedYear}`;
  };

  const cycleKey = () => {
    // Use selectedYear-selectedMonth as company cycle identifier
    return `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;
  };

  const storageKey = (empId) => `salary_bonus_${cycleKey()}_${empId}`;

  // Load bonuses for current employees and cycle from localStorage
  useEffect(() => {
    if (!employees || employees.length === 0) return;
    const next = {};
    for (const emp of employees) {
      const empId = emp.user || emp.id;
      const saved = localStorage.getItem(storageKey(empId));
      if (saved != null) {
        const n = Number(saved);
        if (!isNaN(n)) next[empId] = n;
      }
    }
    if (Object.keys(next).length > 0) setBonuses(next);
  }, [employees, selectedYear, selectedMonth]);

  const handlePreviousMonth = () => {
    if (dataLoading) return;
    if (selectedMonth === 1) {
      setSelectedYear(prev => prev - 1);
      setSelectedMonth(12);
    } else {
      setSelectedMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (dataLoading) return;
    if (selectedMonth === 12) {
      setSelectedYear(prev => prev + 1);
      setSelectedMonth(1);
    } else {
      setSelectedMonth(prev => prev + 1);
    }
  };

  const handleCurrentMonth = () => {
    if (dataLoading) return;
    const today = new Date();
    if (today.getDate() < 21) {
      setSelectedYear(today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear());
      setSelectedMonth(today.getMonth() === 0 ? 12 : today.getMonth());
    } else {
      setSelectedYear(today.getFullYear());
      setSelectedMonth(today.getMonth() + 1);
    }
  };

  const isOngoingCycle = () => {
    const today = new Date();
    let y, m;
    if (today.getDate() < 21) {
      y = today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear();
      m = today.getMonth() === 0 ? 12 : today.getMonth();
    } else {
      y = today.getFullYear();
      m = today.getMonth() + 1;
    }
    return selectedYear === y && selectedMonth === m;
  };

  const calculateAbsenceDays = (employeeId) => {
    // Working days (Mon-Fri) within the cycle
    let working = 0;
    for (const d of dateRange) {
      const day = d.getDay();
      if (day !== 0 && day !== 6) working += 1;
    }
    // Count only Approved 'Present' days
    const inRange = attendanceData.filter(att => {
      const attEmployeeId = att.employee?.id || att.employee;
      if (attEmployeeId !== employeeId) return false;
      const dt = new Date(att.date);
      return dt >= currentMonth.start && dt <= currentMonth.end && att.status === 'Approved';
    });
    let present = 0;
    for (const a of inRange) {
      if (a.attendance_type === 'Present') present += 1;
    }
    // All other working days are treated as absent for salary purposes
    return Math.max(0, working - present);
  };

  const calculateWorkingDays = () => {
    if (!currentMonth.start || !currentMonth.end) return Math.max(1, dateRange.length || 30);
    let count = 0;
    for (const d of dateRange) {
      const day = d.getDay();
      if (day !== 0 && day !== 6) count += 1; // Mon-Fri
    }
    return Math.max(1, count);
  };

  const calculatePresentDays = (employeeId) => {
    const inRange = attendanceData.filter(att => {
      const attEmployeeId = att.employee?.id || att.employee;
      if (attEmployeeId !== employeeId) return false;
      const d = new Date(att.date);
      return d >= currentMonth.start && d <= currentMonth.end && att.status === 'Approved';
    });
    let days = 0;
    for (const a of inRange) {
      if (a.attendance_type === 'Present') days += 1;
    }
    return days;
  };

  const computeSlip = (emp) => {
    const empId = emp.user || emp.id;
    const baseSalary = emp.salary != null ? Number(emp.salary) : 0;
    const cycleDays = calculateWorkingDays();
    const absDays = calculateAbsenceDays(empId);
    const presentDays = calculatePresentDays(empId);
    const allowance = 1.0;
    const deductible = Math.max(0, absDays - allowance);
    const dailyRate = baseSalary / cycleDays;
    // Payable days: present days + 1 paid absence allowance, capped by working days
    const payableDays = Math.min(cycleDays, presentDays + Math.min(allowance, absDays));
    const payableAmount = dailyRate * payableDays;
    const deduction = Math.max(0, baseSalary - payableAmount);
    const bonus = Number(bonuses[empId] || 0);
    const net = Math.max(0, payableAmount + bonus);
    return { baseSalary, cycleDays, absDays, presentDays, allowance, deductible, dailyRate, deduction, bonus, net };
  };

  const openBonusModal = (empId) => {
    setBonusEmployee(empId);
    setBonusAmount(bonuses[empId] != null ? String(bonuses[empId]) : '');
    setShowBonusModal(true);
  };

  const closeBonusModal = () => {
    setShowBonusModal(false);
    setBonusEmployee(null);
    setBonusAmount('');
  };

  const submitBonus = (e) => {
    e.preventDefault();
    const amt = Number(bonusAmount || 0);
    const val = isNaN(amt) ? 0 : amt;
    setBonuses(prev => ({ ...prev, [bonusEmployee]: val }));
    try {
      localStorage.setItem(storageKey(bonusEmployee), String(val));
    } catch {}
    closeBonusModal();
  };

  const hasBonusForCycle = (empId) => {
    const val = Number(bonuses[empId] || 0);
    return !isNaN(val) && val > 0;
  };

  return (
    <div className="min-h-screen flex bg-gray-100">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(v => !v)} />
      <main className="flex-1 flex flex-col">
        <NavBar
          onMenuToggle={() => setCollapsed(v => !v)}
          collapsed={collapsed}
          user={user}
        />
        <div className="p-8">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <Banknote className="w-8 h-8 text-green-600" />
                Salary
              </h1>
              <div className="flex items-center gap-4 mt-2">
                <p className="text-gray-600">
                  {currentMonth.start?.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })} - {' '}
                  {currentMonth.end?.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                </p>
                <div className="flex items-center gap-2 bg-white rounded-lg shadow px-3 py-1.5">
                  <button onClick={handlePreviousMonth} disabled={dataLoading} className={`p-1 rounded ${dataLoading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100 cursor-pointer'}`} title="Previous Month">
                    <ChevronLeft className="w-5 h-5 text-gray-600" />
                  </button>
                  <span className="px-3 font-semibold text-gray-700 min-w-[140px] text-center flex items-center justify-center gap-2">
                    {dataLoading && (
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600"></div>
                    )}
                    {getMonthRangeDisplay()}
                  </span>
                  <button onClick={handleNextMonth} disabled={dataLoading} className={`p-1 rounded ${dataLoading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100 cursor-pointer'}`} title="Next Month">
                    <ChevronRight className="w-5 h-5 text-gray-600" />
                  </button>
                  <div className="w-px h-6 bg-gray-300 mx-1"></div>
                  <button onClick={handleCurrentMonth} disabled={dataLoading} className={`px-3 py-1 text-sm font-medium rounded ${dataLoading ? 'text-blue-400 cursor-not-allowed opacity-50' : 'text-blue-600 hover:bg-blue-50 cursor-pointer'}`} title="Go to Current Month">
                    Today
                  </button>
                </div>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="bg-white rounded-lg shadow p-6 text-center text-gray-600">Loading salary data...</div>
          ) : (
            <div className="space-y-6">
              {!isHRAdminOrPM ? (
                employees.map((emp) => {
                  const empId = emp.user || emp.id;
                  const slip = computeSlip(emp);
                  return (
                    <div key={empId} className="bg-white rounded-lg shadow overflow-hidden">
                      <div className="bg-gradient-to-br from-blue-500 to-purple-600 px-6 py-4">
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                          <div>
                            <h2 className="text-lg font-semibold text-white">{emp.full_name || emp.user_email}</h2>
                            {emp.employee_code && (
                              <p className="text-xs text-white/80">{emp.employee_code}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-white/90">Salary</span>
                            <span className="px-2 py-1 bg-white/20 text-white rounded font-medium">{emp.salary != null ? Number(emp.salary).toFixed(2) : '0.00'}</span>
                          </div>
                        </div>
                      </div>
                      <div className="p-6">
                        <div className="flex flex-wrap gap-3 mb-4">
                          <div>
                          <span className="sr-only">Details</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-600">Bonus</span>
                            <span className="px-2 py-1 bg-green-50 text-green-700 rounded font-medium">{Number(slip.bonus).toFixed(2)}</span>
                            {isHRAdminOrPM && !hasBonusForCycle(empId) && (
                              <button
                                onClick={() => openBonusModal(empId)}
                                className={`inline-flex items-center gap-1 px-3 py-1 rounded bg-gradient-to-br from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700`}
                              >
                                <Plus className="w-4 h-4" /> Add Bonus
                              </button>
                            )}
                            {isHRAdminOrPM && hasBonusForCycle(empId) && (
                              <button
                                onClick={() => openBonusModal(empId)}
                                className={`inline-flex items-center gap-1 px-3 py-1 rounded bg-gradient-to-br from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700`}
                              >
                                Edit Bonus
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 text-sm">
                          <div className="bg-gray-50 p-3 rounded">
                            <div className="text-gray-500">Working Days</div>
                            <div className="font-semibold">{slip.cycleDays}</div>
                          </div>
                          <div className="bg-gray-50 p-3 rounded">
                            <div className="text-gray-500">Absent Days</div>
                            <div className="font-semibold">{slip.absDays}</div>
                          </div>
                          <div className="bg-gray-50 p-3 rounded">
                            <div className="text-gray-500">Present Days</div>
                            <div className="font-semibold">{slip.presentDays}</div>
                          </div>
                          <div className="bg-gray-50 p-3 rounded">
                            <div className="text-gray-500">Allowance</div>
                            <div className="font-semibold">{slip.allowance}</div>
                          </div>
                          <div className="bg-gray-50 p-3 rounded">
                            <div className="text-gray-500">Deductible Days</div>
                            <div className="font-semibold">{slip.deductible}</div>
                          </div>
                          <div className="bg-gray-50 p-3 rounded">
                            <div className="text-gray-500">Deduction</div>
                            <div className="font-semibold">{slip.deduction.toFixed(2)}</div>
                          </div>
                          <div className="bg-gray-50 p-3 rounded">
                            <div className="text-gray-500">Net Salary</div>
                            <div className="font-bold text-green-700">{slip.net.toFixed(2)}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="bg-white rounded-lg shadow overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                        <tr>
                          <th className="text-left px-4 py-2">Employee</th>
                          <th className="text-left px-4 py-2">Code</th>
                          <th className="text-right px-4 py-2">Salary</th>
                          <th className="text-right px-4 py-2">Absent</th>
                          <th className="text-right px-4 py-2">Deduct Days</th>
                          <th className="text-right px-4 py-2">Deduction</th>
                          <th className="text-right px-4 py-2">Bonus</th>
                          <th className="text-right px-4 py-2">Actions</th>
                          <th className="text-right px-4 py-2">Net</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {employees.map((emp) => {
                          const empId = emp.user || emp.id;
                          const slip = computeSlip(emp);
                          return (
                            <tr key={empId} className="hover:bg-gray-50">
                              <td className="px-4 py-2">{emp.full_name || emp.user_email}</td>
                              <td className="px-4 py-2">{emp.employee_code || '-'}</td>
                              <td className="px-4 py-2 text-right">{emp.salary != null ? Number(emp.salary).toFixed(2) : '0.00'}</td>
                              <td className="px-4 py-2 text-right">{slip.absDays}</td>
                              <td className="px-4 py-2 text-right">{slip.deductible}</td>
                              <td className="px-4 py-2 text-right">{slip.deduction.toFixed(2)}</td>
                              <td className="px-4 py-2 text-right">{Number(slip.bonus).toFixed(2)}</td>
                              <td className="px-4 py-2 text-right">
                                {isHRAdminOrPM && !hasBonusForCycle(empId) && (
                                  <button
                                    onClick={() => openBonusModal(empId)}
                                    className={`inline-flex items-center gap-1 px-3 py-1 rounded bg-gradient-to-br from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700`}
                                  >
                                    <Plus className="w-4 h-4" /> Add Bonus
                                  </button>
                                )}
                                {isHRAdminOrPM && hasBonusForCycle(empId) && (
                                  <button
                                    onClick={() => openBonusModal(empId)}
                                    className={`inline-flex items-center gap-1 px-3 py-1 rounded bg-gradient-to-br from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700`}
                                  >
                                    Edit Bonus
                                  </button>
                                )}
                              </td>
                              <td className="px-4 py-2 text-right font-semibold text-green-700">{slip.net.toFixed(2)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
          {/* Bonus Modal */}
          {showBonusModal && (
            <div className="fixed inset-0 bg-gradient-to-br from-blue-500/50 to-purple-600/50  flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-lg shadow-xl w-full max-w-sm">
                <div className="p-4 border-b flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-800">Add Bonus</h3>
                  <button onClick={closeBonusModal} className="text-gray-500 hover:text-gray-700">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <form onSubmit={submitBonus} className="p-4 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                    <input
                      type="number"
                      step="0.01"
                      value={bonusAmount}
                      onChange={(e) => setBonusAmount(e.target.value)}
                      className="w-full border rounded px-3 py-2"
                      placeholder="0.00"
                      required
                    />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button type="button" onClick={closeBonusModal} className="px-4 py-2 border rounded">Cancel</button>
                    <button type="submit" className={`px-4 py-2 rounded bg-green-600 text-white hover:bg-green-700`}>Save</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
