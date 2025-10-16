import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';
import API from '../../api.config';
import { Eye, Edit2, UserPlus, UserX, UserCheck, Search } from 'lucide-react';
import Swal from 'sweetalert2';

export default function EmployDetails() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL | ACTIVE | INACTIVE
  const [profileFilter, setProfileFilter] = useState('ALL'); // ALL | COMPLETE | INCOMPLETE
  const [roleFilter, setRoleFilter] = useState('ALL'); // ALL | HR | PROJECT_MANAGER | EMPLOYEE
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    const userData = API.getCurrentUser();
    setUser(userData);
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const employeesData = await API.getEmployees();
      setEmployees(employeesData);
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

  // Filter employees based on search term + dropdowns
  const filteredEmployees = employees
    .filter(emp => {
      const q = searchTerm.toLowerCase();
      return (
        emp.full_name?.toLowerCase().includes(q) ||
        emp.personal_email?.toLowerCase().includes(q) ||
        emp.designation?.toLowerCase().includes(q) ||
        emp.employee_code?.toLowerCase().includes(q)
      );
    })
    .filter(emp => {
      if (statusFilter === 'ALL') return true;
      if (statusFilter === 'ACTIVE') return !!emp.is_active;
      if (statusFilter === 'INACTIVE') return emp.is_active === false;
      return true;
    })
    .filter(emp => {
      if (profileFilter === 'ALL') return true;
      if (profileFilter === 'COMPLETE') return !!emp.is_profile_completed;
      if (profileFilter === 'INCOMPLETE') return emp.is_profile_completed === false;
      return true;
    })
    .filter(emp => {
      if (roleFilter === 'ALL') return true;
      const raw = (
        emp.user_role || emp.role || emp.role_display || ''
      )
        .toString()
        .trim()
        .toUpperCase();
      const key = raw.replace(/[\s-]+/g, '_');
      if (roleFilter === 'HR') return key.includes('HR');
      if (roleFilter === 'PROJECT_MANAGER') return key.includes('PROJECT_MANAGER');
      if (roleFilter === 'EMPLOYEE') return key.includes('EMPLOYEE');
      return true;
    });

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / pageSize));
    if (currentPage > totalPages) setCurrentPage(totalPages);
    if (currentPage < 1) setCurrentPage(1);
  }, [filteredEmployees.length]);

  const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedEmployees = filteredEmployees.slice(startIndex, endIndex);

  return (
    <div className="min-h-screen flex bg-gray-100">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <main className="flex-1 flex flex-col">
        <NavBar
          onMenuToggle={() => setCollapsed((v) => !v)}
          collapsed={collapsed}
          user={user}
          onLogout={handleLogout}
        />
        <div className="p-8">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold text-gray-800">Employee Details</h1>
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-br from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all shadow-lg"
            >
              <UserPlus className="w-5 h-5" />
              Create Employee Account
            </button>
          </div>

          {/* Search + Filters */}
          <div className="mb-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search by name, email, designation, or employee code..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className=" w-full sm:w-48 rounded-lg border border-gray-300 px-3 py-2 bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">All Accounts</option>
                  <option value="ACTIVE">Active Users</option>
                  <option value="INACTIVE">Inactive Users</option>
                </select>
                <select
                  value={profileFilter}
                  onChange={(e) => setProfileFilter(e.target.value)}
                  className=" w-full sm:w-56 rounded-lg border border-gray-300 px-3 py-2 bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">All Profiles</option>
                  <option value="COMPLETE">Complete Profile</option>
                  <option value="INCOMPLETE">Incomplete Profile</option>
                </select>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="w-full sm:w-56 rounded-lg border border-gray-300 px-3 py-2 bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">All Roles</option>
                  <option value="HR">HR</option>
                  <option value="PROJECT_MANAGER">Project Manager</option>
                  <option value="EMPLOYEE">Employee</option>
                </select>
              </div>
            </div>
          </div>

          {/* Employee Table */}
          {loading ? (
            <div className="text-center py-12">
              <p className="text-gray-600 text-lg">Loading employees...</p>
            </div>
          ) : filteredEmployees.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg shadow">
              <p className="text-gray-600 text-lg">
                {searchTerm ? 'No employees found matching your search' : 'No employees found'}
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-blue-500 to-purple-600 text-white">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold">Employee Code</th>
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
                    {paginatedEmployees.map((employee, index) => (
                      <tr 
                        key={employee.id} 
                        className={`hover:bg-gray-50 transition-colors ${
                          index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                        }`}
                      >
                        <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                          {employee.employee_code || 'N/A'}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          {employee.full_name || 'Not Provided'}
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
                          <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                            employee.is_active 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {employee.is_active ? '✓ Active' : '✗ Inactive'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                            employee.is_profile_completed 
                              ? 'bg-blue-100 text-blue-800' 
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
              
              {/* Summary */}
              <div className="bottom-0 w-full bg-gray-50 px-6 py-3 border-t border-gray-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <p className="text-sm text-gray-600">
                  Showing <span className="font-semibold">{filteredEmployees.length}</span> of{' '}
                  <span className="font-semibold">{employees.length}</span> employees
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className={`px-4 py-2 rounded border text-sm ${currentPage === 1 ? 'opacity-50 cursor-not-allowed rounded-lg' : ' bg-gradient-to-br from-blue-500 to-purple-600 text-white rounded-lg'}`}
                  >
                    Prev
                  </button>
                  <span className="text-sm text-gray-700">
                    Page <span className="font-semibold">{currentPage}</span> of <span className="font-semibold">{totalPages}</span>
                  </span>
                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className={`px-4 py-2 rounded border text-sm ${currentPage === totalPages ? 'opacity-50 cursor-not-allowed rounded-lg' : 'bg-gradient-to-br from-blue-500 to-purple-600 text-white rounded-lg'}`}
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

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

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-blue-500/50 to-purple-600/50 flex items-center justify-center z-50 p-4">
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
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="employee@company.com"
              required
            />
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
              className="flex-1 px-4 py-2 bg-gradient-to-br from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all disabled:opacity-50"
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
