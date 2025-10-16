import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';
import API from '../../api.config';
import { 
  Clock, 
  Save,
  Calendar,
  Coffee,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import Swal from 'sweetalert2';

export default function WorkingHoursSettings() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [workingHours, setWorkingHours] = useState({
    working_start_time: '09:00',
    working_end_time: '17:00',
    is_overnight_shift: false,
    break_start_time: '',
    break_end_time: '',
    working_days: [],
    overtime_threshold: 8,
    late_threshold: 15,
    early_leave_threshold: 15
  });

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const isHROrAdmin = user?.role === 'HR' || user?.role === 'ADMIN' || user?.is_superuser;

  useEffect(() => {
    const userData = API.getCurrentUser();
    setUser(userData);
    
    // Check if user has permission
    if (userData && userData.role !== 'HR' && userData.role !== 'ADMIN' && !userData.is_superuser) {
      Swal.fire({
        icon: 'error',
        title: 'Access Denied',
        text: 'Only HR and Admin can access this page',
      }).then(() => {
        navigate('/dashboard');
      });
      return;
    }
    
    fetchWorkingHours();
  }, []);

  const fetchWorkingHours = async () => {
    setLoading(true);
    try {
      const data = await API.getWorkingHours();
      setWorkingHours({
        working_start_time: data.working_start_time?.substring(0, 5) || '09:00',
        working_end_time: data.working_end_time?.substring(0, 5) || '17:00',
        is_overnight_shift: data.is_overnight_shift || false,
        break_start_time: data.break_start_time?.substring(0, 5) || '',
        break_end_time: data.break_end_time?.substring(0, 5) || '',
        working_days: data.working_days || [],
        overtime_threshold: data.overtime_threshold || 8,
        late_threshold: data.late_threshold || 15,
        early_leave_threshold: data.early_leave_threshold || 15
      });
    } catch (error) {
      console.error('Failed to fetch working hours:', error);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: 'Failed to load working hours',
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

  const handleDayToggle = (day) => {
    setWorkingHours(prev => ({
      ...prev,
      working_days: prev.working_days.includes(day)
        ? prev.working_days.filter(d => d !== day)
        : [...prev.working_days, day]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (workingHours.working_days.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Validation Error',
        text: 'Please select at least one working day',
      });
      return;
    }
    
    // Only validate time order if NOT overnight shift
    if (!workingHours.is_overnight_shift && workingHours.working_start_time >= workingHours.working_end_time) {
      Swal.fire({
        icon: 'warning',
        title: 'Validation Error',
        text: 'End time must be after start time for regular shifts. Check "Overnight Shift" if your shift ends the next day.',
      });
      return;
    }
    
    if (workingHours.break_start_time && workingHours.break_end_time) {
      if (workingHours.break_start_time >= workingHours.break_end_time) {
        Swal.fire({
          icon: 'warning',
          title: 'Validation Error',
          text: 'Break end time must be after break start time',
        });
        return;
      }
    }

    setSaving(true);
    try {
      const dataToSend = {
        working_start_time: workingHours.working_start_time + ':00',
        working_end_time: workingHours.working_end_time + ':00',
        is_overnight_shift: workingHours.is_overnight_shift,
        break_start_time: workingHours.break_start_time ? workingHours.break_start_time + ':00' : null,
        break_end_time: workingHours.break_end_time ? workingHours.break_end_time + ':00' : null,
        working_days: workingHours.working_days,
        overtime_threshold: parseInt(workingHours.overtime_threshold),
        late_threshold: parseInt(workingHours.late_threshold),
        early_leave_threshold: parseInt(workingHours.early_leave_threshold)
      };

      await API.updateWorkingHours(dataToSend);
      
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Working hours updated successfully!',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
      
      await fetchWorkingHours();
    } catch (error) {
      console.error('Failed to update working hours:', error);
      Swal.fire({
        icon: 'error',
        title: 'Update Failed',
        text: error.message || 'Failed to update working hours',
      });
    } finally {
      setSaving(false);
    }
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
            <p className="text-lg text-gray-600">Loading settings...</p>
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
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
              <Clock className="w-8 h-8 text-blue-600" />
              Company Working Hours Settings
            </h1>
            <p className="text-gray-600 mt-1">
              Configure company working hours, break times, and thresholds
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="space-y-6">
              {/* Working Hours Card */}
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-blue-600" />
                  Working Hours
                </h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Start Time <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="time"
                      value={workingHours.working_start_time}
                      onChange={(e) => setWorkingHours(prev => ({ ...prev, working_start_time: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      End Time <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="time"
                      value={workingHours.working_end_time}
                      onChange={(e) => setWorkingHours(prev => ({ ...prev, working_end_time: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                </div>

                {/* Overnight Shift Checkbox */}
                <div className="mt-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={workingHours.is_overnight_shift}
                      onChange={(e) => setWorkingHours(prev => ({ ...prev, is_overnight_shift: e.target.checked }))}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-gray-700">
                      Overnight Shift (Shift ends the next day)
                    </span>
                  </label>
                  {workingHours.is_overnight_shift && (
                    <p className="mt-2 text-sm text-orange-600 flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      This shift spans across two days (e.g., 7:30 PM to 4:30 AM)
                    </p>
                  )}
                </div>

                <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <strong>Total Working Hours:</strong>{' '}
                    {(() => {
                      const start = workingHours.working_start_time.split(':');
                      const end = workingHours.working_end_time.split(':');
                      const startMins = parseInt(start[0]) * 60 + parseInt(start[1]);
                      let endMins = parseInt(end[0]) * 60 + parseInt(end[1]);
                      
                      // Handle overnight shifts
                      if (workingHours.is_overnight_shift) {
                        endMins += 24 * 60; // Add 24 hours to end time
                      }
                      
                      let totalMins = endMins - startMins;
                      
                      if (workingHours.break_start_time && workingHours.break_end_time) {
                        const breakStart = workingHours.break_start_time.split(':');
                        const breakEnd = workingHours.break_end_time.split(':');
                        const breakStartMins = parseInt(breakStart[0]) * 60 + parseInt(breakStart[1]);
                        const breakEndMins = parseInt(breakEnd[0]) * 60 + parseInt(breakEnd[1]);
                        totalMins -= (breakEndMins - breakStartMins);
                      }
                      
                      const hours = Math.floor(totalMins / 60);
                      const mins = totalMins % 60;
                      return `${hours}h ${mins}m`;
                    })()}
                  </p>
                </div>
              </div>

              {/* Break Time Card */}
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <Coffee className="w-5 h-5 text-orange-600" />
                  Break Time (Optional)
                </h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Break Start Time
                    </label>
                    <input
                      type="time"
                      value={workingHours.break_start_time}
                      onChange={(e) => setWorkingHours(prev => ({ ...prev, break_start_time: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Break End Time
                    </label>
                    <input
                      type="time"
                      value={workingHours.break_end_time}
                      onChange={(e) => setWorkingHours(prev => ({ ...prev, break_end_time: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Working Days Card */}
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-green-600" />
                  Working Days <span className="text-red-500">*</span>
                </h2>
                
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
                  {daysOfWeek.map(day => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => handleDayToggle(day)}
                      className={`px-4 py-3 rounded-lg font-medium transition-all ${
                        workingHours.working_days.includes(day)
                          ? 'bg-gradient-to-br from-blue-500 to-purple-600 text-white shadow-md'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {day.substring(0, 3)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Thresholds Card */}
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-yellow-600" />
                  Thresholds
                </h2>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Late Threshold (minutes) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="120"
                      value={workingHours.late_threshold}
                      onChange={(e) => setWorkingHours(prev => ({ ...prev, late_threshold: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">Minutes after start time considered late</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Early Leave Threshold (minutes) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="120"
                      value={workingHours.early_leave_threshold}
                      onChange={(e) => setWorkingHours(prev => ({ ...prev, early_leave_threshold: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">Minutes before end time considered early leave</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Overtime Threshold (hours) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="24"
                      value={workingHours.overtime_threshold}
                      onChange={(e) => setWorkingHours(prev => ({ ...prev, overtime_threshold: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">Hours after which overtime is calculated</p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className={`flex items-center gap-2 px-6 py-2 rounded-lg transition-all ${
                    saving
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-gradient-to-br from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700'
                  } text-white`}
                >
                  {saving ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-5 h-5" />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
