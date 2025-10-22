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
  Plus,
  Trash2,
  Users,
  X,
  AlertCircle,
  Calendar,
  Moon,
  Sun,
  Search,
  UserPlus,
  UserMinus,
  Eye,
  Briefcase
} from 'lucide-react';
import Swal from 'sweetalert2';

export default function WorkingHoursManagement() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showViewEmployeesModal, setShowViewEmployeesModal] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [templateForm, setTemplateForm] = useState({
    name: '',
    description: '',
    working_start_time: '19:30',
    working_end_time: '04:30',
    is_overnight_shift: true,
    working_days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    late_threshold: 15,
    early_leave_threshold: 15,
    is_active: true
  });

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  useEffect(() => {
    const userData = API.getCurrentUser();
    setUser(userData);
    
    if (!userData || !(userData.role === 'HR' || userData.role === 'ADMIN' || userData.role === 'PM' || userData.is_superuser)) {
      Swal.fire({
        icon: 'error',
        title: 'Access Denied',
        text: 'Only HR and Admin can manage working hours templates',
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
      const [employeesData, templatesData] = await Promise.all([
        API.getEmployees(),
        API.getWorkingHours()
      ]);
      
      setEmployees(employeesData);
      setTemplates(templatesData);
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

  const resetTemplateForm = () => {
    setTemplateForm({
      name: '',
      description: '',
      working_start_time: '19:30',
      working_end_time: '04:30',
      is_overnight_shift: true,
      working_days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      late_threshold: 15,
      early_leave_threshold: 15,
      is_active: true
    });
  };

  const handleCreateTemplate = () => {
    resetTemplateForm();
    setSelectedTemplate(null);
    setShowTemplateModal(true);
  };

  const handleEditTemplate = (template) => {
    setSelectedTemplate(template);
    setTemplateForm({
      name: template.name,
      description: template.description || '',
      working_start_time: template.working_start_time || '09:00',
      working_end_time: template.working_end_time || '17:00',
      is_overnight_shift: template.is_overnight_shift || false,
      working_days: template.working_days || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      late_threshold: template.late_threshold || 15,
      early_leave_threshold: template.early_leave_threshold || 15,
      is_active: template.is_active !== undefined ? template.is_active : true
    });
    setShowTemplateModal(true);
  };

  const handleSaveTemplate = async () => {
    if (!templateForm.name.trim()) {
      Swal.fire({
        icon: 'error',
        title: 'Validation Error',
        text: 'Template name is required',
      });
      return;
    }

    if (templateForm.working_days.length === 0) {
      Swal.fire({
        icon: 'error',
        title: 'Validation Error',
        text: 'Please select at least one working day',
      });
      return;
    }

    try {
      if (selectedTemplate) {
        await API.updateWorkingHours(selectedTemplate.id, templateForm);
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: 'Template updated successfully',
          showConfirmButton: false,
          timer: 2000,
          timerProgressBar: true,
        });
      } else {
        await API.createWorkingHours(templateForm);
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: 'Template created successfully',
          showConfirmButton: false,
          timer: 2000,
          timerProgressBar: true,
        });
      }
      
      setShowTemplateModal(false);
      resetTemplateForm();
      fetchData();
    } catch (error) {
      console.error('Save error:', error);
      Swal.fire({
        icon: 'error',
        title: 'Failed to save',
        text: error.message || 'Failed to save template',
      });
    }
  };

  const handleDeleteTemplate = async (templateId) => {
    const result = await Swal.fire({
      title: 'Delete Template?',
      text: 'This will remove all employee assignments from this template',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete it'
    });

    if (result.isConfirmed) {
      try {
        await API.deleteWorkingHours(templateId);
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: 'Template deleted successfully',
          showConfirmButton: false,
          timer: 2000,
          timerProgressBar: true,
        });
        fetchData();
      } catch (error) {
        console.error('Delete error:', error);
        Swal.fire({
          icon: 'error',
          title: 'Failed to delete',
          text: error.message || 'Failed to delete template',
        });
      }
    }
  };

  const handleAssignEmployees = (template) => {
    setSelectedTemplate(template);
    setShowAssignModal(true);
  };

  const handleViewEmployees = (template) => {
    setSelectedTemplate(template);
    setShowViewEmployeesModal(true);
  };

  const getUnassignedEmployees = () => {
    if (!selectedTemplate) return employees;
    const assignedIds = selectedTemplate.assigned_employees?.map(e => e.id) || [];
    return employees.filter(emp => !assignedIds.includes(emp.id));
  };

  const handleAssignToTemplate = async (employeeIds) => {
    try {
      await API.assignTemplateToEmployees(selectedTemplate.id, { employee_ids: employeeIds });
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: `Assigned ${employeeIds.length} employee(s) to template`,
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
      setShowAssignModal(false);
      fetchData();
    } catch (error) {
      console.error('Assign error:', error);
      Swal.fire({
        icon: 'error',
        title: 'Failed to assign',
        text: error.message || 'Failed to assign employees',
      });
    }
  };

  const handleRemoveFromTemplate = async (employeeId) => {
    try {
      await API.removeEmployeesFromTemplate(selectedTemplate.id, { employee_ids: [employeeId] });
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Employee removed from template',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
      fetchData();
      // Refresh the view if modal is open
      if (showViewEmployeesModal) {
        const updatedTemplate = templates.find(t => t.id === selectedTemplate.id);
        if (updatedTemplate) setSelectedTemplate(updatedTemplate);
      }
    } catch (error) {
      console.error('Remove error:', error);
      Swal.fire({
        icon: 'error',
        title: 'Failed to remove',
        text: error.message || 'Failed to remove employee',
      });
    }
  };

  const toggleDay = (day) => {
    const newDays = templateForm.working_days.includes(day)
      ? templateForm.working_days.filter(d => d !== day)
      : [...templateForm.working_days, day];
    setTemplateForm({ ...templateForm, working_days: newDays });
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
                <Briefcase className="w-8 h-8 text-blue-600" />
                Working Hours Templates
              </h1>
              <p className="text-gray-600 mt-1">
                Create shift templates and assign employees for scalable management
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleCreateTemplate}
                className="flex items-center gap-2 px-4 py-2 bg-[#ffb634] text-white rounded-lg  transition-all shadow"
              >
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full border-2 border-white bg-transparent">
                  <Plus className="w-5 h-5" />
                </span>
                Create Template
              </button>
              <button
                onClick={() => navigate('/attendance/manage')}
                className="flex items-center gap-2 px-4 py-2 bg-white text-gray-700 rounded-lg hover:bg-gray-50 transition-all shadow"
              >
                <Calendar className="w-5 h-5" />
                Back to Attendance
              </button>
            </div>
          </div>

          {/* Info Banner */}
          <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-6 rounded-lg">
            <div className="flex items-start">
              <AlertCircle className="w-5 h-5 text-blue-500 mt-0.5 mr-3 flex-shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-blue-800 mb-1">Template-Based Working Hours</h3>
                <p className="text-sm text-blue-700">
                  Create shift templates (e.g., "Day Shift 9-5", "Night Shift 7PM-5AM") and assign multiple employees. 
                  Changes to a template automatically apply to all assigned employees. Perfect for managing thousands of employees efficiently.
                </p>
              </div>
            </div>
          </div>

          {/* Templates Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {templates.map((template) => (
              <div key={template.id} className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow">
                <div className="p-6">
                  {/* Template Header */}
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-bold text-gray-900">{template.name}</h3>
                        {!template.is_active && (
                          <span className="px-2 py-1 text-xs bg-gray-200 text-gray-600 rounded">
                            Inactive
                          </span>
                        )}
                      </div>
                      {template.description && (
                        <p className="text-sm text-gray-600 mt-1">{template.description}</p>
                      )}
                    </div>
                  </div>

                  {/* Time Display */}
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="bg-gradient-to-br from-[#0071ef]/100 to-[#0071ef]/200 rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Sun className="w-4 h-4 text-orange-600" />
                        <span className="text-xs font-medium text-orange-800">Start</span>
                      </div>
                      <p className="text-lg font-bold text-orange-900">{template.working_start_time}</p>
                    </div>

                    <div className="bg-gradient-to-br from-[#ffb749]/100 to-[#ffb749]/200 rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Moon className="w-4 h-4 text-indigo-600" />
                        <span className="text-xs font-medium text-indigo-800">End</span>
                      </div>
                      <p className="text-lg font-bold text-indigo-900">
                        {template.working_end_time}
                        {template.is_overnight_shift && (
                          <span className="ml-1 text-xs bg-indigo-200 text-indigo-700 px-1.5 py-0.5 rounded">+1</span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Working Days */}
                  <div className="mb-4">
                    <div className="flex flex-wrap gap-1">
                      {daysOfWeek.map(day => (
                        <span
                          key={day}
                          className={`px-2 py-1 text-xs font-medium rounded ${
                            template.working_days?.includes(day)
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-gray-100 text-gray-400'
                          }`}
                        >
                          {day.substring(0, 3)}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="bg-gray-50 rounded-lg p-3 mb-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Assigned Employees</span>
                      <span className="font-bold text-gray-900">{template.employees_count || 0}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-gray-200">
                      <div>
                        <span className="text-xs text-gray-500">Late: </span>
                        <span className="text-xs font-semibold text-gray-700">{template.late_threshold}m</span>
                      </div>
                      <div>
                        <span className="text-xs text-gray-500">Early: </span>
                        <span className="text-xs font-semibold text-gray-700">{template.early_leave_threshold}m</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleViewEmployees(template)}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-[#0073f4] text-white text-sm rounded-lg  transition-colors"
                      title="View assigned employees"
                    >
                      <Eye className="w-4 h-4" />
                      View
                    </button>
                    <button
                      onClick={() => handleAssignEmployees(template)}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-[#ffb634] text-sm rounded-lg text-white transition-colors"
                      title="Assign employees"
                    >
                      <UserPlus className="w-4 h-4" />
                      Assign
                    </button>
                    <button
                      onClick={() => handleEditTemplate(template)}
                      className="flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-100 text-blue-700 text-sm rounded-lg hover:bg-blue-200 transition-colors"
                      title="Edit template"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteTemplate(template.id)}
                      className="flex items-center justify-center gap-1.5 px-3 py-2 bg-red-100 text-red-700 text-sm rounded-lg hover:bg-red-200 transition-colors"
                      title="Delete template"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {/* Empty State */}
            {templates.length === 0 && (
              <div className="col-span-full bg-white rounded-lg shadow p-12 text-center">
                <Briefcase className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-600 mb-2">No Templates Created</h3>
                <p className="text-gray-500 mb-4">Create your first shift template to get started</p>
                <button
                  onClick={handleCreateTemplate}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                  Create First Template
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Template Create/Edit Modal */}
        {showTemplateModal && (
          <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-900">
                  {selectedTemplate ? 'Edit Template' : 'Create New Template'}
                </h2>
                <button
                  onClick={() => {
                    setShowTemplateModal(false);
                    resetTemplateForm();
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                {/* Template Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Template Name *
                  </label>
                  <input
                    type="text"
                    value={templateForm.name}
                    onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })}
                    placeholder="e.g., Day Shift 9-5, Night Shift, Weekend Shift"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={templateForm.description}
                    onChange={(e) => setTemplateForm({ ...templateForm, description: e.target.value })}
                    placeholder="Optional description for this shift template"
                    rows={2}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Time Settings */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Start Time *
                    </label>
                    <input
                      type="time"
                      value={templateForm.working_start_time}
                      onChange={(e) => setTemplateForm({ ...templateForm, working_start_time: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      End Time *
                    </label>
                    <input
                      type="time"
                      value={templateForm.working_end_time}
                      onChange={(e) => setTemplateForm({ ...templateForm, working_end_time: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div className="flex items-end">
                    <label className="flex items-center gap-2 px-4 py-2 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors w-full">
                      <input
                        type="checkbox"
                        checked={templateForm.is_overnight_shift}
                        onChange={(e) => setTemplateForm({ ...templateForm, is_overnight_shift: e.target.checked })}
                        className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                      />
                      <span className="text-sm font-medium text-gray-700">Overnight</span>
                    </label>
                  </div>
                </div>

                {/* Thresholds */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Late Threshold (minutes) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="120"
                      value={templateForm.late_threshold}
                      onChange={(e) => setTemplateForm({ ...templateForm, late_threshold: parseInt(e.target.value) || 15 })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Early Leave Threshold (minutes) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="120"
                      value={templateForm.early_leave_threshold}
                      onChange={(e) => setTemplateForm({ ...templateForm, early_leave_threshold: parseInt(e.target.value) || 15 })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>

                {/* Working Days */}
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
                          templateForm.working_days.includes(day)
                          ? 'bg-[#0073f4] text-white '
                          : 'bg-gray-200 text-gray-700'
                        }`}
                      >
                        {day}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Active Status */}
                <div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={templateForm.is_active}
                      onChange={(e) => setTemplateForm({ ...templateForm, is_active: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-gray-700">Template is active</span>
                  </label>
                  <p className="text-xs text-gray-500 ml-6">Inactive templates won't apply to attendance calculations</p>
                </div>
              </div>

              <div className="sticky bottom-0 bg-gray-50 px-6 py-4 flex justify-end gap-3 border-t">
                <button
                  onClick={() => {
                    setShowTemplateModal(false);
                    resetTemplateForm();
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveTemplate}
                  className="flex items-center gap-2 px-4 py-2 bg-[#FFB502] text-white rounded-lg transition-colors"
                >
                  <Save className="w-4 h-4" />
                  {selectedTemplate ? 'Update Template' : 'Create Template'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Assign Employees Modal */}
        {showAssignModal && selectedTemplate && (
          <AssignEmployeesModal
            template={selectedTemplate}
            employees={getUnassignedEmployees()}
            onClose={() => setShowAssignModal(false)}
            onAssign={handleAssignToTemplate}
          />
        )}

        {/* View Employees Modal */}
        {showViewEmployeesModal && selectedTemplate && (
          <ViewEmployeesModal
            template={selectedTemplate}
            onClose={() => setShowViewEmployeesModal(false)}
            onRemove={handleRemoveFromTemplate}
            onRefresh={fetchData}
          />
        )}

      </main>
    </div>
  );
}

// Assign Employees Modal Component
function AssignEmployeesModal({ template, employees, onClose, onAssign }) {
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredEmployees = employees.filter(emp => 
    emp.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    emp.employee_code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    emp.department?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleEmployee = (empId) => {
    setSelectedEmployees(prev => 
      prev.includes(empId) 
        ? prev.filter(id => id !== empId)
        : [...prev, empId]
    );
  };

  const selectAll = () => {
    setSelectedEmployees(filteredEmployees.map(e => e.id));
  };

  const deselectAll = () => {
    setSelectedEmployees([]);
  };

  return (
    <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="bg-white border-b px-6 py-4 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Assign Employees</h2>
            <p className="text-sm text-gray-600 mt-1">Template: {template.name}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-4 flex-1 overflow-y-auto">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search employees..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Selection Controls */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">
              {selectedEmployees.length} of {filteredEmployees.length} selected
            </span>
            <div className="flex gap-2">
              <button
                onClick={selectAll}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                Select All
              </button>
              <span className="text-gray-300">|</span>
              <button
                onClick={deselectAll}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                Deselect All
              </button>
            </div>
          </div>

          {/* Employee List */}
          <div className="space-y-2">
            {filteredEmployees.map(emp => (
              <label
                key={emp.id}
                className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
              >
                <input
                  type="checkbox"
                  checked={selectedEmployees.includes(emp.id)}
                  onChange={() => toggleEmployee(emp.id)}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                />
                <div className="flex-shrink-0 h-10 w-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                  {emp.full_name ? emp.full_name.charAt(0).toUpperCase() : 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900">{emp.full_name || emp.user_email}</p>
                  <p className="text-sm text-gray-500">
                    {emp.employee_code} • {emp.department || 'No Department'}
                  </p>
                </div>
              </label>
            ))}

            {filteredEmployees.length === 0 && (
              <div className="text-center py-8 text-gray-400">
                <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No employees found</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-gray-50 px-6 py-4 flex justify-end gap-3 border-t">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => onAssign(selectedEmployees)}
            disabled={selectedEmployees.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-[#ffb502] text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <UserPlus className="w-4 h-4" />
            Assign {selectedEmployees.length > 0 && `(${selectedEmployees.length})`}
          </button>
        </div>
      </div>
    </div>
  );
}

// View Employees Modal Component
function ViewEmployeesModal({ template, onClose, onRemove, onRefresh }) {
  const [searchQuery, setSearchQuery] = useState('');

  const assignedEmployees = template.assigned_employees || [];
  const filteredEmployees = assignedEmployees.filter(emp => 
    emp.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    emp.employee_code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    emp.department?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleRemove = async (empId) => {
    const result = await Swal.fire({
      title: 'Remove Employee?',
      text: 'This employee will no longer use this template',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, remove'
    });

    if (result.isConfirmed) {
      await onRemove(empId);
      await onRefresh();
      // Close modal if no more employees
      const remaining = assignedEmployees.filter(e => e.id !== empId);
      if (remaining.length === 0) {
        onClose();
      }
    }
  };

  return (
    <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="bg-white border-b px-6 py-4 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Assigned Employees</h2>
            <p className="text-sm text-gray-600 mt-1">Template: {template.name}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-4 flex-1 overflow-y-auto">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search assigned employees..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <p className="text-sm text-gray-600">
            {filteredEmployees.length} employee(s) assigned to this template
          </p>

          {/* Employee List */}
          <div className="space-y-2">
            {filteredEmployees.map(emp => (
              <div
                key={emp.id}
                className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="flex-shrink-0 h-10 w-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                    {emp.full_name ? emp.full_name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{emp.full_name}</p>
                    <p className="text-sm text-gray-500">
                      {emp.employee_code} • {emp.department || 'No Department'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleRemove(emp.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                >
                  <UserMinus className="w-4 h-4" />
                  Remove
                </button>
              </div>
            ))}

            {filteredEmployees.length === 0 && (
              <div className="text-center py-8 text-gray-400">
                <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No employees assigned</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-gray-50 px-6 py-4 flex justify-end border-t">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
