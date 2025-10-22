import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';
import API from '../../api.config';
import { 
  Calendar, 
  Upload,
  Plus,
  Clock,
  AlertCircle,
  Download,
  FileUp,
  FileCheck,
  Check,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import Swal from 'sweetalert2';

export default function AttendanceManagement() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState(null);
  const [attendanceData, setAttendanceData] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  
  // Month navigation state
  const [currentMonth, setCurrentMonth] = useState({ start: null, end: null });
  const [dateRange, setDateRange] = useState([]);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  
  // Modal states
  const [showMarkModal, setShowMarkModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [error, setError] = useState('');
  
  const [markForm, setMarkForm] = useState({
    employee: '',
    // Use local YYYY-MM-DD to avoid timezone rollovers
    date: (() => {
      const d = new Date();
      const pad = n => n.toString().padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    })(),
    attendance_type: 'Present',
    check_in_time: '',
    check_out_time: '',
    notes: ''
  });

  const isHRAdminOrPM = user?.role === 'HR' || user?.role === 'ADMIN' || user?.role === 'PM' || user?.is_superuser;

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
      
      await fetchData();
      calculateMonthRange(initYear, initMonth);
      setLoading(false);
    };
    
    initializeComponent();
  }, []);

  useEffect(() => {
    if (!loading && user && selectedYear && selectedMonth) {
      calculateMonthRange(selectedYear, selectedMonth);
      fetchAttendanceData();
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
    const current = new Date(startDate);
    while (current <= endDate) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    setDateRange(dates);
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [employeesData, attendancesData] = await Promise.all([
        API.getEmployees(),
        API.getAttendances()
      ]);
      
      const activeEmployees = employeesData.filter(emp => emp.is_active);
      setEmployees(activeEmployees);
      setAttendanceData(attendancesData || []);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to load data',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchAttendanceData = async () => {
    setDataLoading(true);
    try {
      const attendances = await API.getAttendances();
      setAttendanceData(attendances || []);
    } catch (error) {
      console.error('Failed to fetch attendance data:', error);
    } finally {
      setDataLoading(false);
    }
  };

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
  // date is a JS Date object, but attendanceData uses 'YYYY-MM-DD' strings
  const dateStr = date.toISOString().split('T')[0];
  // Instead of using toISOString, get the date string in local time:
  // But better: format the JS Date object to 'YYYY-MM-DD' in local time
  const pad = n => n.toString().padStart(2, '0');
  const localDateStr = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return attendanceData.find(att => {
    const attDate = att.date; // already 'YYYY-MM-DD'
    const attEmployeeId = typeof att.employee === 'object' 
      ? (att.employee?.id || att.employee_id)
      : (att.employee || att.employee_id);
    return attDate === localDateStr && attEmployeeId === employeeId;
  });
};

  const getAttendanceSymbol = (attendance) => {
    if (!attendance) return '-';
    switch (attendance.attendance_type) {
      case 'Present': return 'P';
      case 'Absent': return 'A';
      case 'Leave': return 'L';
      default: return '-';
    }
  };

  const getCellColor = (attendance) => {
    if (!attendance) return 'bg-white';
    switch (attendance.attendance_type) {
      case 'Present': return 'bg-green-100 text-green-800';
      case 'Absent': return 'bg-red-100 text-red-800';
      case 'Leave': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-white';
    }
  };

  const calculateStats = (employeeId) => {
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

    // Working days in the current range (exclude weekends)
    const workingDays = (dateRange || []).reduce((acc, d) => acc + (isWeekend(d) ? 0 : 1), 0);
    const average = workingDays > 0 ? Math.round((present / workingDays) * 100) : 0;

    return { present, absent, leave, late, average, total: employeeAttendances.length };
  };

  const formatDate = (date) => date.getDate();
  const getDayName = (date) => date.toLocaleDateString('en-US', { weekday: 'short' });
  const isWeekend = (date) => {
    const day = date.getDay();
    return day === 0 || day === 6;
  };

  const getInitials = (nameOrEmail) => {
    const src = (nameOrEmail || '').trim();
    if (!src) return '?';
    const parts = src.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  };

  const getAvatarUrl = (emp) => {
    return (
      emp?.profile_image ||
      emp?.profile_photo ||
      emp?.avatar ||
      emp?.photo ||
      emp?.passport_photo ||
      emp?.passport_photo_url ||
      ''
    );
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

  const handleDownloadCSV = () => {
    if (!employees || employees.length === 0 || !dateRange || dateRange.length === 0) return;

    const esc = (v) => {
      const s = String(v ?? '');
      if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
      return s;
    };

    const rows = [];
    const headerDays = ['Employee'];
    for (const d of dateRange) headerDays.push(getDayName(d));
    headerDays.push('Stats');
    rows.push(headerDays);

    const headerDates = ['Name / Code'];
    for (const d of dateRange) headerDates.push(formatDate(d));
    headerDates.push('P/A/L');
    rows.push(headerDates);

    for (const employee of employees) {
      const empId = employee.id;
      const stats = calculateStats(empId);
      const row = [];

      const name = employee.full_name || employee.user_email || '';
      const code = employee.employee_code ? ` (${employee.employee_code})` : '';
      row.push(`${name}${code}`);

      for (const d of dateRange) {
        const attendance = getAttendanceForDate(empId, d);
        const weekend = isWeekend(d);
        const symbol = getAttendanceSymbol(attendance);
        row.push(weekend && !attendance ? 'Off' : symbol);
      }

      row.push(`${stats.present}/${stats.absent}/${stats.leave}`);
      rows.push(row);
    }

    const csv = rows.map(r => r.map(esc).join(',')).join('\n');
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

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.name.endsWith('.csv')) {
        Swal.fire({
          icon: 'error',
          title: 'Invalid File',
          text: 'Please upload a CSV file',
        });
        return;
      }
      setSelectedFile(file);
      setUploadResult(null);
    }
  };

  const handleUploadCSV = async () => {
    if (!selectedFile) {
      Swal.fire({
        icon: 'warning',
        title: 'No File Selected',
        text: 'Please select a CSV file to upload',
      });
      return;
    }

    setUploading(true);
    setUploadResult(null);

    try {
      const result = await API.uploadAttendanceCSV(selectedFile);
      setUploadResult(result);
      
      if (result.status === 'Success') {
        Swal.fire({
          icon: 'success',
          title: 'Upload Successful!',
          html: `
            <div class="text-left">
              <p><strong>Total Records:</strong> ${result.total_records}</p>
              <p class="text-green-600"><strong>Successful:</strong> ${result.successful}</p>
              <p class="text-red-600"><strong>Failed:</strong> ${result.failed}</p>
            </div>
          `,
          confirmButtonText: 'OK'
        });
        
        fetchData();
        setTimeout(() => {
          setShowUploadModal(false);
          setSelectedFile(null);
          setUploadResult(null);
        }, 2000);
      }
    } catch (error) {
      console.error('Upload error:', error);
      Swal.fire({
        icon: 'error',
        title: 'Upload Failed',
        text: error.message || 'Failed to upload CSV file',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadSample = async () => {
    try {
      const response = await API.downloadSampleCSV();
      const blob = new Blob([response], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'attendance_sample.csv';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Download error:', error);
      Swal.fire({
        icon: 'error',
        title: 'Download Failed',
        text: 'Failed to download sample CSV',
      });
    }
  };

  const handleMarkAttendance = async (e) => {
    e.preventDefault();
    setError('');
    try {
      // Normalize date to local YYYY-MM-DD
      const pad = n => n.toString().padStart(2, '0');
      let dateStr = markForm.date;
      // If it's a Date object, format it
      if (dateStr instanceof Date) {
        dateStr = `${dateStr.getFullYear()}-${pad(dateStr.getMonth() + 1)}-${pad(dateStr.getDate())}`;
      } else if (typeof dateStr === 'string' && dateStr.includes('T')) {
        const dt = new Date(dateStr);
        dateStr = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
      }

      const payload = { ...markForm, date: dateStr };

      // Check if an attendance already exists for this employee+date
      const empId = Number(markForm.employee);
      const existing = getAttendanceForDate(empId, new Date(dateStr));

      if (existing && existing.id) {
        // Update existing record
        await API.updateAttendance(existing.id, payload);

        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: 'Attendance updated successfully',
          showConfirmButton: false,
          timer: 2000,
          timerProgressBar: true,
        });
      } else {
        // Create new record
        await API.createAttendance(payload);

        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: 'Attendance marked successfully',
          showConfirmButton: false,
          timer: 2000,
          timerProgressBar: true,
        });
      }

      setShowMarkModal(false);
      resetMarkForm();
      fetchData();
    } catch (error) {
      console.error('Mark attendance error:', error);
      setError(error.message || 'Failed to mark attendance');
    }
  };

  const resetMarkForm = () => {
    const d = new Date();
    const pad = n => n.toString().padStart(2, '0');
    setMarkForm({
      employee: '',
      date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      attendance_type: 'Present',
      check_in_time: '',
      check_out_time: '',
      notes: ''
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex bg-gray-100">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
        <main className="flex-1 flex flex-col">
          <NavBar
            onMenuToggle={() => setCollapsed(!collapsed)}
            collapsed={collapsed}
            user={user}
            onLogout={handleLogout}
          />
          <div className="flex-1 flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="h-screen flex bg-gray-100 overflow-hidden">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      <main className="flex-1 flex flex-col overflow-hidden">
        <NavBar
          onMenuToggle={() => setCollapsed(!collapsed)}
          collapsed={collapsed}
          user={user}
          onLogout={handleLogout}
        />

        <div className="flex-1 overflow-y-auto p-8">
          {/* Header */}
          <div className="flex justify-between items-start mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <Calendar className="w-8 h-8 text-blue-600" />
                Attendance Management
              </h1>
              <div className="mt-2" />
            </div>
            
            <div className="flex gap-3">
              {isHRAdminOrPM && (
                <>
                  <button
                    onClick={() => setShowUploadModal(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-[#0071ef] text-white rounded-lg transition-all shadow-lg"
                  >
                    <Upload className="w-5 h-5" />
                    Upload CSV
                  </button>
                  <button
                    onClick={() => navigate('/attendance/sheet?manual=1')}
                    className="flex items-center gap-2 px-4 py-2 bg-[#ffb749] text-white rounded-lg  transition-all shadow-lg"
                  >
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full border-2 border-white bg-transparent">
                    <Plus className="w-5 h-5" />
                    </span>


                    Manual Entry
                  </button>
                  <button
                    onClick={() => navigate('/attendance/working-hours')}
                    className="flex items-center gap-2 px-4 py-2  text-white rounded-lg bg-[#0071ef] transition-all shadow-lg"
                  >
                    <Clock className="w-5 h-5" />
                    Working Hours
                  </button>
                </>
              )}
              <button
                onClick={handleDownloadCSV}
                disabled={dataLoading || employees.length === 0}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                  dataLoading || employees.length === 0
                  ? 'bg-[#ffb749] text-white cursor-not-allowed'
                  : 'bg-[#ffb749] text-white  shadow'
                }`}
              >
                <Download className="w-5 h-5" />
                Download
              </button>
            </div>
          </div>

          {/* Info Banner */}
          <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-6 rounded-lg">
            <div className="flex items-start">
              <AlertCircle className="w-5 h-5 text-blue-500 mt-0.5 mr-3 flex-shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-blue-800 mb-1">Biometric Attendance System</h3>
                <p className="text-sm text-blue-700">
                  Upload CSV from biometric machine or manually add attendance. System automatically calculates late/early status based on working hours templates.
                </p>
              </div>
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
            {dataLoading && (
              <div className="absolute inset-0 bg-white/70 backdrop-blur-sm z-30 flex items-center justify-center">
                <div className="flex items-center gap-3 bg-white px-6 py-3 rounded-lg shadow-lg">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                  <span className="text-gray-700 font-medium">Loading attendance data...</span>
                </div>
              </div>
            )}
            
            <div style={{ overflowX: 'auto', overflowY: 'visible', position: 'sticky' }}>
              <table className="border-collapse text-sm border border-gray-200" style={{ position: 'relative', width: 'max-content', minWidth: '100%' }}>
                <thead>
                  {/* Colored week band header */}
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
                      className="text-center text-base md:text-lg font-bold px-4 py-2 text-white"
                      style={{ backgroundColor: '#0075f9', position: 'sticky', right: 0, zIndex: 30 }}
                      colSpan={4}
                    >
                      TOTAL
                    </th>
                  </tr>
                  <tr className="bg-white">
                    <th className="bg-white px-2 py-1.5 text-left text-xs font-semibold text-gray-700 border-r border-gray-200 min-w-[220px] w-[220px]" style={{ position: 'sticky', left: 0, zIndex: 20 }}>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={handlePreviousMonth}
                          disabled={dataLoading}
                          className={`p-1 rounded transition-colors ${dataLoading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100 cursor-pointer'}`}
                          title="Previous"
                        >
                          <ChevronLeft className="w-4 h-4 text-gray-600" />
                        </button>
                        <span className="px-2 font-semibold text-gray-700 whitespace-nowrap">
                          {getMonthRangeDisplay()}
                        </span>
                        <button
                          onClick={handleNextMonth}
                          disabled={dataLoading}
                          className={`p-1 rounded transition-colors ${dataLoading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100 cursor-pointer'}`}
                          title="Next"
                        >
                          <ChevronRight className="w-4 h-4 text-gray-600" />
                        </button>
                        <button
                          onClick={handleCurrentMonth}
                          disabled={dataLoading}
                          className={`ml-1 px-2 py-0.5 text-[11px] font-medium rounded ${dataLoading ? 'text-blue-400 cursor-not-allowed opacity-50' : 'text-blue-600 hover:bg-blue-50 cursor-pointer'}`}
                        >
                          Today
                        </button>
                      </div>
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
                    <th className="px-4 py-2 text-center text-xs font-semibold text-green-800 border-l-2 border-gray-200 bg-green-50" style={{ position: 'sticky', right: '235px', zIndex: 20 }}>Presents</th>
                    <th className="px-4 py-2 text-center text-xs font-semibold text-red-800 border-l border-gray-200 bg-red-50" style={{ position: 'sticky', right: '150px', zIndex: 20 }}>Absents</th>
                    <th className="px-4 py-2 text-center text-xs font-semibold text-purple-800 border-l border-gray-200 bg-purple-50 bg-white" style={{
                      position: 'sticky', right: '85px', zIndex: 20
                    }}>Lates </th>
                    <th className="px-4 py-2 text-center text-xs font-semibold text-blue-800 border-l border-gray-200 bg-blue-50" style={{ position: 'sticky', right: '1px', zIndex: 20 }}>Average</th>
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
                      const employeeId = employee.id;
                      const stats = calculateStats(employeeId);
                      return (
                        <tr key={employee.id || empIdx} className="hover:bg-gray-50">
                          <td className="bg-white px-4 py-3 border-r border-gray-200 min-w-[220px] w-[220px]" style={{ position: 'sticky', left: 0, zIndex: 10 }}>
                            <div className="flex items-center gap-3">
                              {getAvatarUrl(employee) ? (
                                <img
                                  src={getAvatarUrl(employee)}
                                  alt={employee.full_name || 'Profile'}
                                  className="w-8 h-8 rounded-full object-cover border"
                                />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-semibold border">
                                  {getInitials(employee.full_name || employee.user_email)}
                                </div>
                              )}
                              <div className="leading-tight">
                                <p className="font-medium text-gray-800 text-xs">{employee.full_name || employee.user_email}</p>
                                {employee.employee_code && (
                                  <p className="text-[11px] text-gray-500">ID: {employee.employee_code}</p>
                                )}
                              </div>
                            </div>
                          </td>
                          {dateRange.map((date, dateIdx) => {
                            const attendance = getAttendanceForDate(employeeId, date);
                            const symbol = getAttendanceSymbol(attendance);
                            const colorClass = getCellColor(attendance);
                            const weekend = isWeekend(date);
                            
                            let tooltipText = '';
                            if (attendance) {
                              const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                              tooltipText = `${attendance.attendance_type} on ${dateStr}`;
                              if (attendance.source) tooltipText += `\nSource: ${attendance.source}`;
                              if (attendance.check_in_time) {
                                tooltipText += `\nCheck In: ${attendance.check_in_time}`;
                                if (attendance.is_late) tooltipText += ` (Late by ${attendance.late_by_minutes} mins)`;
                              }
                              if (attendance.check_out_time) {
                                tooltipText += `\nCheck Out: ${attendance.check_out_time}`;
                                if (attendance.is_early_leave) tooltipText += ` (Early by ${attendance.early_leave_by_minutes} mins)`;
                              }
                              if (attendance.total_hours_worked) tooltipText += `\nTotal Hours: ${attendance.total_hours_worked}`;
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
                                <div className="relative flex items-center justify-center">
                                  {weekend && !attendance ? (
                                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-blue-200 text-blue-700">
                                      <Calendar className="w-4 h-4" />
                                    </span>
                                  ) : (
                                    symbol
                                  )}
                                  {attendance?.is_late && (
                                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full" title="Late"></span>
                                  )}
                                </div>
                              </td>
                            );
                          })}
                          <td className="px-4 py-3 text-center border-l-2 border-gray-300 text-green-700 bg-green-50 font-semibold text-xs" style={{ position: 'sticky', right: '235px', zIndex: 10 }}>{stats.present}</td>
                          <td className="px-4 py-3 text-center border-l border-gray-200 text-red-700 bg-red-50 font-semibold text-xs" style={{ position: 'sticky', right: '150px', zIndex: 10 }}>{stats.absent}</td>
                          <td className="px-4 py-3 text-center border-l border-gray-200 text-purple-700 bg-purple-50 font-semibold text-xs" style={{ position: 'sticky', right: '85px', zIndex: 10 }}>{stats.late}</td>
                          <td className="px-4 py-3 text-center border-l border-gray-200 text-blue-700 bg-blue-50 font-semibold text-xs" style={{ position: 'sticky', right: 0, zIndex: 10 }}>{stats.average}%</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Upload CSV Modal */}
        {showUploadModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-200">
                <h3 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                  <Upload className="w-6 h-6 text-blue-600" />
                  Upload Biometric CSV
                </h3>
                <p className="text-gray-600 mt-1">Upload attendance data from your biometric machine</p>
              </div>

              <div className="p-6">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-blue-800 mb-1">Need a sample CSV?</h4>
                      <p className="text-sm text-blue-700">Download a sample CSV file to see the required format</p>
                    </div>
                    <button
                      onClick={handleDownloadSample}
                      className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      Download
                    </button>
                  </div>
                </div>

                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Select CSV File</label>
                  <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-blue-500 transition-colors">
                    <div className="space-y-1 text-center">
                      <FileUp className="mx-auto h-12 w-12 text-gray-400" />
                      <div className="flex text-sm text-gray-600">
                        <label className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500">
                          <span>Upload a file</span>
                          <input type="file" accept=".csv" onChange={handleFileSelect} className="sr-only" />
                        </label>
                        <p className="pl-1">or drag and drop</p>
                      </div>
                      <p className="text-xs text-gray-500">CSV files only</p>
                      {selectedFile && (
                        <div className="mt-4 flex items-center justify-center gap-2 text-sm text-green-600">
                          <FileCheck className="w-4 h-4" />
                          <span>{selectedFile.name}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {uploadResult && (
                  <div className={`rounded-lg p-4 mb-6 ${
                    uploadResult.status === 'Success' ? 'bg-green-50 border border-green-200' :
                    uploadResult.status === 'Partial' ? 'bg-yellow-50 border border-yellow-200' :
                    'bg-red-50 border border-red-200'
                  }`}>
                    <h4 className={`text-sm font-semibold mb-2 ${
                      uploadResult.status === 'Success' ? 'text-green-800' :
                      uploadResult.status === 'Partial' ? 'text-yellow-800' :
                      'text-red-800'
                    }`}>
                      Upload {uploadResult.status}
                    </h4>
                    <div className="text-sm space-y-1">
                      <p><strong>Total Records:</strong> {uploadResult.total_records}</p>
                      <p className="text-green-600"><strong>Successful:</strong> {uploadResult.successful}</p>
                      <p className="text-red-600"><strong>Failed:</strong> {uploadResult.failed}</p>
                    </div>
                    
                    {uploadResult.errors && uploadResult.errors.length > 0 && (
                      <div className="mt-3">
                        <p className="text-sm font-semibold mb-2">Errors:</p>
                        <div className="max-h-40 overflow-y-auto text-xs bg-white rounded p-2 border">
                          {uploadResult.errors.map((err, idx) => (
                            <div key={idx} className="mb-1 text-red-700">
                              <strong>Row {err.row}:</strong> {err.error}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-gray-800 mb-2">Expected CSV Format:</h4>
                  <pre className="text-xs bg-white rounded p-3 overflow-x-auto border border-gray-200">
User ID,Name,Date,First,Last,VerifyMode
22,John Doe,12-10-25,09:15:00,17:30:00,FP
4,Jane Smith,12-10-25,08:50:00,,FP</pre>
                  <ul className="mt-3 text-xs text-gray-600 space-y-1">
                    <li>• <strong>User ID:</strong> Employee ID from biometric machine</li>
                    <li>• <strong>Date:</strong> DD-MM-YY format</li>
                    <li>• <strong>First:</strong> Check-in time (HH:MM:SS)</li>
                    <li>• <strong>Last:</strong> Check-out time (optional)</li>
                  </ul>
                </div>
              </div>

              <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
                <button
                  onClick={() => {
                    setShowUploadModal(false);
                    setSelectedFile(null);
                    setUploadResult(null);
                  }}
                  disabled={uploading}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUploadCSV}
                  disabled={!selectedFile || uploading}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {uploading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      Upload CSV
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Manual Entry Modal */}
        {/* {showMarkModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
              <div className="p-6 border-b border-gray-200">
                <h3 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                  <Clock className="w-6 h-6 text-blue-600" />
                  Manual Attendance Entry
                </h3>
              </div>

              <form onSubmit={handleMarkAttendance} className="p-6">
                {error && (
                  <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded-lg text-sm">
                    {error}
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Employee *</label>
                    <select
                      value={markForm.employee}
                      onChange={(e) => setMarkForm({ ...markForm, employee: e.target.value })}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Select Employee</option>
                      {employees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.full_name || emp.user_email} - {emp.employee_code}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Date *</label>
                    <input
                      type="date"
                      value={markForm.date}
                      onChange={(e) => setMarkForm({ ...markForm, date: e.target.value })}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Attendance Type *</label>
                    <select
                      value={markForm.attendance_type}
                      onChange={(e) => setMarkForm({ ...markForm, attendance_type: e.target.value })}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="Present">Present</option>
                      <option value="Absent">Absent</option>
                      <option value="Leave">Leave</option>
                    </select>
                  </div>

                  {markForm.attendance_type === 'Present' && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Check-In Time</label>
                        <input
                          type="time"
                          value={markForm.check_in_time}
                          onChange={(e) => setMarkForm({ ...markForm, check_in_time: e.target.value })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Check-Out Time (Optional)</label>
                        <input
                          type="time"
                          value={markForm.check_out_time}
                          onChange={(e) => setMarkForm({ ...markForm, check_out_time: e.target.value })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Notes (Optional)</label>
                    <textarea
                      value={markForm.notes}
                      onChange={(e) => setMarkForm({ ...markForm, notes: e.target.value })}
                      rows={3}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Add any additional notes..."
                    />
                  </div>
                </div>

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowMarkModal(false);
                      resetMarkForm();
                      setError('');
                    }}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                  >
                    <Check className="w-4 h-4" />
                    Mark Attendance
                  </button>
                </div>
              </form>
            </div>
          </div>
        )} */}
      </main>
    </div>
  );
}
