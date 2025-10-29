import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../api.config';
import { Eye, Edit2, UserPlus, UserX, UserCheck, Search, Plus, SlidersHorizontal, ChevronLeft, ChevronRight, Users } from 'lucide-react';
import Swal from 'sweetalert2';

export default function EmployDetails() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL | ACTIVE | INACTIVE
  const [profileFilter, setProfileFilter] = useState('ALL'); // ALL | COMPLETE | INCOMPLETE
  const [roleFilter, setRoleFilter] = useState('ALL'); // ALL | HR | PROJECT_MANAGER | EMPLOYEE
  const [showFilterModal, setShowFilterModal] = useState(false);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  
  // Debounce search
  const searchDebounceRef = useRef(null);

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

  const getInitials = (name) => {
    if (!name) return '?';
    const parts = name.trim().split(/\s+/).slice(0, 2);
    return parts.map(p => p[0]?.toUpperCase() || '').join('') || '?';
  };

  useEffect(() => {
    const userData = API.getCurrentUser();
    setUser(userData);
  }, []);
  
  useEffect(() => {
    if (user) {
      fetchEmployees();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, currentPage, pageSize]);
  
  // Debounced search
  useEffect(() => {
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }
    searchDebounceRef.current = setTimeout(() => {
      if (user) {
        setCurrentPage(1);
        fetchEmployees();
      }
    }, 500);
    return () => {
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  // Refetch when any filter toggles (no debounce for snappy UX)
  useEffect(() => {
    if (!user) return;
    setCurrentPage(1);
    fetchEmployees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, profileFilter, roleFilter]);

  const fetchEmployees = async () => {
    const isInitialLoad = employees.length === 0;
    if (isInitialLoad) {
      setLoading(true);
    } else {
      setFetching(true);
    }
    
    try {
      const params = { page: currentPage, page_size: pageSize };
      if (searchTerm.trim()) params.search = searchTerm.trim();
      // Map UI filters to server-side filters
      if (statusFilter !== 'ALL') {
        params['user__is_active'] = statusFilter === 'ACTIVE' ? 'true' : 'false';
      }
      if (profileFilter !== 'ALL') {
        params['is_profile_completed'] = profileFilter === 'COMPLETE' ? 'true' : 'false';
      }
      if (roleFilter !== 'ALL') {
        params['user__role'] = roleFilter; // HR | PROJECT_MANAGER | EMPLOYEE
      }
      
      const response = await API.getEmployees(params);
      
      // Handle paginated response
      if (response.results) {
        setEmployees(response.results);
        setTotalCount(response.count || 0);
      } else {
        // Fallback for non-paginated response
        setEmployees(response);
        setTotalCount(response.length || 0);
      }
    } catch (error) {
      console.error('Failed to fetch employees:', error);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to load employees',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } finally {
      setLoading(false);
      setFetching(false);
    }
  };



  const handleViewDetails = (employee) => {
    // Navigate to employee profile page
    navigate(`/employee/${employee.id}`);
  };

  const handleEditEmployee = (employee) => {
    // Navigate to edit employee page
    navigate(`/employee/edit/${employee.id}`);
  };

  const handleToggleActive = async (employee) => {
    const action = employee.is_active ? 'deactivate' : 'activate';
    const result = await Swal.fire({
      title: employee.is_active ? 'Deactivate employee?' : 'Activate employee?',
      text: employee.is_active 
        ? `Are you sure you want to deactivate ${employee.full_name}? They will not be able to login.`
        : `Are you sure you want to activate ${employee.full_name}? They will be able to login again.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: employee.is_active ? 'Yes, deactivate' : 'Yes, activate',
    });
    if (!result.isConfirmed) return;

    try {
      const res = await API.updateUser(employee.user, { is_active: !employee.is_active });
      const successMsg = (res && (res.message || res.detail)) || `Employee ${action}d successfully`;
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: successMsg,
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
      fetchEmployees();
    } catch (error) {
      console.error(`Failed to ${action} employee:`, error);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || `Failed to ${action} employee`,
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    }
  };

  // Calculate pagination info
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const startIndex = (currentPage - 1) * pageSize + 1;
  const endIndex = Math.min(currentPage * pageSize, totalCount);
  const canPrev = currentPage > 1;
  const canNext = currentPage < totalPages;

  return (
        <div className="p-8">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
              <Users className="w-8 h-8 text-blue-600" />
              Employee Details
            </h1>
          </div>

          {/* Persistent Search Bar */}
          <div className="mb-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#FFB502] w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search by name, email, designation, or employee ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FFB502] bg-white"
                />
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="flex items-center gap-3 px-6 py-3 bg-[#FFB502] hover:bg-[#FF9602] text-white rounded-lg transition-colors shadow-lg hover:brightness-95"
                >
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full border-2 border-white bg-transparent">
                    <Plus className="w-4 h-4 text-white" />
                  </span>
                  Add New Employee
                </button>
                <button
                  type="button"
                  onClick={() => setShowFilterModal(true)}
                  className="flex items-center gap-2 px-5 py-3 rounded-lg bg-[#eaf3ff] text-gray-900 border border-[#cfe3ff] hover:bg-[#ddecff]"
                >
                  <SlidersHorizontal className="w-5 h-5" />
                  <span className="font-semibold">Filter</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setSearchTerm(''); setStatusFilter('ALL'); setProfileFilter('ALL'); setRoleFilter('ALL'); }}
                  className="px-4 py-3 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100"
                >
                  Clear Filters
                </button>
              </div>
            </div>
          </div>

          {/* Filter Modal Triggered by Filter button */}
          {showFilterModal && (
            <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-semibold text-gray-800">Filter</h3>
                  <button onClick={() => setShowFilterModal(false)} className="px-3 py-1 rounded-md border text-gray-700 hover:bg-gray-100">Close</button>
                </div>
                <div className="space-y-6">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#FFB502] w-5 h-5" />
                    <input
                      type="text"
                      placeholder="Search by name, email, designation, or employee ID..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <p className="text-sm font-medium text-gray-700 mb-2">Account Status</p>
                      <label className="flex items-center gap-2 mb-2">
                        <input
                          type="checkbox"
                          checked={statusFilter === 'ACTIVE'}
                          onChange={() => setStatusFilter(statusFilter === 'ACTIVE' ? 'ALL' : 'ACTIVE')}
                        />
                        <span>Active Users</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={statusFilter === 'INACTIVE'}
                          onChange={() => setStatusFilter(statusFilter === 'INACTIVE' ? 'ALL' : 'INACTIVE')}
                        />
                        <span>Inactive Users</span>
                      </label>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-700 mb-2">Profile Status</p>
                      <label className="flex items-center gap-2 mb-2">
                        <input
                          type="checkbox"
                          checked={profileFilter === 'COMPLETE'}
                          onChange={() => setProfileFilter(profileFilter === 'COMPLETE' ? 'ALL' : 'COMPLETE')}
                        />
                        <span>Complete Profile</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={profileFilter === 'INCOMPLETE'}
                          onChange={() => setProfileFilter(profileFilter === 'INCOMPLETE' ? 'ALL' : 'INCOMPLETE')}
                        />
                        <span>Incomplete Profile</span>
                      </label>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-sm font-medium text-gray-700 mb-2">Role</p>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={roleFilter === 'HR'}
                            onChange={() => setRoleFilter(roleFilter === 'HR' ? 'ALL' : 'HR')}
                          />
                          <span>HR</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={roleFilter === 'PROJECT_MANAGER'}
                            onChange={() => setRoleFilter(roleFilter === 'PROJECT_MANAGER' ? 'ALL' : 'PROJECT_MANAGER')}
                          />
                          <span>Project Manager</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={roleFilter === 'EMPLOYEE'}
                            onChange={() => setRoleFilter(roleFilter === 'EMPLOYEE' ? 'ALL' : 'EMPLOYEE')}
                          />
                          <span>Employee</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={roleFilter === 'ALL'}
                            onChange={() => setRoleFilter('ALL')}
                          />
                          <span>All Roles</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-6 flex items-center justify-between">
                  <button
                    onClick={() => { setSearchTerm(''); setStatusFilter('ALL'); setProfileFilter('ALL'); setRoleFilter('ALL'); }}
                    className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100"
                  >
                    Clear Filters
                  </button>
                  <div className="flex items-center gap-2">
                    <button onClick={() => setShowFilterModal(false)} className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100">Cancel</button>
                    <button
                      onClick={async () => {
                        await fetchEmployees();
                        setShowFilterModal(false);
                      }}
                      className="px-4 py-2 rounded-lg bg-[#0077ff] text-white"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Employee Table */}
          {loading ? (
            <div className="text-center py-12">
              <p className="text-gray-600 text-lg">Loading employees...</p>
            </div>
          ) : employees.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg shadow">
              <p className="text-gray-600 text-lg">
                {searchTerm ? 'No employees found matching your search' : 'No employees found'}
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-[#0077ff] text-white">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold">Employee ID</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold">Name</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold">Designation</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold">Email</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold">Phone</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold">Role</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold">Account Status</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold">Profile Status</th>
                      <th className="px-6 py-4 text-center text-sm font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {employees.map((employee, index) => (
                      <tr 
                        key={employee.id} 
                        className={` transition-colors ${
                          index % 2 === 0 ? 'bg-white' : 'bg-[#e4f1ff]'
                        }`}
                      >
                        <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                          {employee.employee_code || 'N/A'}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          <div className="flex items-center gap-3">
                            {getAvatarUrl(employee) ? (
                              <img
                                src={getAvatarUrl(employee)}
                                alt={employee.full_name || 'Profile'}
                                className="w-9 h-9 rounded-full object-cover border"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-semibold border">
                                {getInitials(employee.full_name)}
                              </div>
                            )}
                            <span>{employee.full_name || 'Not Provided'}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700">
                          {employee.designation || 'Not Assigned'}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700">
                          {employee.personal_email || 'N/A'}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700">
                          {employee.phone_number || 'N/A'}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700">
                          {employee.user_role || 'N/A'}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-md ${
                            employee.is_active 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {employee.is_active ? '✓ Active' : '✗ Inactive'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-md ${
                            employee.is_profile_completed 
                              ? 'bg-[#a6d0ff] text-blue-800' 
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {employee.is_profile_completed ? 'Complete' : 'Incomplete'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleViewDetails(employee)}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="View Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleEditEmployee(employee)}
                              className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                              title="Edit Employee"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleToggleActive(employee)}
                              className={`p-2 rounded-lg transition-colors ${
                                employee.is_active 
                                  ? 'text-red-600 hover:bg-red-50' 
                                  : 'text-green-600 hover:bg-green-50'
                              }`}
                              title={employee.is_active ? 'Deactivate Employee' : 'Activate Employee'}
                            >
                              {employee.is_active ? (
                                <UserX className="w-4 h-4" />
                              ) : (
                                <UserCheck className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              {/* Pagination controls (aligned with SalaryManagement) */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t bg-white">
                <div className="text-sm text-gray-700">
                  Showing <span className="font-medium">{totalCount > 0 ? startIndex : 0}</span> to{' '}
                  <span className="font-medium">{endIndex}</span> of <span className="font-medium">{totalCount}</span> employees
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-sm text-gray-700">Rows per page:</label>
                  <select
                    value={pageSize}
                    onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
                    className="px-2 py-1 border border-gray-300 rounded-md text-sm text-white bg-[#0075f9]"
                  >
                    {[10, 25, 50, 100].map(size => (
                      <option className="text-gray-700 bg-white" key={size} value={size}>{size}</option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1 ml-2">
                    <button onClick={() => setCurrentPage(1)} disabled={!canPrev || fetching} className="px-2 py-1 border bg-[#FFB502] text-white rounded disabled:opacity-50" title="First">«</button>
                    <button onClick={() => canPrev && !fetching && setCurrentPage(currentPage - 1)} disabled={!canPrev || fetching} className="px-2 py-1 border bg-[#0075f9] text-white rounded disabled:opacity-50" title="Previous">‹</button>
                    <span className="px-2 text-sm">Page {currentPage} of {totalPages}</span>
                    <button onClick={() => canNext && !fetching && setCurrentPage(currentPage + 1)} disabled={!canNext || fetching} className="px-2 py-1 border bg-[#0075f9] text-white rounded disabled:opacity-50" title="Next">›</button>
                    <button onClick={() => setCurrentPage(totalPages)} disabled={!canNext || fetching} className="px-2 py-1 border bg-[#FFB502] text-white rounded disabled:opacity-50" title="Last">»</button>
                  </div>
                </div>
              </div>
            </div>
          )}


      {/* Create Employee Modal */}
      {showCreateModal && (
        <CreateEmployeeModal 
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            fetchEmployees();
          }}
        />
      )}
    </div>
  );
}

// Create Employee Modal Component
function CreateEmployeeModal({ onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    role: 'EMPLOYEE',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const COMPANY_EMAIL_DOMAIN = '@veeivs.com';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!formData.email || !formData.password || !formData.confirmPassword) {
      setError('All fields are required');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setLoading(true);
    try {
      const res = await API.createUser({
        email: formData.email,
        password: formData.password,
        role: formData.role,
      });
      const successMsg = (res && (res.message || res.detail)) || 'Employee account created successfully! User will need to complete their profile.';
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: successMsg,
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
      onSuccess();
    } catch (error) {
      console.error('Failed to create user:', error);
      setError(error.message || 'Failed to create employee account');
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to create employee account',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const emailLocalPart = formData.email ? formData.email.replace(/@.*/, '') : '';
  const fullEmailPreview = emailLocalPart ? `${emailLocalPart}${COMPANY_EMAIL_DOMAIN}` : `username${COMPANY_EMAIL_DOMAIN}`;

  return (
    <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Create Employee Account</h2>
        
        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email <span className="text-red-500">*</span>
            </label>
            <div className="flex rounded-lg border border-gray-300 overflow-hidden focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500">
              <input
                type="text"
                value={emailLocalPart}
                onChange={(e) => {
                  const value = e.target.value.replace(/\s/g, '').split('@')[0];
                  setFormData((prev) => ({
                    ...prev,
                    email: value ? `${value}${COMPANY_EMAIL_DOMAIN}` : '',
                  }));
                }}
                className="flex-1 px-4 py-2 outline-none"
                placeholder="username"
                required
              />
              <span className="px-3 py-2 bg-gray-100 border-l border-gray-300 text-gray-600 text-sm" aria-hidden>
                {COMPANY_EMAIL_DOMAIN}
              </span>
            </div>
            <p className="mt-1 text-xs text-gray-500">Full email: {fullEmailPreview}</p>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Role <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 "
            >
              <option value="EMPLOYEE">Employee</option>
              <option value="PROJECT_MANAGER">Project Manager</option>
              <option value="HR">HR Manager</option>
            </select>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Password <span className="text-red-500">*</span>
            </label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Min. 8 characters"
              required
            />
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Confirm Password <span className="text-red-500">*</span>
            </label>
            <input
              type="password"
              value={formData.confirmPassword}
              onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Re-enter password"
              required
            />
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-[#0077ff] text-white rounded-lg hover:bg-[#0044ff] transition-all disabled:opacity-50"
              disabled={loading}
            >
              {loading ? 'Creating...' : 'Create Account'}
            </button>
          </div>
        </form>

        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-xs text-blue-800">
            <strong>Note:</strong> After creating the account, the employee will receive login credentials 
            and must complete their profile on first login.
          </p>
        </div>
      </div>
    </div>
  );
}
