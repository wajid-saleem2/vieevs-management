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
  const [dataLoading, setDataLoading] = useState(false); // Separate loading for data refresh
  const [currentMonth, setCurrentMonth] = useState({
    start: null,
    end: null
  });
  const [dateRange, setDateRange] = useState([]);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);

  const isHRAdminOrPM = user?.role === 'HR' || user?.role === 'ADMIN' || user?.role === 'PM' || user?.is_superuser;

  // Initial load - fetch user and employees once
  useEffect(() => {
    const initializeComponent = async () => {
      const userData = API.getCurrentUser();
      setUser(userData);
      
      // Initialize with current company month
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
      
      // Fetch employees once (they don't change with month)
      if (userData && (userData.role === 'HR' || userData.role === 'ADMIN' || userData.role === 'PM' || userData.is_superuser)) {
        try {
          const employeesList = await API.getEmployees();
          const activeEmployees = employeesList.filter(emp => emp.is_active);
          setEmployees(activeEmployees);
        } catch (error) {
          console.error('Failed to fetch employees:', error);
        }
      } else if (userData) {
        setEmployees([{
          id: userData.id,
          user: userData.id,
          full_name: userData.full_name || userData.username,
          employee_code: userData.employee_code,
          user_email: userData.email
        }]);
      }
      
      // Calculate initial month range
      calculateMonthRange(initYear, initMonth);
      
      // Fetch initial attendance data
      await fetchAttendanceData(initYear, initMonth);
      
      setLoading(false);
    };
    
    initializeComponent();
  }, []);

  // Only refetch attendance when month changes (not full component refresh)
  useEffect(() => {
    if (!loading && user && selectedYear && selectedMonth) {
      calculateMonthRange(selectedYear, selectedMonth);
      fetchAttendanceData(selectedYear, selectedMonth);
    }
  }, [selectedYear, selectedMonth]);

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

  const fetchAttendanceData = async (year, month) => {
    setDataLoading(true);
    try {
      const attendances = await API.getAttendanceByMonth(year, month);
      setAttendanceData(attendances.attendances || []);
    } catch (error) {
      console.error('Failed to fetch attendance data:', error);
    } finally {
      setDataLoading(false);
    }
  };

  const handlePreviousMonth = () => {
    if (dataLoading) return; // Prevent navigation while loading
    if (selectedMonth === 1) {
      setSelectedYear(prev => prev - 1);
      setSelectedMonth(12);
    } else {
      setSelectedMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (dataLoading) return; // Prevent navigation while loading
    if (selectedMonth === 12) {
      setSelectedYear(prev => prev + 1);
      setSelectedMonth(1);
    } else {
      setSelectedMonth(prev => prev + 1);
    }
  };

  const handleCurrentMonth = () => {
    if (dataLoading) return; // Prevent navigation while loading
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

  const getMonthRangeDisplay = () => {
    const startMonth = getMonthName(selectedMonth);
    const endMonth = selectedMonth === 12 ? getMonthName(1) : getMonthName(selectedMonth + 1);
    const endYear = selectedMonth === 12 ? selectedYear + 1 : selectedYear;
    
    // If years are different, show both years
    if (selectedYear !== endYear) {
      return `${startMonth} ${selectedYear} - ${endMonth} ${endYear}`;
    }
    // If same year, show year once at the end
    return `${startMonth} - ${endMonth} ${selectedYear}`;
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

  // Build and download CSV that mirrors the rendered table
  const handleDownloadCSV = () => {
    if (!employees || employees.length === 0 || !dateRange || dateRange.length === 0) return;

    // Helper: CSV escape
    const esc = (v) => {
      const s = String(v ?? '');
      if (/[",\n]/.test(s)) {
        return '"' + s.replace(/"/g, '""') + '"';
      }
      return s;
    };

    const rows = [];

    // Header row 1: Days of week
    const headerDays = ['Employee'];
    for (const d of dateRange) {
      headerDays.push(getDayName(d));
    }
    headerDays.push('Stats');
    rows.push(headerDays);

    // Header row 2: Dates (day of month)
    const headerDates = ['Name / Code'];
    for (const d of dateRange) {
      headerDates.push(formatDate(d));
    }
    headerDates.push('P/A/L');
    rows.push(headerDates);

    // Data rows: one per employee
    for (const employee of employees) {
      const empId = employee.user || employee.id;
      const stats = calculateStats(empId);
      const row = [];

      // Employee label
      const name = employee.full_name || employee.user_email || '';
      const code = employee.employee_code ? ` (${employee.employee_code})` : '';
      row.push(`${name}${code}`);

      // Per-date symbols matching UI logic
      for (const d of dateRange) {
        const attendance = getAttendanceForDate(empId, d);
        const weekend = isWeekend(d);
        const symbol = getAttendanceSymbol(attendance);
        row.push(weekend && !attendance ? 'Off' : symbol);
      }

      // Stats column P/A/L
      row.push(`${stats.present}/${stats.absent}/${stats.leave}`);

      rows.push(row);
    }

    // Convert to CSV string
    const csv = rows.map(r => r.map(esc).join(',')).join('\n');

    // Download
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const rangeLabel = getMonthRangeDisplay().replace(/\s+/g, '_');
    a.href = url;
    a.download = `attendance_${rangeLabel}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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
                    disabled={dataLoading}
                    className={`p-1 rounded transition-colors ${
                      dataLoading 
                        ? 'opacity-50 cursor-not-allowed' 
                        : 'hover:bg-gray-100 cursor-pointer'
                    }`}
                    title="Previous Month"
                  >
                    <ChevronLeft className="w-5 h-5 text-gray-600" />
                  </button>
                  
                  <span className="px-3 font-semibold text-gray-700 min-w-[140px] text-center flex items-center justify-center gap-2">
                    {dataLoading && (
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600"></div>
                    )}
                    {getMonthRangeDisplay()}
                  </span>
                  
                  <button
                    onClick={handleNextMonth}
                    disabled={dataLoading}
                    className={`p-1 rounded transition-colors ${
                      dataLoading 
                        ? 'opacity-50 cursor-not-allowed' 
                        : 'hover:bg-gray-100 cursor-pointer'
                    }`}
                    title="Next Month"
                  >
                    <ChevronRight className="w-5 h-5 text-gray-600" />
                  </button>
                  
                  <div className="w-px h-6 bg-gray-300 mx-1"></div>
                  
                  <button
                    onClick={handleCurrentMonth}
                    disabled={dataLoading}
                    className={`px-3 py-1 text-sm font-medium rounded transition-colors ${
                      dataLoading
                        ? 'text-blue-400 cursor-not-allowed opacity-50'
                        : 'text-blue-600 hover:bg-blue-50 cursor-pointer'
                    }`}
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
              <button
                onClick={handleDownloadCSV}
                disabled={dataLoading || employees.length === 0}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                  dataLoading || employees.length === 0
                    ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                    : 'bg-white text-gray-700 hover:bg-gray-100 shadow'
                }`}
                title="Download attendance as CSV"
              >
                <Download className="w-5 h-5" />
                Download
              </button>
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
          <div className="bg-white rounded-lg shadow overflow-hidden relative">
            {/* Data Loading Overlay */}
            {dataLoading && (
              <div className="absolute inset-0 bg-white/70 backdrop-blur-sm z-30 flex items-center justify-center">
                <div className="flex items-center gap-3 bg-white px-6 py-3 rounded-lg shadow-lg">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                  <span className="text-gray-700 font-medium">Loading attendance data...</span>
                </div>
              </div>
            )}
            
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
                <tbody className="divide-y divide-gray-200 transition-opacity duration-200" style={{ opacity: dataLoading ? 0.5 : 1 }}>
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
                            
                            // Build detailed tooltip
                            let tooltipText = '';
                            if (attendance) {
                              tooltipText = `${attendance.attendance_type} - ${attendance.status}`;
                              if (attendance.check_in_time) {
                                tooltipText += `\nCheck In: ${attendance.check_in_time}`;
                                if (attendance.is_late) {
                                  tooltipText += ` (Late by ${attendance.late_by_minutes} mins)`;
                                }
                              }
                              if (attendance.check_out_time) {
                                tooltipText += `\nCheck Out: ${attendance.check_out_time}`;
                                if (attendance.is_early_leave) {
                                  tooltipText += ` (Early by ${attendance.early_leave_by_minutes} mins)`;
                                }
                              }
                            } else {
                              tooltipText = 'No record';
                            }
                            
                            return (
                              <td 
                                key={dateIdx} 
                                className={`px-2 py-3 text-center border-r border-gray-200 font-bold ${
                                  weekend ? 'bg-gray-50' : colorClass
                                } ${attendance?.is_late ? 'border-l-4 border-l-red-500' : ''}`}
                                title={tooltipText}
                              >
                                <div className="relative">
                                  {weekend && !attendance ? 'Off' : symbol}
                                  {attendance?.is_late && (
                                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full" title="Late"></span>
                                  )}
                                </div>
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
          {/* {isHRAdminOrPM && (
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
          )} */}
        </div>
      </main>
    </div>
  );
}
