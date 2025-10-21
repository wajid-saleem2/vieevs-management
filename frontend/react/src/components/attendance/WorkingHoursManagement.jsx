import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';
import API from '../../api.config';
import { 
  Clock, 
  User,
  Save,
  Edit2,
  Check,
  X,
  AlertCircle,
  Calendar,
  Moon,
  Sun
} from 'lucide-react';
import Swal from 'sweetalert2';

export default function WorkingHoursManagement() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [workingHours, setWorkingHours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    employee: '',
    working_start_time: '09:00',
    working_end_time: '17:00',
    is_overnight_shift: false,
    working_days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    late_threshold: 15,
    early_leave_threshold: 15
  });

  const isHRAdminOrPM = user?.role === 'HR' || user?.role === 'ADMIN' || user?.role === 'PM' || user?.is_superuser;

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  useEffect(() => {
    const userData = API.getCurrentUser();
    setUser(userData);
    
    if (!userData || !(userData.role === 'HR' || userData.role === 'ADMIN' || userData.role === 'PM' || userData.is_superuser)) {
      Swal.fire({
        icon: 'error',
        title: 'Access Denied',
        text: 'Only HR and Admin can manage working hours',
      }).then(() => {
        navigate('/attendance/manage');
      });
      return;
    }
    
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [employeesData, hoursData] = await Promise.all([
        API.getEmployees(),
        API.getWorkingHours()
      ]);
      
      setEmployees(employeesData);
      setWorkingHours(hoursData);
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

  const handleLogout = async () => {
    try {
      await API.logout();
      navigate('/');
    } catch (error) {
      API.clearTokens();
      navigate('/');
    }
  };

  const handleEdit = (hours) => {
    setEditingId(hours.id);
    setEditForm({
      employee: hours.employee?.id || hours.employee,
      working_start_time: hours.working_start_time || '09:00',
      working_end_time: hours.working_end_time || '17:00',
      is_overnight_shift: hours.is_overnight_shift || false,
      working_days: hours.working_days || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      late_threshold: hours.late_threshold || 15,
      early_leave_threshold: hours.early_leave_threshold || 15
    });
  };

  const handleCreate = (employeeId) => {
    setEditingId('new');
    setEditForm({
      employee: employeeId,
      working_start_time: '09:00',
      working_end_time: '17:00',
      is_overnight_shift: false,
      working_days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      late_threshold: 15,
      early_leave_threshold: 15
    });
  };

  const handleSave = async () => {
    try {
      if (editingId === 'new') {
        // Create new working hours
        await API.createWorkingHours(editForm);
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: 'Working hours created successfully',
          showConfirmButton: false,
          timer: 2000,
          timerProgressBar: true,
        });
      } else {
        // Update existing working hours
        await API.updateWorkingHours(editingId, editForm);
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: 'Working hours updated successfully',
          showConfirmButton: false,
          timer: 2000,
          timerProgressBar: true,
        });
      }
      
      setEditingId(null);
      fetchData();
    } catch (error) {
      console.error('Save error:', error);
      Swal.fire({
        icon: 'error',
        title: 'Failed to save',
        text: error.message || 'Failed to save working hours',
      });
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditForm({
      employee: '',
      working_start_time: '09:00',
      working_end_time: '17:00',
      is_overnight_shift: false,
      working_days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      late_threshold: 15,
      early_leave_threshold: 15
    });
  };

  const toggleDay = (day) => {
    const newDays = editForm.working_days.includes(day)
      ? editForm.working_days.filter(d => d !== day)
      : [...editForm.working_days, day];
    setEditForm({ ...editForm, working_days: newDays });
  };

  const getEmployeeWorkingHours = (employeeId) => {
    return workingHours.find(h => {
      const hEmpId = h.employee?.id || h.employee;
      return hEmpId === employeeId;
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
                <Clock className="w-8 h-8 text-blue-600" />
                Employee Working Hours
              </h1>
              <p className="text-gray-600 mt-1">
                Configure individual working schedules for each employee
              </p>
            </div>
            <button
              onClick={() => navigate('/attendance/manage')}
              className="flex items-center gap-2 px-4 py-2 bg-white text-gray-700 rounded-lg hover:bg-gray-50 transition-all shadow"
            >
              <Calendar className="w-5 h-5" />
              Back to Attendance
            </button>
          </div>

          {/* Info Banner */}
          <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-6 rounded-lg">
            <div className="flex items-start">
              <AlertCircle className="w-5 h-5 text-blue-500 mt-0.5 mr-3 flex-shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-blue-800 mb-1">Individual Working Hours</h3>
                <p className="text-sm text-blue-700">
                  Set custom working hours for each employee. The system will automatically calculate late arrivals 
                  and early departures based on these settings. Overnight shifts are supported (e.g., 7:30 PM - 4:30 AM).
                </p>
              </div>
            </div>
          </div>

          {/* Employees List */}
          <div className="space-y-4">
            {employees.map((emp) => {
              const hours = getEmployeeWorkingHours(emp.user || emp.id);
              const isEditing = editingId === hours?.id || (editingId === 'new' && editForm.employee === (emp.user || emp.id));

              return (
                <div key={emp.id} className="bg-white rounded-lg shadow">
                  <div className="p-6">
                    {/* Employee Header */}
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-12 w-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                          {emp.full_name ? emp.full_name.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <div className="ml-4">
                          <h3 className="text-lg font-semibold text-gray-900">
                            {emp.full_name || emp.user_email}
                          </h3>
                          <p className="text-sm text-gray-500">
                            {emp.employee_code} • {emp.department || 'No Department'}
                          </p>
                        </div>
                      </div>

                      {!isEditing && (
                        <div className="flex gap-2">
                          {hours ? (
                            <button
                              onClick={() => handleEdit(hours)}
                              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                            >
                              <Edit2 className="w-4 h-4" />
                              Edit
                            </button>
                          ) : (
                            <button
                              onClick={() => handleCreate(emp.user || emp.id)}
                              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                            >
                              <Clock className="w-4 h-4" />
                              Set Working Hours
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* View Mode */}
                    {!isEditing && hours && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                        <div className="bg-gray-50 rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <Sun className="w-4 h-4 text-orange-500" />
                            <span className="text-sm font-medium text-gray-700">Start Time</span>
                          </div>
                          <p className="text-lg font-bold text-gray-900">{hours.working_start_time}</p>
                        </div>

                        <div className="bg-gray-50 rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <Moon className="w-4 h-4 text-indigo-500" />
                            <span className="text-sm font-medium text-gray-700">End Time</span>
                          </div>
                          <p className="text-lg font-bold text-gray-900">
                            {hours.working_end_time}
                            {hours.is_overnight_shift && (
                              <span className="ml-2 text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded">
                                Next Day
                              </span>
                            )}
                          </p>
                        </div>

                        <div className="bg-gray-50 rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <AlertCircle className="w-4 h-4 text-red-500" />
                            <span className="text-sm font-medium text-gray-700">Thresholds</span>
                          </div>
                          <p className="text-sm text-gray-700">
                            Late: <strong>{hours.late_threshold} min</strong> • 
                            Early: <strong className="ml-1">{hours.early_leave_threshold} min</strong>
                          </p>
                        </div>

                        <div className="col-span-full bg-gray-50 rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <Calendar className="w-4 h-4 text-blue-500" />
                            <span className="text-sm font-medium text-gray-700">Working Days</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {daysOfWeek.map(day => (
                              <span
                                key={day}
                                className={`px-3 py-1 text-xs font-medium rounded ${
                                  hours.working_days?.includes(day)
                                    ? 'bg-blue-100 text-blue-700'
                                    : 'bg-gray-200 text-gray-500'
                                }`}
                              >
                                {day.substring(0, 3)}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* No Hours Set */}
                    {!isEditing && !hours && (
                      <div className="text-center py-8 text-gray-400">
                        <Clock className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        <p>No working hours configured</p>
                      </div>
                    )}

                    {/* Edit Mode */}
                    {isEditing && (
                      <div className="space-y-4 mt-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Start Time *
                            </label>
                            <input
                              type="time"
                              value={editForm.working_start_time}
                              onChange={(e) => setEditForm({ ...editForm, working_start_time: e.target.value })}
                              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              End Time *
                            </label>
                            <input
                              type="time"
                              value={editForm.working_end_time}
                              onChange={(e) => setEditForm({ ...editForm, working_end_time: e.target.value })}
                              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                          </div>

                          <div className="flex items-end">
                            <label className="flex items-center gap-2 px-4 py-2 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors w-full">
                              <input
                                type="checkbox"
                                checked={editForm.is_overnight_shift}
                                onChange={(e) => setEditForm({ ...editForm, is_overnight_shift: e.target.checked })}
                                className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                              />
                              <span className="text-sm font-medium text-gray-700">Overnight Shift</span>
                            </label>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Late Threshold (minutes) *
                            </label>
                            <input
                              type="number"
                              min="1"
                              max="120"
                              value={editForm.late_threshold}
                              onChange={(e) => setEditForm({ ...editForm, late_threshold: parseInt(e.target.value) })}
                              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                            <p className="text-xs text-gray-500 mt-1">Minutes after start time considered late</p>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Early Leave Threshold (minutes) *
                            </label>
                            <input
                              type="number"
                              min="1"
                              max="120"
                              value={editForm.early_leave_threshold}
                              onChange={(e) => setEditForm({ ...editForm, early_leave_threshold: parseInt(e.target.value) })}
                              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                            <p className="text-xs text-gray-500 mt-1">Minutes before end time considered early leave</p>
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Working Days *
                          </label>
                          <div className="flex flex-wrap gap-2">
                            {daysOfWeek.map(day => (
                              <button
                                key={day}
                                type="button"
                                onClick={() => toggleDay(day)}
                                className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                                  editForm.working_days.includes(day)
                                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                }`}
                              >
                                {day}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex justify-end gap-3 pt-4 border-t">
                          <button
                            onClick={handleCancel}
                            className="flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                          >
                            <X className="w-4 h-4" />
                            Cancel
                          </button>
                          <button
                            onClick={handleSave}
                            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                          >
                            <Save className="w-4 h-4" />
                            Save Working Hours
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {employees.length === 0 && (
              <div className="bg-white rounded-lg shadow p-12 text-center">
                <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-600 mb-2">No Employees Found</h3>
                <p className="text-gray-500">Add employees to configure their working hours</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
