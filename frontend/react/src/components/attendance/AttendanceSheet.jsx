import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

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
import Swal from 'sweetalert2';

export default function AttendanceSheet({ manualEntry = false }) {
  const navigate = useNavigate();
  const location = useLocation();

  // If the route includes ?manual=1 (or true), enable manualEntry mode
  const params = new URLSearchParams(location.search);
  const manualParam = params.get('manual');
  const manualEnabled = manualEntry || manualParam === '1' || manualParam === 'true';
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

  // Manual entry state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    employee: '',
    date: '',
    attendance_type: 'Present',
    check_in_time: '',
    check_out_time: '',
    notes: ''
  });
  const [editError, setEditError] = useState('');
  const [editingRecordId, setEditingRecordId] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Initial load - fetch user and employees once
  useEffect(() => {
    let isMounted = true;
    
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
          const employeesData = await API.getEmployees({ page_size: 1000 });
          const employeesList = employeesData.results || employeesData;
          const activeEmployees = employeesList.filter(emp => emp.is_active);
          if (isMounted) {
            setEmployees(activeEmployees);
          }
        } catch (error) {
          console.error('Failed to fetch employees:', error);
        }
      } else if (userData) {
        if (isMounted) {
          setEmployees([{
            id: userData.id,
            user: userData.id,
            full_name: userData.full_name || userData.username,
            employee_code: userData.employee_code,
            user_email: userData.email
          }]);
        }
      }
      
      if (isMounted) {
        // Calculate initial month range
        calculateMonthRange(initYear, initMonth);
        
        // Fetch initial attendance data
        await fetchAttendanceData(initYear, initMonth);
        
        setLoading(false);
        setIsInitialized(true);
      }
    };
    
    initializeComponent();
    
    return () => {
      isMounted = false;
    };
  }, []);

  // Only refetch attendance when month changes (not full component refresh)
  useEffect(() => {
    if (isInitialized && user && selectedYear && selectedMonth) {
      calculateMonthRange(selectedYear, selectedMonth);
      fetchAttendanceData(selectedYear, selectedMonth);
    }
  }, [selectedYear, selectedMonth, isInitialized]);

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
      // Get all attendance records (the new API returns all records)
      const attendances = await API.getAttendances({ _ts: Date.now() });
      const list = Array.isArray(attendances?.results)
        ? attendances.results
        : Array.isArray(attendances)
          ? attendances
          : [];
      // Always spread to ensure a new array reference for React state updates
      setAttendanceData([...list]);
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



  const getAttendanceForDate = (employeeId, date) => {
    // Build local YYYY-MM-DD to avoid timezone shifts
    const pad = (n) => String(n).padStart(2, '0');
    const dateStr = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    return attendanceData.find(att => {
      const attDate = att.date; // backend already provides YYYY-MM-DD
      const attEmployeeId = att.employee?.id || att.employee || att.employee_id;
      return attDate === dateStr && attEmployeeId === employeeId;
    });
  };

  const getAttendanceSymbol = (attendance) => {
    if (!attendance) return '-';
    
    // New system: no status field, just show attendance type
    switch (attendance.attendance_type) {
      case 'Present':
        return 'P';
      case 'Absent':
        return 'A';
      case 'Leave':
        return 'L';
      default:
        return '-';
    }
  };

  const getCellColor = (attendance) => {
    if (!attendance) return 'bg-white';
    
    // New system: no status field, just attendance type
    switch (attendance.attendance_type) {
      case 'Present':
        return 'bg-green-100 text-green-800';
      case 'Absent':
        return 'bg-red-100 text-red-800';
      case 'Leave':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-white';
    }
  };

  const calculateStats = (employeeId) => {
    // Filter attendances for this employee AND within the current month range
    const employeeAttendances = attendanceData.filter(att => {
      const attEmployeeId = att.employee?.id || att.employee || att.employee_id;
      if (attEmployeeId !== employeeId) return false;
      const attDate = new Date(att.date);
      return attDate >= currentMonth.start && attDate <= currentMonth.end;
    });

    const present = employeeAttendances.filter(a => a.attendance_type === 'Present').length;
    const absent = employeeAttendances.filter(a => a.attendance_type === 'Absent').length;
    const leave = employeeAttendances.filter(a => a.attendance_type === 'Leave').length;
    const late = employeeAttendances.filter(a => a.attendance_type === 'Present' && a.is_late).length;

    // Working days in the current visible range (exclude weekends)
    const workingDays = (dateRange || []).reduce((acc, d) => acc + (isWeekend(d) ? 0 : 1), 0);
    const average = workingDays > 0 ? Math.round((present / workingDays) * 100) : 0;

    return { present, absent, leave, late, average, total: employeeAttendances.length };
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

  // Group dates into weeks for the colored WEEK-1..WEEK-N header
  const buildWeekGroups = () => {
    const groups = [];
    let i = 0;
    while (i < dateRange.length) {
      const remaining = dateRange.length - i;
      const span = Math.min(7, remaining);
      groups.push({ span });
      i += span;
    }
    return groups;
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

  // Submit manual entry (create or update)
  const submitManualEntry = async (e) => {
    e.preventDefault();
    setEditError('');
    const payload = {
      employee: editForm.employee,
      date: editForm.date,
      attendance_type: editForm.attendance_type,
      check_in_time: editForm.check_in_time || null,
      check_out_time: editForm.check_out_time || null,
      notes: editForm.notes || ''
    };

    try {
      if (editingRecordId) {
        // Update existing record
        const updated = await API.updateAttendance(editingRecordId, payload);
        Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Attendance updated', showConfirmButton: false, timer: 1500 });
        // Optimistic local update to reflect change immediately
        setAttendanceData(prev => prev.map(att => {
          if (att.id === editingRecordId) {
            return {
              ...att,
              ...(updated || {}),
              employee: updated?.employee ?? att.employee,
              date: updated?.date ?? payload.date,
              attendance_type: updated?.attendance_type ?? payload.attendance_type,
              check_in_time: Object.prototype.hasOwnProperty.call(updated || {}, 'check_in_time') ? updated.check_in_time : payload.check_in_time,
              check_out_time: Object.prototype.hasOwnProperty.call(updated || {}, 'check_out_time') ? updated.check_out_time : payload.check_out_time,
              notes: Object.prototype.hasOwnProperty.call(updated || {}, 'notes') ? updated.notes : payload.notes,
            };
          }
          return att;
        }));
      } else {
        // Create new record
        const created = await API.createAttendance(payload);
        Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Attendance created', showConfirmButton: false, timer: 1500 });
        // Optimistic local insert (replace any existing same employee/date record)
        setAttendanceData(prev => {
          const empId = payload.employee;
          const dateStr = payload.date;
          const filtered = prev.filter(att => {
            const attEmp = att.employee?.id || att.employee || att.employee_id;
            return !(attEmp === empId && att.date === dateStr);
          });
          const newRec = created || {
            id: `temp_${Math.random().toString(36).slice(2)}`,
            ...payload,
          };
          return [...filtered, newRec];
        });
      }

      // Refresh data from server (cache-busted) to confirm state
      await fetchAttendanceData(selectedYear, selectedMonth);
      setShowEditModal(false);
    } catch (err) {
      console.error('Manual entry error:', err);
      const msg = err?.message || (err?.detail && typeof err.detail === 'string' ? err.detail : 'Failed to save attendance');
      setEditError(msg);
    }
  };

  useEffect(() => {
    console.log('AttendanceSheet: showEditModal changed', showEditModal);
  }, [showEditModal]);

  if (loading) {
    return (

          <div className="flex-1 flex items-center justify-center">
            <p className="text-lg text-gray-600">Loading attendance sheet...</p>
          </div>

    );
  }

  return (
    <main >


        <div className="flex-1 overflow-y-auto p-8">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <Calendar className="w-8 h-8 text-blue-600" />
                Attendance Sheet
              </h1>
              {/* Manual mode status banner (helps debug editability) */}
              {manualEnabled && (
                <div className="mt-3 inline-flex items-center px-3 py-1 rounded bg-yellow-50 border border-yellow-200 text-sm text-yellow-800">
                  <strong className="mr-2">Manual mode:</strong>
                  {isHRAdminOrPM ? (
                    <span>ON — you can click cells to edit</span>
                  ) : (
                    <span>ON — but you don't have permission to edit</span>
                  )}
                </div>
              )}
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
              className="flex items-center gap-2 px-4 py-2 bg-[#007bff] text-white rounded-lg hover:bg-[#0044ff] transition-all"
              >
                <Clock className="w-5 h-5" />
                Manage Attendance
              </button>
              {/* {isHRAdminOrPM && (
                <button
                  onClick={() => navigate('/attendance/manage')}
                  className="flex items-center gap-2 px-4 py-2 bg-gradient-to-br from-green-500 to-teal-600 text-white rounded-lg hover:from-green-600 hover:to-teal-700 transition-all"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  Upload CSV
                </button>
              )} */}
              <button
                onClick={handleDownloadCSV}
                disabled={dataLoading || employees.length === 0}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                  dataLoading || employees.length === 0
                  ? 'bg-[#ffb634] text-white cursor-not-allowed'
                  : 'bg-[#ffb634] text-white hover:bg-[#ffb634]/80 shadow'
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
                <span className="px-3 py-1 bg-gray-100 text-gray-800 rounded font-semibold">-</span>
                <span className="text-gray-600">No Record</span>
              </div>
            </div>
          </div>

          {/* Attendance Sheet */}
          <div className="bg-white rounded-lg shadow relative" style={{ maxWidth: '100%', overflow: 'hidden' }}>
            {/* Data Loading Overlay */}
            {dataLoading && (
              <div className="absolute inset-0 bg-white/70 backdrop-blur-sm z-30 flex items-center justify-center">
                <div className="flex items-center gap-3 bg-white px-6 py-3 rounded-lg shadow-lg">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                  <span className="text-gray-700 font-medium">Loading attendance data...</span>
                </div>
              </div>
            )}
            
            <div style={{ overflowX: 'auto', overflowY: 'visible' }}>
              <table className="border-collapse text-sm border border-gray-200" style={{ width: 'max-content', minWidth: '100%', position: 'relative' }}>
                <thead>
                  {/* Colored week band header to match AttendanceManagement */}
                  <tr>
                    <th
                      className="text-left text-base md:text-lg font-extrabold px-4 py-2 text-white border-r border-white/20 min-w-[220px] w-[220px]"
                      style={{ backgroundColor: '#0075f9', position: 'sticky', left: 0, zIndex: 30 }}
                    >
                      Employees
                    </th>
                    {buildWeekGroups().map((g, i) => (
                      <th
                        key={i}
                        colSpan={g.span}
                        className="text-center text-base md:text-lg font-extrabold px-2 py-2 text-white"
                        style={{ backgroundColor: i % 2 === 0 ? '#ffb634' : '#0075f9' }}
                      >
                        {`WEEK-${i + 1}`}
                      </th>
                    ))}
                    <th
                      className="text-center text-base md:text-lg font-bold px-4 py-2 text-white min-w-[256px] w-[256px]"
                      style={{ backgroundColor: '#0075f9', position: 'sticky', right: 0, zIndex: 30, minWidth: '256px', width: '256px' }}
                      colSpan={4}
                    >
                      TOTAL
                    </th>
                  </tr>
                  <tr className="bg-white">
                    <th className="bg-white px-2 py-1.5 text-left text-xs font-semibold text-gray-700 border-r border-gray-200 min-w-[220px] w-[220px]" style={{ position: 'sticky', left: 0, zIndex: 20 }}>
                      Name / Code
                    </th>
                    {dateRange.map((date, idx) => (
                      <th 
                        key={idx} 
                        className={`px-2 py-2 text-center text-xs font-semibold border-r min-w-[56px] ${isWeekend(date) ? 'bg-blue-50 text-blue-700 border-blue-100' : 'bg-gray-50 text-gray-700 border-gray-200'
                        }`}
                      >
                        <div className="flex flex-col items-center leading-4">
                          <span className="text-[10px] uppercase">{getDayName(date)}</span>
                          <span className="text-xs font-bold">{formatDate(date)}</span>
                        </div>
                      </th>
                    ))}
                    <th className="px-4 py-2 text-center text-xs font-semibold text-green-800 border-l-2 border-gray-200 bg-green-50 min-w-[64px] w-[64px]" style={{ position: 'sticky', right: '235px', zIndex: 20, }}>Presents</th>
                    <th className="px-4 py-2 text-center text-xs font-semibold text-red-800 border-l border-gray-200 bg-red-50 min-w-[64px] w-[64px]" style={{ position: 'sticky', right: '150px', zIndex: 20, }}>Absents</th>
                    <th className="px-4 py-2 text-center text-xs font-semibold text-purple-800 border-l border-gray-200 bg-purple-50 min-w-[64px] w-[64px]" style={{ position: 'sticky', right: '85px', zIndex: 20, }}>Lates</th>
                    <th className="px-4 py-2 text-center text-xs font-semibold text-blue-800 border-l border-gray-200 bg-blue-50 min-w-[64px] w-[64px]" style={{ position: 'sticky', right: 0, zIndex: 20, }}>Average</th>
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
                      // Use employee.id directly (Employee model ID, not User ID)
                      const employeeId = employee.id;
                      const stats = calculateStats(employeeId);
                      return (
                        <tr key={employee.id || empIdx} className="hover:bg-gray-50">
                          <td className="bg-white px-4 py-3 border-r border-gray-200" style={{ position: 'sticky', left: 0, zIndex: 10 }}>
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
                            const attendance = getAttendanceForDate(employeeId, date);
                            const symbol = getAttendanceSymbol(attendance);
                            const colorClass = getCellColor(attendance);
                            const weekend = isWeekend(date);
                            
                            // Build detailed tooltip
                            let tooltipText = '';
                            if (attendance) {
                              const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                              tooltipText = `${attendance.attendance_type} on ${dateStr}`;
                              if (attendance.source) {
                                tooltipText += `\nSource: ${attendance.source}`;
                              }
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
                              if (attendance.total_hours_worked) {
                                tooltipText += `\nTotal Hours: ${attendance.total_hours_worked}`;
                              }
                            } else {
                              tooltipText = 'No record';
                            }

                            const handleCellClick = () => {
                              console.log('AttendanceSheet: cell clicked', { employeeId, date, attendance, manualEnabled, isHRAdminOrPM });
                              if (!manualEnabled) return;
                              if (!isHRAdminOrPM) return;
                              // Prepare local YYYY-MM-DD
                              const pad = (n) => String(n).padStart(2, '0');
                              const dateStr = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
                              setEditForm({
                                employee: employeeId,
                                date: dateStr,
                                attendance_type: attendance?.attendance_type || 'Present',
                                check_in_time: attendance?.check_in_time || '',
                                check_out_time: attendance?.check_out_time || '',
                                notes: attendance?.notes || ''
                              });
                              setEditingRecordId(attendance?.id || null);
                              setEditError('');
                              setShowEditModal(true);
                            };

                            return (
                              <td 
                                key={dateIdx} 
                                onClick={handleCellClick}
                                className={`px-2 py-3 text-center border-r border-gray-200 font-bold ${
                                  weekend ? 'bg-gray-50' : colorClass
                                } ${attendance?.is_late ? 'border-l-4 border-l-red-500' : ''} ${manualEnabled && isHRAdminOrPM ? 'cursor-pointer hover:bg-gray-100' : ''}`}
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
                          <td className="px-4 py-3 text-center border-l-2 border-gray-300 text-green-700 bg-green-50 font-semibold text-xs min-w-[64px] w-[64px]" style={{ position: 'sticky', right: '235px', zIndex: 20, }}>{stats.present}</td>
                          <td className="px-4 py-3 text-center border-l border-gray-200 text-red-700 bg-red-50 font-semibold text-xs min-w-[64px] w-[64px]" style={{ position: 'sticky', right: '150px', zIndex: 20, }}>{stats.absent}</td>
                          <td className="px-4 py-3 text-center border-l border-gray-200 text-purple-700 bg-purple-50 font-semibold text-xs min-w-[64px] w-[64px]" style={{ position: 'sticky', right: '85px', zIndex: 20, }}>{stats.late}</td>
                          <td className="px-4 py-3 text-center border-l border-gray-200 text-blue-700 bg-blue-50 font-semibold text-xs min-w-[64px] w-[64px]" style={{ position: 'sticky', right: 0, zIndex: 20, }}>{stats.average}%</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
          {/* Manual entry modal (moved here so it renders when not loading) */}
          {showEditModal && (
            <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
                <div className="p-4 border-b border-gray-200 flex justify-between items-center">
                  <h3 className="text-lg font-semibold">Manual Attendance Entry</h3>
                  <button onClick={() => setShowEditModal(false)} className="text-gray-500 hover:text-gray-700"><XCircle /></button>
                </div>
                <form onSubmit={submitManualEntry} className="p-4 space-y-4">
                  {editError && (
                    <div className="p-2 bg-red-50 text-red-700 border border-red-200 rounded">{editError}</div>
                  )}

                  <div>
                    <label className="text-sm text-gray-700 block mb-1">Employee</label>
                    <select className="w-full border rounded px-3 py-2" value={editForm.employee} onChange={(e) => setEditForm(f => ({ ...f, employee: e.target.value }))} required>
                      <option value="">Select employee</option>
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.id}>{emp.full_name || emp.user_email} {emp.employee_code ? `(${emp.employee_code})` : ''}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-sm text-gray-700 block mb-1">Date</label>
                    <input type="date" className="w-full border rounded px-3 py-2" value={editForm.date} onChange={(e) => setEditForm(f => ({ ...f, date: e.target.value }))} required />
                  </div>

                  <div>
                    <label className="text-sm text-gray-700 block mb-1">Attendance Type</label>
                    <select className="w-full border rounded px-3 py-2" value={editForm.attendance_type} onChange={(e) => setEditForm(f => ({ ...f, attendance_type: e.target.value }))}>
                      <option value="Present">Present</option>
                      <option value="Absent">Absent</option>
                      <option value="Leave">Leave</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-sm text-gray-700 block mb-1">Check In</label>
                      <input type="time" className="w-full border rounded px-3 py-2" value={editForm.check_in_time || ''} onChange={(e) => setEditForm(f => ({ ...f, check_in_time: e.target.value }))} />
                    </div>
                    <div>
                      <label className="text-sm text-gray-700 block mb-1">Check Out</label>
                      <input type="time" className="w-full border rounded px-3 py-2" value={editForm.check_out_time || ''} onChange={(e) => setEditForm(f => ({ ...f, check_out_time: e.target.value }))} />
                    </div>
                  </div>

                  <div>
                    <label className="text-sm text-gray-700 block mb-1">Notes</label>
                    <textarea className="w-full border rounded px-3 py-2" rows={3} value={editForm.notes} onChange={(e) => setEditForm(f => ({ ...f, notes: e.target.value }))} />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setShowEditModal(false)} className="px-4 py-2 border rounded">Cancel</button>
                    <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded">Save</button>
                  </div>
                </form>
              </div>
            </div>
          )}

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
  );
}
