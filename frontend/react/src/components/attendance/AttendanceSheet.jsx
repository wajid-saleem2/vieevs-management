import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';
import API from '../../api.config';
import { 
  Calendar, 
  Download,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Clock
} from 'lucide-react';

export default function AttendanceSheet() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState(null);
  const [attendanceData, setAttendanceData] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState({
    start: null,
    end: null
  });
  const [dateRange, setDateRange] = useState([]);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);

  const isHRAdminOrPM = user?.role === 'HR' || user?.role === 'ADMIN' || user?.role === 'PM' || user?.is_superuser;

  useEffect(() => {
    const userData = API.getCurrentUser();
    setUser(userData);
    
    // Initialize with current company month
    const today = new Date();
    if (today.getDate() < 21) {
      // Before 21st, show previous month (e.g., if today is Jan 10, show Dec 21 - Jan 20)
      setSelectedYear(today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear());
      setSelectedMonth(today.getMonth() === 0 ? 12 : today.getMonth());
    } else {
      // On or after 21st, show current month (e.g., if today is Jan 25, show Jan 21 - Feb 20)
      setSelectedYear(today.getFullYear());
      setSelectedMonth(today.getMonth() + 1);
    }
  }, []);

  useEffect(() => {
    if (user && selectedYear && selectedMonth) {
      calculateMonthRange(selectedYear, selectedMonth);
      fetchData(selectedYear, selectedMonth);
    }
  }, [user, selectedYear, selectedMonth]);

  const calculateMonthRange = (year, month) => {
    // Start date is 21st of the selected month
    const startDate = new Date(year, month - 1, 21);
    
    // End date is 20th of the next month
    let endDate;
    if (month === 12) {
      endDate = new Date(year + 1, 0, 20);
    } else {
      endDate = new Date(year, month, 20);
    }

    setCurrentMonth({ start: startDate, end: endDate });

    // Generate array of all dates in range
    const dates = [];
    const current = new Date(startDate);
    while (current <= endDate) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    setDateRange(dates);
  };

  const fetchData = async (year, month) => {
    setLoading(true);
    try {
      const [attendances, employeesList] = await Promise.all([
        API.getAttendanceByMonth(year, month),
        isHRAdminOrPM ? API.getEmployees() : Promise.resolve([])
      ]);

      setAttendanceData(attendances.attendances || []);
      
      if (isHRAdminOrPM) {
        // Filter only active employees
        const activeEmployees = employeesList.filter(emp => emp.is_active);
        setEmployees(activeEmployees);
      } else {
        // For regular employees, just set themselves
        setEmployees([{
          id: user.id,
          user: user.id,
          full_name: user.full_name || user.username,
          employee_code: user.employee_code,
          user_email: user.email
        }]);
      }
    } catch (error) {
      console.error('Failed to fetch attendance data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePreviousMonth = () => {
    if (selectedMonth === 1) {
      setSelectedYear(selectedYear - 1);
      setSelectedMonth(12);
    } else {
      setSelectedMonth(selectedMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedYear(selectedYear + 1);
      setSelectedMonth(1);
    } else {
      setSelectedMonth(selectedMonth + 1);
    }
  };

  const handleCurrentMonth = () => {
    const today = new Date();
    if (today.getDate() < 21) {
      setSelectedYear(today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear());
      setSelectedMonth(today.getMonth() === 0 ? 12 : today.getMonth());
    } else {
      setSelectedYear(today.getFullYear());
      setSelectedMonth(today.getMonth() + 1);
    }
  };

  const getMonthName = (month) => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[month - 1];
  };

  const handleLogout = async () => {
    try {
      await API.logout();
      navigate('/');
    } catch (error) {
      API.clearTokens();
      navigate('/');
    }
  };

  const getAttendanceForDate = (employeeId, date) => {
    const dateStr = date.toISOString().split('T')[0];
    return attendanceData.find(att => {
      const attDate = new Date(att.date).toISOString().split('T')[0];
      const attEmployeeId = att.employee?.id || att.employee;
      return attDate === dateStr && attEmployeeId === employeeId;
    });
  };

  const getAttendanceSymbol = (attendance) => {
    if (!attendance) return '-';
    
    // Only show symbol if approved
    if (attendance.status === 'Approved') {
      switch (attendance.attendance_type) {
        case 'Present':
          return 'P';
        case 'Absent':
          return 'A';
        case 'Leave':
          return 'L';
        case 'Half Day':
          return 'H';
        case 'Work From Home':
          return 'W';
        default:
          return '-';
      }
    } else if (attendance.status === 'Pending') {
      return '⏳';
    } else if (attendance.status === 'Rejected') {
      return '✗';
    }
    return '-';
  };

  const getCellColor = (attendance) => {
    if (!attendance) return 'bg-white';
    
    if (attendance.status === 'Approved') {
      switch (attendance.attendance_type) {
        case 'Present':
          return 'bg-green-100 text-green-800';
        case 'Absent':
          return 'bg-red-100 text-red-800';
        case 'Leave':
          return 'bg-yellow-100 text-yellow-800';
        case 'Half Day':
          return 'bg-orange-100 text-orange-800';
        case 'Work From Home':
          return 'bg-purple-100 text-purple-800';
        default:
          return 'bg-white';
      }
    } else if (attendance.status === 'Pending') {
      return 'bg-blue-100 text-blue-800';
    } else if (attendance.status === 'Rejected') {
      return 'bg-red-100 text-red-800';
    }
    return 'bg-white';
  };

  const calculateStats = (employeeId) => {
    const employeeAttendances = attendanceData.filter(att => {
      const attEmployeeId = att.employee?.id || att.employee;
      return attEmployeeId === employeeId && att.status === 'Approved';
    });

    const present = employeeAttendances.filter(a => a.attendance_type === 'Present').length;
    const absent = employeeAttendances.filter(a => a.attendance_type === 'Absent').length;
    const leave = employeeAttendances.filter(a => a.attendance_type === 'Leave').length;
    const halfDay = employeeAttendances.filter(a => a.attendance_type === 'Half Day').length;
    const wfh = employeeAttendances.filter(a => a.attendance_type === 'Work From Home').length;

    return { present, absent, leave, halfDay, wfh, total: employeeAttendances.length };
  };

  const formatDate = (date) => {
    return date.getDate();
  };

  const getDayName = (date) => {
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  };

  const isWeekend = (date) => {
    const day = date.getDay();
    return day === 0 || day === 6; // Sunday or Saturday
  };

  if (loading) {
    return (
      <div className="min-h-screen flex bg-gray-100">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(v => !v)} />
        <main className="flex-1 flex flex-col">
          <NavBar
            onMenuToggle={() => setCollapsed(v => !v)}
            collapsed={collapsed}
            user={user}
            onLogout={handleLogout}
          />
          <div className="flex-1 flex items-center justify-center">
            <p className="text-lg text-gray-600">Loading attendance sheet...</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-gray-100">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(v => !v)} />
      <main className="flex-1 flex flex-col">
        <NavBar
          onMenuToggle={() => setCollapsed(v => !v)}
          collapsed={collapsed}
          user={user}
          onLogout={handleLogout}
        />

        <div className="p-8">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <Calendar className="w-8 h-8 text-blue-600" />
                Attendance Sheet
              </h1>
              <div className="flex items-center gap-4 mt-2">
                <p className="text-gray-600">
                  {currentMonth.start?.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })} - {' '}
                  {currentMonth.end?.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                </p>
                
                {/* Month Navigation */}
                <div className="flex items-center gap-2 bg-white rounded-lg shadow px-3 py-1.5">
                  <button
                    onClick={handlePreviousMonth}
                    className="p-1 hover:bg-gray-100 rounded transition-colors"
                    title="Previous Month"
                  >
                    <ChevronLeft className="w-5 h-5 text-gray-600" />
                  </button>
                  
                  <span className="px-3 font-semibold text-gray-700 min-w-[100px] text-center">
                    {getMonthName(selectedMonth)} {selectedYear}
                  </span>
                  
                  <button
                    onClick={handleNextMonth}
                    className="p-1 hover:bg-gray-100 rounded transition-colors"
                    title="Next Month"
                  >
                    <ChevronRight className="w-5 h-5 text-gray-600" />
                  </button>
                  
                  <div className="w-px h-6 bg-gray-300 mx-1"></div>
                  
                  <button
                    onClick={handleCurrentMonth}
                    className="px-3 py-1 text-sm font-medium text-blue-600 hover:bg-blue-50 rounded transition-colors"
                    title="Go to Current Month"
                  >
                    Today
                  </button>
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => navigate('/attendance/manage')}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-br from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all"
              >
                <Clock className="w-5 h-5" />
                Mark Attendance
              </button>
              {isHRAdminOrPM && (
                <button
                  onClick={() => navigate('/attendance/manage')}
                  className="flex items-center gap-2 px-4 py-2 bg-gradient-to-br from-green-500 to-teal-600 text-white rounded-lg hover:from-green-600 hover:to-teal-700 transition-all"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  Manage Approvals
                </button>
              )}
            </div>
          </div>

          {/* Legend */}
          <div className="bg-white rounded-lg shadow p-4 mb-6">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Legend:</h3>
            <div className="flex flex-wrap gap-4 text-sm">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-green-100 text-green-800 rounded font-semibold">P</span>
                <span className="text-gray-600">Present</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-red-100 text-red-800 rounded font-semibold">A</span>
                <span className="text-gray-600">Absent</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded font-semibold">L</span>
                <span className="text-gray-600">Leave</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-orange-100 text-orange-800 rounded font-semibold">H</span>
                <span className="text-gray-600">Half Day</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded font-semibold">W</span>
                <span className="text-gray-600">Work From Home</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded font-semibold">⏳</span>
                <span className="text-gray-600">Pending</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-red-100 text-red-800 rounded font-semibold">✗</span>
                <span className="text-gray-600">Rejected</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-gray-100 text-gray-800 rounded font-semibold">-</span>
                <span className="text-gray-600">No Record</span>
              </div>
            </div>
          </div>

          {/* Attendance Sheet */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  {/* Days of week */}
                  <tr className="bg-gradient-to-br from-blue-500 to-purple-600">
                    <th className="sticky left-0 z-20 bg-gradient-to-br from-blue-500 to-purple-600 px-4 py-2 text-left text-xs font-semibold text-white border-r border-white/20">
                      Employee
                    </th>
                    {dateRange.map((date, idx) => (
                      <th 
                        key={idx} 
                        className={`px-2 py-2 text-center text-xs font-semibold text-white border-r border-white/20 min-w-[40px] ${
                          isWeekend(date) ? 'bg-blue-700' : ''
                        }`}
                      >
                        {getDayName(date)}
                      </th>
                    ))}
                    <th className="px-4 py-2 text-center text-xs font-semibold text-white border-l-2 border-white/40">
                      Stats
                    </th>
                  </tr>
                  {/* Dates */}
                  <tr className="bg-gradient-to-br from-blue-400 to-purple-500">
                    <th className="sticky left-0 z-20 bg-gradient-to-br from-blue-400 to-purple-500 px-4 py-2 text-left text-xs font-semibold text-white border-r border-white/20">
                      Name / Code
                    </th>
                    {dateRange.map((date, idx) => (
                      <th 
                        key={idx} 
                        className={`px-2 py-2 text-center text-xs font-semibold text-white border-r border-white/20 ${
                          isWeekend(date) ? 'bg-blue-600' : ''
                        }`}
                      >
                        {formatDate(date)}
                      </th>
                    ))}
                    <th className="px-4 py-2 text-center text-xs font-semibold text-white border-l-2 border-white/40">
                      P/A/L
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {employees.length === 0 ? (
                    <tr>
                      <td colSpan={dateRange.length + 2} className="px-6 py-12 text-center text-gray-500">
                        No employees found
                      </td>
                    </tr>
                  ) : (
                    employees.map((employee, empIdx) => {
                      const stats = calculateStats(employee.user || employee.id);
                      return (
                        <tr key={employee.id || empIdx} className="hover:bg-gray-50">
                          <td className="sticky left-0 z-10 bg-white px-4 py-3 border-r border-gray-200">
                            <div>
                              <p className="font-medium text-gray-800 text-xs">
                                {employee.full_name || employee.user_email}
                              </p>
                              {employee.employee_code && (
                                <p className="text-xs text-gray-500">{employee.employee_code}</p>
                              )}
                            </div>
                          </td>
                          {dateRange.map((date, dateIdx) => {
                            const attendance = getAttendanceForDate(employee.user || employee.id, date);
                            const symbol = getAttendanceSymbol(attendance);
                            const colorClass = getCellColor(attendance);
                            const weekend = isWeekend(date);
                            
                            return (
                              <td 
                                key={dateIdx} 
                                className={`px-2 py-3 text-center border-r border-gray-200 font-bold ${
                                  weekend ? 'bg-gray-50' : colorClass
                                }`}
                                title={attendance ? `${attendance.attendance_type} - ${attendance.status}` : 'No record'}
                              >
                                {weekend && !attendance ? '🏖️' : symbol}
                              </td>
                            );
                          })}
                          <td className="px-4 py-3 text-center border-l-2 border-gray-300">
                            <div className="text-xs">
                              <span className="text-green-600 font-semibold">{stats.present}</span>
                              <span className="text-gray-400">/</span>
                              <span className="text-red-600 font-semibold">{stats.absent}</span>
                              <span className="text-gray-400">/</span>
                              <span className="text-yellow-600 font-semibold">{stats.leave}</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Summary Stats */}
          {isHRAdminOrPM && (
            <div className="mt-6 grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="bg-white rounded-lg shadow p-4">
                <h3 className="text-sm text-gray-600 mb-1">Total Employees</h3>
                <p className="text-2xl font-bold text-gray-800">{employees.length}</p>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <h3 className="text-sm text-gray-600 mb-1">Present Days</h3>
                <p className="text-2xl font-bold text-green-600">
                  {attendanceData.filter(a => a.status === 'Approved' && a.attendance_type === 'Present').length}
                </p>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <h3 className="text-sm text-gray-600 mb-1">Absent Days</h3>
                <p className="text-2xl font-bold text-red-600">
                  {attendanceData.filter(a => a.status === 'Approved' && a.attendance_type === 'Absent').length}
                </p>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <h3 className="text-sm text-gray-600 mb-1">Leave Days</h3>
                <p className="text-2xl font-bold text-yellow-600">
                  {attendanceData.filter(a => a.status === 'Approved' && a.attendance_type === 'Leave').length}
                </p>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <h3 className="text-sm text-gray-600 mb-1">Pending Approvals</h3>
                <p className="text-2xl font-bold text-blue-600">
                  {attendanceData.filter(a => a.status === 'Pending').length}
                </p>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
