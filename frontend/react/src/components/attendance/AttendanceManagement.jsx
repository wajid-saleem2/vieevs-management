import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';
import API from '../../api.config';
import { 
  Calendar, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  Plus,
  Eye,
  Edit,
  Trash2,
  Check,
  X,
  CalendarDays
} from 'lucide-react';
import Swal from 'sweetalert2';

export default function AttendanceManagement() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState(null);
  const [attendances, setAttendances] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [workingHours, setWorkingHours] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [filterDate, setFilterDate] = useState('Today'); // Changed default to 'week' to show more records including pending
  const [customDateFrom, setCustomDateFrom] = useState('');
  const [customDateTo, setCustomDateTo] = useState('');
  const [showMarkModal, setShowMarkModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedAttendance, setSelectedAttendance] = useState(null);
  const [error, setError] = useState('');
  
  const [markForm, setMarkForm] = useState({
    attendance_type: 'Present',
    notes: ''
  });

  const [rejectReason, setRejectReason] = useState('');

  const isHRAdminOrPM = user?.role === 'HR' || user?.role === 'ADMIN' || user?.role === 'PM' || user?.is_superuser;

  useEffect(() => {
    const userData = API.getCurrentUser();
    setUser(userData);
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [attendancesData, statsData, workingHoursData] = await Promise.all([
        API.getAttendances(),
        API.getAttendanceStatistics(),
        API.getWorkingHours()
      ]);
      
      // Get all attendances (not just current user's)
      setAttendances(attendancesData);
      setStatistics(statsData);
      setWorkingHours(workingHoursData);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      setError('Failed to load attendance data');
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to load attendance data',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } finally {
      setLoading(false);
    }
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

  const handleMarkAttendance = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const res = await API.createAttendance(markForm);
      setShowMarkModal(false);
      resetMarkForm();
      await fetchData();
      const successMsg = (res && (res.message || res.detail)) || 'Attendance marked successfully! Waiting for approval.';
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: successMsg,
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (error) {
      console.error('Failed to mark attendance:', error);
      setError(error.message || 'Failed to mark attendance');
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to mark attendance',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    }
  };

  const handleApprove = async (id) => {
    const result = await Swal.fire({
      title: 'Approve attendance?',
      text: 'Are you sure you want to approve this attendance?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, approve',
    });
    if (!result.isConfirmed) return;

    try {
      const res = await API.approveAttendance(id);
      await fetchData();
      const successMsg = (res && (res.message || res.detail)) || 'Attendance approved successfully!';
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: successMsg,
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (error) {
      console.error('Failed to approve attendance:', error);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to approve attendance',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'warning',
        title: 'Please provide a rejection reason',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
      return;
    }

    try {
      const res = await API.rejectAttendance(selectedAttendance.id, rejectReason);
      setShowRejectModal(false);
      setSelectedAttendance(null);
      setRejectReason('');
      await fetchData();
      const successMsg = (res && (res.message || res.detail)) || 'Attendance rejected!';
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: successMsg,
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (error) {
      console.error('Failed to reject attendance:', error);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to reject attendance',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: 'Delete attendance?',
      text: 'Are you sure you want to delete this attendance record?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, delete',
    });
    if (!result.isConfirmed) return;

    try {
      const res = await API.deleteAttendance(id);
      setAttendances(prev => prev.filter(a => a.id !== id));
      const successMsg = (res && (res.message || res.detail)) || 'Attendance deleted successfully!';
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: successMsg,
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (error) {
      console.error('Failed to delete attendance:', error);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to delete attendance',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    }
  };

  const resetMarkForm = () => {
    setMarkForm({
      attendance_type: 'Present',
      notes: ''
    });
  };

  const statusColors = {
    'Pending': 'bg-yellow-100 text-yellow-700',
    'Approved': 'bg-green-100 text-green-700',
    'Rejected': 'bg-red-100 text-red-700'
  };

  const statusIcons = {
    'Pending': AlertCircle,
    'Approved': CheckCircle2,
    'Rejected': XCircle
  };

  const typeColors = {
    'Present': 'bg-blue-100 text-blue-700',
    'Absent': 'bg-red-100 text-red-700',
    'Half Day': 'bg-orange-100 text-orange-700',
    'Work From Home': 'bg-purple-100 text-purple-700',
    'Leave': 'bg-gray-100 text-gray-700'
  };

  const filteredAttendances = attendances.filter(att => {
    // Status filter
    const matchesStatus = filterStatus === 'all' || att.status === filterStatus;
    
    // Type filter
    const matchesType = filterType === 'all' || att.attendance_type === filterType;
    
    // Date filter
    let matchesDate = true;
    const attDate = new Date(att.date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (filterDate === 'today') {
      const attDateOnly = new Date(attDate);
      attDateOnly.setHours(0, 0, 0, 0);
      matchesDate = attDateOnly.getTime() === today.getTime();
    } else if (filterDate === 'week') {
      const weekAgo = new Date(today);
      weekAgo.setDate(today.getDate() - 7);
      matchesDate = attDate >= weekAgo && attDate <= today;
    } else if (filterDate === 'month') {
      const monthAgo = new Date(today);
      monthAgo.setMonth(today.getMonth() - 1);
      matchesDate = attDate >= monthAgo && attDate <= today;
    } else if (filterDate === 'custom' && customDateFrom && customDateTo) {
      const fromDate = new Date(customDateFrom);
      const toDate = new Date(customDateTo);
      toDate.setHours(23, 59, 59, 999);
      matchesDate = attDate >= fromDate && attDate <= toDate;
    }
    
    // Role-based filter - only if user is loaded
    let matchesRole = true;
    if (user && !isHRAdminOrPM) {
      // Regular employees see only their own attendance
      const attEmployeeId = att.employee?.id || att.employee;
      matchesRole = attEmployeeId === user.id;
    }
    
    return matchesStatus && matchesType && matchesDate && matchesRole;
  });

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
            <p className="text-lg text-gray-600">Loading attendance...</p>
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
                Attendance Management
              </h1>
              <p className="text-gray-600 mt-1">
                Company Month: {statistics?.month_range?.start} to {statistics?.month_range?.end}
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => navigate('/attendance')}
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Calendar className="w-5 h-5" />
                View Sheet
              </button>
              <button
                onClick={() => setShowMarkModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-br from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all"
              >
                <Plus className="w-5 h-5" />
                Mark Attendance
              </button>
            </div>
          </div>

          {/* Statistics Cards */}
          {statistics && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
              <div className="bg-white rounded-lg shadow p-4">
                <div className="flex items-center gap-3">
                  <CalendarDays className="w-8 h-8 text-blue-500" />
                  <div>
                    <p className="text-sm text-gray-600">Total</p>
                    <p className="text-2xl font-bold text-gray-800">{statistics.total}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-4">
                <div className="flex items-center gap-3">
                  <AlertCircle className="w-8 h-8 text-yellow-500" />
                  <div>
                    <p className="text-sm text-gray-600">Pending</p>
                    <p className="text-2xl font-bold text-gray-800">{statistics.pending}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-4">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-8 h-8 text-green-500" />
                  <div>
                    <p className="text-sm text-gray-600">Approved</p>
                    <p className="text-2xl font-bold text-gray-800">{statistics.approved}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-4">
                <div className="flex items-center gap-3">
                  <XCircle className="w-8 h-8 text-red-500" />
                  <div>
                    <p className="text-sm text-gray-600">Rejected</p>
                    <p className="text-2xl font-bold text-gray-800">{statistics.rejected}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-4">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-8 h-8 text-blue-500" />
                  <div>
                    <p className="text-sm text-gray-600">Present Days</p>
                    <p className="text-2xl font-bold text-gray-800">{statistics.by_type?.present || 0}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Quick Filter Buttons */}
          {isHRAdminOrPM && (
            <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-lg p-4 mb-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-yellow-600" />
                  <span className="font-medium text-gray-800">Quick Actions:</span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setFilterStatus('Pending');
                      setFilterDate('all');
                    }}
                    className={`px-4 py-2 rounded-lg transition-all ${
                      filterStatus === 'Pending'
                        ? 'bg-yellow-500 text-white shadow-md'
                        : 'bg-white text-gray-700 hover:bg-yellow-100 border border-yellow-300'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" />
                      Show Pending ({statistics?.pending || 0})
                    </span>
                  </button>
                  <button
                    onClick={() => {
                      setFilterStatus('all');
                      setFilterDate('today');
                    }}
                    className="px-4 py-2 bg-white text-gray-700 hover:bg-blue-50 border border-gray-300 rounded-lg transition-all"
                  >
                    Today's Records
                  </button>
                  <button
                    onClick={() => {
                      setFilterStatus('all');
                      setFilterDate('week');
                    }}
                    className="px-4 py-2 bg-white text-gray-700 hover:bg-blue-50 border border-gray-300 rounded-lg transition-all"
                  >
                    This Week
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="bg-white rounded-lg shadow p-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Date</label>
                <select
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="today">Today</option>
                  <option value="week">Last 7 Days</option>
                  <option value="month">Last 30 Days</option>
                  <option value="custom">Custom Range</option>
                  <option value="all">All Time</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Status</label>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Status</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Type</label>
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Types</option>
                  <option value="Present">Present</option>
                  <option value="Absent">Absent</option>
                  <option value="Half Day">Half Day</option>
                  <option value="Work From Home">Work From Home</option>
                  <option value="Leave">Leave</option>
                </select>
              </div>
            </div>

            {/* Custom Date Range */}
            {filterDate === 'custom' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-200">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">From Date</label>
                  <input
                    type="date"
                    value={customDateFrom}
                    onChange={(e) => setCustomDateFrom(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">To Date</label>
                  <input
                    type="date"
                    value={customDateTo}
                    onChange={(e) => setCustomDateTo(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            )}

            {/* Filter Summary */}
            <div className="mt-4 pt-4 border-t border-gray-200">
              <p className="text-sm text-gray-600">
                Showing <span className="font-semibold text-gray-800">{filteredAttendances.length}</span> of <span className="font-semibold text-gray-800">{attendances.length}</span> records
              </p>
            </div>
          </div>

          {/* Attendance Table */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-br from-blue-500 to-purple-600">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Date</th>
                    {isHRAdminOrPM && (
                      <th className="px-6 py-3 text-left text-sm font-semibold text-white">Employee</th>
                    )}
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Type</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Check In</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Check Out</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Status</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Notes</th>
                    <th className="px-6 py-3 text-center text-sm font-semibold text-white">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredAttendances.length === 0 ? (
                    <tr>
                      <td colSpan={isHRAdminOrPM ? 8 : 7} className="px-6 py-12 text-center">
                        <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-gray-500">No attendance records found</p>
                      </td>
                    </tr>
                  ) : (
                    filteredAttendances.map((att) => {
                      const StatusIcon = statusIcons[att.status];
                      return (
                        <tr key={att.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4">
                            <p className="text-sm font-medium text-gray-800">
                              {new Date(att.date).toLocaleDateString()}
                            </p>
                          </td>
                          {isHRAdminOrPM && (
                            <td className="px-6 py-4">
                              <div>
                                <p className="text-sm font-medium text-gray-800">
                                  {att.employee_name || att.employee?.username}
                                </p>
                                {att.employee_code && (
                                  <p className="text-xs text-gray-500">Code: {att.employee_code}</p>
                                )}
                              </div>
                            </td>
                          )}
                          <td className="px-6 py-4">
                            <span className={`px-3 py-1 text-xs font-medium rounded-full ${typeColors[att.attendance_type]}`}>
                              {att.attendance_type}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="space-y-1">
                              <p className="text-sm text-gray-800 font-medium">{att.check_in_time || '-'}</p>
                              {att.working_hours_info && att.check_in_time && (
                                <p className="text-xs text-gray-500">
                                  Expected: {att.working_hours_info.start_time}
                                </p>
                              )}
                              {att.is_late && (
                                <p className="text-xs text-red-600 font-medium flex items-center gap-1">
                                  <AlertCircle className="w-3 h-3" />
                                  Late by {att.late_by_minutes} mins
                                </p>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="space-y-1">
                              <p className="text-sm text-gray-800 font-medium">{att.check_out_time || '-'}</p>
                              {att.working_hours_info && att.check_out_time && (
                                <p className="text-xs text-gray-500">
                                  Expected: {att.working_hours_info.end_time}
                                  {att.working_hours_info.is_overnight_shift && ' (Next Day)'}
                                </p>
                              )}
                              {att.is_early_leave && (
                                <p className="text-xs text-orange-600 font-medium flex items-center gap-1">
                                  <AlertCircle className="w-3 h-3" />
                                  Early by {att.early_leave_by_minutes} mins
                                </p>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-full ${statusColors[att.status]}`}>
                              <StatusIcon className="w-4 h-4" />
                              {att.status}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-sm text-gray-600 max-w-xs truncate">
                              {att.notes || '-'}
                            </p>
                            {att.rejection_reason && (
                              <p className="text-xs text-red-600 mt-1">
                                Reason: {att.rejection_reason}
                              </p>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-center gap-2">
                              {isHRAdminOrPM && att.status === 'Pending' && (
                                <>
                                  <button
                                    onClick={() => handleApprove(att.id)}
                                    className="p-2 bg-green-500 text-white rounded hover:bg-green-600 transition-colors"
                                    title="Approve"
                                  >
                                    <Check className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => {
                                      setSelectedAttendance(att);
                                      setShowRejectModal(true);
                                    }}
                                    className="p-2 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
                                    title="Reject"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </>
                              )}
                              {att.status === 'Pending' && !isHRAdminOrPM && (
                                <button
                                  onClick={() => handleDelete(att.id)}
                                  className="p-2 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
                                  title="Delete"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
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
        </div>
      </main>

      {/* Mark Attendance Modal */}
      {showMarkModal && (
        <div className="fixed inset-0 bg-gradient-to-br from-blue-500/50 to-purple-600/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-gray-800">Mark Attendance</h2>
                <button
                  onClick={() => {
                    setShowMarkModal(false);
                    resetMarkForm();
                    setError('');
                  }}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {error && (
                <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                  {error}
                </div>
              )}

              <form onSubmit={handleMarkAttendance}>
                <div className="space-y-4">
                  {/* Working Hours Info */}
                  {workingHours && (
                    <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                      <h3 className="text-sm font-semibold text-purple-900 mb-2">Company Working Hours</h3>
                      <div className="space-y-1">
                        <p className="text-sm text-purple-800">
                          <strong>Time:</strong> {workingHours.working_start_time?.substring(0, 5)} - {workingHours.working_end_time?.substring(0, 5)}
                          {workingHours.is_overnight_shift && <span className="ml-2 text-xs bg-orange-200 text-orange-800 px-2 py-1 rounded">Overnight Shift</span>}
                        </p>
                        <p className="text-sm text-purple-800">
                          <strong>Late Threshold:</strong> {workingHours.late_threshold} minutes after start time
                        </p>
                        {workingHours.break_start_time && workingHours.break_end_time && (
                          <p className="text-sm text-purple-800">
                            <strong>Break Time:</strong> {workingHours.break_start_time?.substring(0, 5)} - {workingHours.break_end_time?.substring(0, 5)}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {/* Auto Info Display */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-sm text-blue-800 mb-2">
                      <strong>Date:</strong> {new Date().toLocaleDateString('en-US', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </p>
                    <p className="text-sm text-blue-800">
                      <strong>Check-in Time:</strong> {new Date().toLocaleTimeString('en-US', { 
                        hour: '2-digit', 
                        minute: '2-digit',
                        timeZone: 'Asia/Karachi'
                      })} (Asia/Karachi)
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Attendance Type <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={markForm.attendance_type}
                      onChange={(e) => setMarkForm(prev => ({ ...prev, attendance_type: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="Present">Present</option>
                      <option value="Absent">Absent</option>
                      <option value="Half Day">Half Day</option>
                      <option value="Work From Home">Work From Home</option>
                      <option value="Leave">Leave</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Notes
                    </label>
                    <textarea
                      value={markForm.notes}
                      onChange={(e) => setMarkForm(prev => ({ ...prev, notes: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      rows={4}
                      placeholder="Add any notes (reason for leave, work location, etc.)"
                    />
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setShowMarkModal(false);
                      resetMarkForm();
                      setError('');
                    }}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-gradient-to-br from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all"
                  >
                    Mark Attendance
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && selectedAttendance && (
        <div className="fixed inset-0 bg-gradient-to-br from-blue-500/50 to-purple-600/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-800">Reject Attendance</h2>
                <button
                  onClick={() => {
                    setShowRejectModal(false);
                    setSelectedAttendance(null);
                    setRejectReason('');
                  }}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <p className="text-sm text-gray-600 mb-4">
                Employee: <span className="font-semibold">{selectedAttendance.employee_name}</span><br />
                Date: <span className="font-semibold">{new Date(selectedAttendance.date).toLocaleDateString()}</span>
              </p>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Rejection Reason <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={4}
                  placeholder="Provide reason for rejection..."
                  required
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowRejectModal(false);
                    setSelectedAttendance(null);
                    setRejectReason('');
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReject}
                  className="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
