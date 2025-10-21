import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';
import API from '../../api.config';
import { 
  Calendar, 
  Clock, 
  Plus,
  Trash2,
  Check,
  CalendarDays,
  Upload,
  Download,
  FileUp,
  FileCheck,
  AlertCircle
} from 'lucide-react';
import Swal from 'sweetalert2';

export default function AttendanceManagement() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState(null);
  const [attendances, setAttendances] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all');
  const [filterDate, setFilterDate] = useState('This Week');
  const [customDateFrom, setCustomDateFrom] = useState('');
  const [customDateTo, setCustomDateTo] = useState('');
  const [showMarkModal, setShowMarkModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [error, setError] = useState('');
  
  const [markForm, setMarkForm] = useState({
    employee: '',
    date: new Date().toISOString().split('T')[0],
    attendance_type: 'Present',
    check_in_time: '',
    check_out_time: '',
    notes: ''
  });

  const isHRAdminOrPM = user?.role === 'HR' || user?.role === 'ADMIN' || user?.role === 'PM' || user?.is_superuser;

  useEffect(() => {
    const userData = API.getCurrentUser();
    setUser(userData);
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [attendancesData, employeesData] = await Promise.all([
        API.getAttendances(),
        API.getEmployees()
      ]);
      
      setAttendances(attendancesData);
      setEmployees(employeesData);
    } catch (error) {
      console.error('Failed to fetch data:', error);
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
      
      // Show success message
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
        
        // Refresh attendance data
        fetchData();
        
        // Reset and close modal after 2 seconds
        setTimeout(() => {
          setSelectedFile(null);
          setShowUploadModal(false);
          setUploadResult(null);
        }, 2000);
        
      } else if (result.status === 'Partial') {
        Swal.fire({
          icon: 'warning',
          title: 'Partial Upload',
          html: `
            <div class="text-left">
              <p><strong>Total Records:</strong> ${result.total_records}</p>
              <p class="text-green-600"><strong>Successful:</strong> ${result.successful}</p>
              <p class="text-red-600"><strong>Failed:</strong> ${result.failed}</p>
              <p class="mt-2 text-sm text-gray-600">Some records failed. Check the details in the modal.</p>
            </div>
          `,
          confirmButtonText: 'OK'
        });
        
        fetchData();
      } else {
        Swal.fire({
          icon: 'error',
          title: 'Upload Failed',
          text: 'Failed to process CSV file. Please check the format.',
        });
      }
      
    } catch (error) {
      console.error('Upload error:', error);
      Swal.fire({
        icon: 'error',
        title: 'Upload Failed',
        text: error.message || 'Failed to upload CSV file',
      });
      setUploadResult(null);
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadSample = async () => {
    try {
      await API.downloadSampleCSV();
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Sample CSV downloaded',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Download Failed',
        text: error.message || 'Failed to download sample CSV',
      });
    }
  };

  const handleMarkAttendance = async (e) => {
    e.preventDefault();
    setError('');

    try {
      await API.createAttendance(markForm);
      setShowMarkModal(false);
      resetMarkForm();
      
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Attendance marked successfully',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
      
      fetchData();
    } catch (error) {
      setError(error.message);
      Swal.fire({
        icon: 'error',
        title: 'Failed to mark attendance',
        text: error.message,
      });
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: "You won't be able to revert this!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, delete it!'
    });

    if (result.isConfirmed) {
      try {
        await API.deleteAttendance(id);
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: 'Attendance deleted successfully',
          showConfirmButton: false,
          timer: 2000,
          timerProgressBar: true,
        });
        fetchData();
      } catch (error) {
        Swal.fire({
          icon: 'error',
          title: 'Failed to delete attendance',
          text: error.message,
        });
      }
    }
  };

  const resetMarkForm = () => {
    setMarkForm({
      employee: '',
      date: new Date().toISOString().split('T')[0],
      attendance_type: 'Present',
      check_in_time: '',
      check_out_time: '',
      notes: ''
    });
  };

  const typeColors = {
    'Present': 'bg-green-100 text-green-700',
    'Absent': 'bg-red-100 text-red-700',
    'Leave': 'bg-yellow-100 text-yellow-700'
  };

  const filteredAttendances = attendances.filter(att => {
    // Filter by type
    if (filterType !== 'all' && att.attendance_type !== filterType) {
      return false;
    }

    // Filter by date
    const attDate = new Date(att.date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    switch (filterDate) {
      case 'Today':
        const todayStr = today.toISOString().split('T')[0];
        return att.date === todayStr;
      case 'This Week': {
        const weekAgo = new Date(today);
        weekAgo.setDate(today.getDate() - 7);
        return attDate >= weekAgo && attDate <= today;
      }
      case 'This Month': {
        const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
        return attDate >= monthStart && attDate <= today;
      }
      case 'Custom':
        if (customDateFrom && customDateTo) {
          const from = new Date(customDateFrom);
          const to = new Date(customDateTo);
          return attDate >= from && attDate <= to;
        }
        return true;
      default:
        return true;
    }
  });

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
    <div className="min-h-screen flex bg-gray-100">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      <main className="flex-1 flex flex-col">
        <NavBar
          onMenuToggle={() => setCollapsed(!collapsed)}
          collapsed={collapsed}
          user={user}
          onLogout={handleLogout}
        />

        <div className="p-8">
          {/* Header */}
          <div className="flex justify-between items-start mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <Calendar className="w-8 h-8 text-blue-600" />
                Attendance Management
              </h1>
              <p className="text-gray-600 mt-1">
                Upload biometric CSV or manually mark attendance
              </p>
            </div>
            <div className="flex gap-3">
              {isHRAdminOrPM && (
                <>
                  <button
                    onClick={() => setShowUploadModal(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-br from-purple-500 to-indigo-600 text-white rounded-lg hover:from-purple-600 hover:to-indigo-700 transition-all shadow-lg"
                  >
                    <Upload className="w-5 h-5" />
                    Upload CSV
                  </button>
                  <button
                    onClick={() => setShowMarkModal(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-br from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all shadow-lg"
                  >
                    <Plus className="w-5 h-5" />
                    Manual Entry
                  </button>
                  <button
                    onClick={() => navigate('/attendance/working-hours')}
                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-br from-green-500 to-teal-600 text-white rounded-lg hover:from-green-600 hover:to-teal-700 transition-all shadow-lg"
                  >
                    <Clock className="w-5 h-5" />
                    Working Hours
                  </button>
                </>
              )}
              <button
                onClick={() => navigate('/attendance/sheet')}
                className="flex items-center gap-2 px-4 py-2 bg-white text-gray-700 rounded-lg hover:bg-gray-50 transition-all shadow"
              >
                <CalendarDays className="w-5 h-5" />
                View Sheet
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
                  HR can upload CSV files from the biometric machine or manually add attendance records. 
                  The system automatically matches employees by their ID and calculates late/early status.
                </p>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Filters</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Attendance Type
                </label>
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Types</option>
                  <option value="Present">Present</option>
                  <option value="Absent">Absent</option>
                  <option value="Leave">Leave</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date Range
                </label>
                <select
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="Today">Today</option>
                  <option value="This Week">This Week</option>
                  <option value="This Month">This Month</option>
                  <option value="Custom">Custom Range</option>
                </select>
              </div>

              {filterDate === 'Custom' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      From Date
                    </label>
                    <input
                      type="date"
                      value={customDateFrom}
                      onChange={(e) => setCustomDateFrom(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      To Date
                    </label>
                    <input
                      type="date"
                      value={customDateTo}
                      onChange={(e) => setCustomDateTo(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Attendance Records */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-800">
                Attendance Records ({filteredAttendances.length})
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Employee
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Check In
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Check Out
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Source
                    </th>
                    {isHRAdminOrPM && (
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredAttendances.length === 0 ? (
                    <tr>
                      <td colSpan={isHRAdminOrPM ? 7 : 6} className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center justify-center text-gray-400">
                          <Calendar className="w-12 h-12 mb-3" />
                          <p className="text-lg font-medium">No attendance records found</p>
                          <p className="text-sm mt-1">Try adjusting your filters or upload CSV data</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredAttendances.map((att) => (
                      <tr key={att.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-10 w-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                              {att.employee_name ? att.employee_name.charAt(0).toUpperCase() : 'U'}
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">
                                {att.employee_name || 'Unknown'}
                              </div>
                              <div className="text-sm text-gray-500">
                                {att.employee_code || '-'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {new Date(att.date).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${typeColors[att.attendance_type]}`}>
                            {att.attendance_type}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <div>
                            {att.check_in_time || '-'}
                            {att.is_late && (
                              <div className="text-xs text-red-600 mt-1">
                                Late by {att.late_by_minutes} min
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <div>
                            {att.check_out_time || '-'}
                            {att.is_early_leave && (
                              <div className="text-xs text-orange-600 mt-1">
                                Early by {att.early_leave_by_minutes} min
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs font-medium rounded ${
                            att.source === 'Biometric' 
                              ? 'bg-green-100 text-green-700' 
                              : 'bg-blue-100 text-blue-700'
                          }`}>
                            {att.source}
                          </span>
                        </td>
                        {isHRAdminOrPM && (
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <button
                              onClick={() => handleDelete(att.id)}
                              className="text-red-600 hover:text-red-900"
                              title="Delete attendance"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* CSV Upload Modal */}
        {showUploadModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-200">
                <h3 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                  <Upload className="w-6 h-6 text-blue-600" />
                  Upload Biometric CSV
                </h3>
                <p className="text-gray-600 mt-1">
                  Upload attendance data from your biometric machine
                </p>
              </div>

              <div className="p-6">
                {/* Download Sample */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-blue-800 mb-1">
                        Need a sample CSV?
                      </h4>
                      <p className="text-sm text-blue-700">
                        Download a sample CSV file to see the required format
                      </p>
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

                {/* File Upload */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select CSV File
                  </label>
                  <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-blue-500 transition-colors">
                    <div className="space-y-1 text-center">
                      <FileUp className="mx-auto h-12 w-12 text-gray-400" />
                      <div className="flex text-sm text-gray-600">
                        <label className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none">
                          <span>Upload a file</span>
                          <input
                            type="file"
                            accept=".csv"
                            onChange={handleFileSelect}
                            className="sr-only"
                          />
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

                {/* Upload Result */}
                {uploadResult && (
                  <div className={`rounded-lg p-4 mb-6 ${
                    uploadResult.status === 'Success' 
                      ? 'bg-green-50 border border-green-200' 
                      : uploadResult.status === 'Partial'
                      ? 'bg-yellow-50 border border-yellow-200'
                      : 'bg-red-50 border border-red-200'
                  }`}>
                    <h4 className={`text-sm font-semibold mb-2 ${
                      uploadResult.status === 'Success' 
                        ? 'text-green-800' 
                        : uploadResult.status === 'Partial'
                        ? 'text-yellow-800'
                        : 'text-red-800'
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

                {/* CSV Format Info */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-gray-800 mb-2">
                    Expected CSV Format:
                  </h4>
                  <pre className="text-xs bg-white rounded p-3 overflow-x-auto border border-gray-200">
User ID,Name,Date,First,Last,VerifyMode
22,John Doe,12-10-25,09:15:00,17:30:00,FP
4,Jane Smith,12-10-25,08:50:00,,FP</pre>
                  <ul className="mt-3 text-xs text-gray-600 space-y-1">
                    <li>• <strong>User ID:</strong> Employee ID from biometric machine (matches last digits of employee code)</li>
                    <li>• <strong>Date:</strong> DD-MM-YY format (e.g., 12-10-25 = October 12, 2025)</li>
                    <li>• <strong>First:</strong> Check-in time (HH:MM:SS)</li>
                    <li>• <strong>Last:</strong> Check-out time (optional, can be empty)</li>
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
        {showMarkModal && (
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
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Employee *
                    </label>
                    <select
                      value={markForm.employee}
                      onChange={(e) => setMarkForm({ ...markForm, employee: e.target.value })}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Select Employee</option>
                      {employees.map((emp) => (
                        <option key={emp.id} value={emp.user || emp.id}>
                          {emp.full_name || emp.user_email} - {emp.employee_code}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Date *
                    </label>
                    <input
                      type="date"
                      value={markForm.date}
                      onChange={(e) => setMarkForm({ ...markForm, date: e.target.value })}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Attendance Type *
                    </label>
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
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Check-In Time
                        </label>
                        <input
                          type="time"
                          value={markForm.check_in_time}
                          onChange={(e) => setMarkForm({ ...markForm, check_in_time: e.target.value })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Check-Out Time (Optional)
                        </label>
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
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Notes (Optional)
                    </label>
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
        )}
      </main>
    </div>
  );
}
