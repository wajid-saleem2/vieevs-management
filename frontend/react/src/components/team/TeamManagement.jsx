import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';
import API from '../../api.config';
import { Users, Plus, X, UserPlus, Trash2, Eye, Edit } from 'lucide-react';
import Swal from 'sweetalert2';

export default function TeamManagement() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState(null);
  const [teams, setTeams] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [error, setError] = useState('');
  const [employeeSearchCreate, setEmployeeSearchCreate] = useState('');
  const [employeeSearchAdd, setEmployeeSearchAdd] = useState('');
  const [employeeInputCreate, setEmployeeInputCreate] = useState('');
  const [employeeListOpenCreate, setEmployeeListOpenCreate] = useState(false);
  const [employeeInputAdd, setEmployeeInputAdd] = useState('');
  const [employeeListOpenAdd, setEmployeeListOpenAdd] = useState(false);

  const [newTeam, setNewTeam] = useState({
    name: '',
    description: '',
    members: []
  });

  const [newMember, setNewMember] = useState({
    employee_id: '',
    role: 'Frontend Developer'
  });

  const roles = [
    'Team Lead',
    'Frontend Developer',
    'Backend Developer',
    'Full Stack Developer',
    'Designer',
    'Tester'
  ];

  useEffect(() => {
    const userData = API.getCurrentUser();
    setUser(userData);
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [teamsData, employeesData] = await Promise.all([
        API.getTeams(),
        API.getEmployees()
      ]);
      setTeams(teamsData);
      setEmployees(employeesData);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      setError('Failed to load data');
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

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const res = await API.createTeam(newTeam);
      setShowCreateModal(false);
      setNewTeam({ name: '', description: '', members: [] });
      fetchData();
      const successMsgCreate = (res && (res.message || res.detail)) || 'Team created successfully!';
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: successMsgCreate,
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (error) {
      console.error('Failed to create team:', error);
      setError(error.message || 'Failed to create team');
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to create team',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    }
  };

  const handleAddMemberToNewTeam = () => {
    if (!newMember.employee_id || !newMember.role) {
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: 'Please select an employee and role',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
      return;
    }

    const employee = employees.find(emp => emp.user === parseInt(newMember.employee_id));
    if (!employee) {
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: 'Employee not found',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
      return;
    }

    // Check if employee is already added
    if (newTeam.members.some(m => m.employee_id === parseInt(newMember.employee_id))) {
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: 'Employee already added to this team',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
      return;
    }

    setNewTeam(prev => ({
      ...prev,
      members: [...prev.members, {
        employee_id: parseInt(newMember.employee_id),
        role: newMember.role,
        employee: employee
      }]
    }));

    setNewMember({ employee_id: '', role: 'Frontend Developer' });
  };

  // Filter employees to show only those with "Employee" role and completed profile
  const employeeRoleUsers = employees.filter(emp => 
    (emp.user_role === 'Employee' || emp.user_role === 'EMPLOYEE') && 
    emp.is_profile_completed === true
  );

  const handleRemoveMemberFromNewTeam = (employeeId) => {
    setNewTeam(prev => ({
      ...prev,
      members: prev.members.filter(m => m.employee_id !== employeeId)
    }));
  };

  const handleAddMemberToExistingTeam = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const res = await API.addTeamMember(selectedTeam.id, {
        employee_id: parseInt(newMember.employee_id),
        role: newMember.role
      });
      setShowAddMemberModal(false);
      setSelectedTeam(null);
      setNewMember({ employee_id: '', role: 'Frontend Developer' });
      fetchData();
      const successMsgAdd = (res && (res.message || res.detail)) || 'Member added successfully!';
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: successMsgAdd,
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (error) {
      console.error('Failed to add member:', error);
      setError(error.message || 'Failed to add member');
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to add member',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    }
  };

  const handleRemoveMember = async (teamId, memberId) => {
    const result = await Swal.fire({
      title: 'Remove member?',
      text: 'Are you sure you want to remove this member?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, remove',
    });
    if (!result.isConfirmed) return;

    try {
      const res = await API.removeTeamMember(teamId, memberId);
      
      // Refresh all teams data
      const teamsData = await API.getTeams();
      setTeams(teamsData);
      
      // Update the selected team in the modal with fresh data
      if (selectedTeam && selectedTeam.id === teamId) {
        const updatedTeam = teamsData.find(team => team.id === teamId);
        setSelectedTeam(updatedTeam);
      }
      
      const successMsgRemove = (res && (res.message || res.detail)) || 'Member removed successfully!';
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: successMsgRemove,
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (error) {
      console.error('Failed to remove member:', error);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to remove member',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    }
  };

  const handleDeleteTeam = async (teamId) => {
    const result = await Swal.fire({
      title: 'Delete team?',
      text: 'Are you sure you want to delete this team?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, delete',
    });
    if (!result.isConfirmed) return;

    try {
      const res = await API.deleteTeam(teamId);
      fetchData();
      const successMsgDelete = (res && (res.message || res.detail)) || 'Team deleted successfully!';
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: successMsgDelete,
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (error) {
      console.error('Failed to delete team:', error);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to delete team',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    }
  };

  const filteredTeams = teams.filter(team =>
    team.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    team.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
            <p className="text-lg text-gray-600">Loading teams...</p>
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
          <div className="mb-6 flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <Users className="w-8 h-8 text-blue-600" />
                Team Management
              </h1>
              <p className="text-gray-600 mt-1">Manage teams and assign members</p>
            </div>
            {(user?.role === 'HR' || user?.role === 'ADMIN' || user?.role === 'PM' || user?.is_superuser) && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-br from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all"
              >
                <Plus className="w-5 h-5" />
                Create Team
              </button>
            )}
          </div>

          {/* Search Bar */}
          <div className="mb-6">
            <input
              type="text"
              placeholder="Search teams..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Teams Table */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="max-h-[65vh] overflow-y-auto">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-blue-500 to-purple-600 text-white">
                    <tr>
                      <th className="px-6 py-3 text-left text-sm font-semibold">Team</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold">Members</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold">Status</th>
                      <th className="px-6 py-3 text-center text-sm font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredTeams.map((team, index) => (
                      <tr key={team.id} className={`hover:bg-gray-50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                        <td className="px-6 py-4 text-sm text-gray-900 font-medium">{team.name}</td>
                        <td className="px-6 py-4 text-sm text-gray-700">{team.member_count} member{team.member_count !== 1 ? 's' : ''}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${team.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                            {team.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          {(user?.role === 'HR' || user?.role === 'ADMIN' || user?.role === 'PM' || user?.is_superuser) ? (
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => { setSelectedTeam(team); setShowViewModal(true); }}
                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                title="View"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => { setSelectedTeam(team); setShowAddMemberModal(true); }}
                                className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                                title="Add Member"
                              >
                                <UserPlus className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteTeam(team.id)}
                                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                title="Delete Team"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <div className="text-center text-xs text-gray-400">No actions</div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {filteredTeams.length === 0 && (
            <div className="text-center py-12">
              <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">No teams found</p>
            </div>
          )}
        </div>
      </main>

      {/* Create Team Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-gradient-to-br from-blue-500/50 to-purple-600/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-gray-800">Create New Team</h2>
                <button
                  onClick={() => {
                    setShowCreateModal(false);
                    setNewTeam({ name: '', description: '', members: [] });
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

              <form onSubmit={handleCreateTeam}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Team Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={newTeam.name}
                      onChange={(e) => setNewTeam(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description
                    </label>
                    <textarea
                      value={newTeam.description}
                      onChange={(e) => setNewTeam(prev => ({ ...prev, description: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      rows={3}
                    />
                  </div>

                  {/* Add Members Section */}
                  <div className="border-t pt-4">
                    <h3 className="text-lg font-semibold text-gray-800 mb-3">Add Team Members</h3>
                    <p className="text-sm text-blue-600 mb-3 flex items-center gap-2">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg>
                      Only employees with completed profiles are available
                    </p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                      <div className="relative">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Employee</label>
                        <input
                          type="text"
                          value={employeeInputCreate}
                          onChange={(e) => { setEmployeeInputCreate(e.target.value); setEmployeeListOpenCreate(true); }}
                          onFocus={() => setEmployeeListOpenCreate(true)}
                          onBlur={() => setTimeout(() => setEmployeeListOpenCreate(false), 150)}
                          placeholder="Search employees by name, email, or code..."
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        {employeeListOpenCreate && (
                          <div className="absolute z-10 mt-1 w-full max-h-56 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow">
                            {employeeRoleUsers
                              .filter((emp) => {
                                const q = employeeInputCreate.trim().toLowerCase();
                                if (!q) return true;
                                const hay = `${emp.full_name || ''} ${emp.user_email || ''} ${emp.employee_code || ''}`.toLowerCase();
                                return hay.includes(q);
                              })
                              .slice(0, 50)
                              .map((emp) => (
                                <button
                                  type="button"
                                  key={emp.user}
                                  onMouseDown={() => {
                                    setNewMember(prev => ({ ...prev, employee_id: String(emp.user) }));
                                    setEmployeeInputCreate(emp.full_name || emp.user_email);
                                    setEmployeeListOpenCreate(false);
                                  }}
                                  className={`block w-full text-left px-3 py-2 hover:bg-gray-50 ${String(newMember.employee_id) === String(emp.user) ? 'bg-blue-50' : ''}`}
                                >
                                  <div className="text-sm font-medium text-gray-800">{emp.full_name || emp.user_email}</div>
                                  <div className="text-xs text-gray-500">{emp.user_email}{emp.employee_code ? ` • ${emp.employee_code}` : ''}</div>
                                </button>
                              ))}
                            {employeeRoleUsers.length === 0 && (
                              <div className="px-3 py-2 text-sm text-gray-500">
                                <p className="font-medium">No employees available</p>
                                <p className="text-xs mt-1">Only employees with completed profiles are shown</p>
                              </div>
                            )}
                          </div>
                        )}
                        {newMember.employee_id && (
                          <p className="mt-2 text-xs text-gray-500">Selected ID: {newMember.employee_id}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Role</label>
                        <select
                          value={newMember.role}
                          onChange={(e) => setNewMember(prev => ({ ...prev, role: e.target.value }))}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          {roles.map((role) => (
                            <option key={role} value={role}>{role}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddMemberToNewTeam}
                      className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                    >
                      <Plus className="w-4 h-4 inline mr-2" />
                      Add Member
                    </button>

                    {/* Members List */}
                    {newTeam.members.length > 0 && (
                      <div className="mt-4 space-y-2">
                        <h4 className="text-sm font-semibold text-gray-700">Added Members:</h4>
                        {newTeam.members.map((member) => (
                          <div key={member.employee_id} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                            <div>
                              <p className="text-sm font-medium text-gray-800">
                                {member.employee.full_name}
                              </p>
                              <p className="text-xs text-gray-500">{member.role}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveMemberFromNewTeam(member.employee_id)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateModal(false);
                      setNewTeam({ name: '', description: '', members: [] });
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
                    Create Team
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Add Member to Existing Team Modal */}
      {showAddMemberModal && selectedTeam && (
        <div className="fixed inset-0 bg-gradient-to-br from-blue-500/50 to-purple-600/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-800">Add Member to {selectedTeam.name}</h2>
                <button
                  onClick={() => {
                    setShowAddMemberModal(false);
                    setSelectedTeam(null);
                    setNewMember({ employee_id: '', role: 'Frontend Developer' });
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

              <p className="mb-4 text-sm text-blue-600 flex items-center gap-2">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                Only employees with completed profiles are available
              </p>

              <form onSubmit={handleAddMemberToExistingTeam}>
                <div className="space-y-4">
                  <div className="relative">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Employee <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={employeeSearchAdd}
                      onChange={(e) => { setEmployeeSearchAdd(e.target.value); setEmployeeListOpenAdd(true); }}
                      onFocus={() => setEmployeeListOpenAdd(true)}
                      onBlur={() => setTimeout(() => setEmployeeListOpenAdd(false), 150)}
                      placeholder="Search employees by name, email, or code..."
                      className="w-full mb-2 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    {employeeListOpenAdd && (
                      <div className="absolute z-10 mt-1 w-full max-h-56 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow">
                        {employeeRoleUsers
                          .filter((emp) => {
                            const q = employeeSearchAdd.trim().toLowerCase();
                            if (!q) return true;
                            const hay = `${emp.full_name || ''} ${emp.user_email || ''} ${emp.employee_code || ''}`.toLowerCase();
                            return hay.includes(q);
                          })
                          .slice(0, 50)
                          .map((emp) => (
                            <button
                              type="button"
                              key={emp.user}
                              onMouseDown={() => {
                                setNewMember(prev => ({ ...prev, employee_id: String(emp.user) }));
                                setEmployeeSearchAdd(emp.full_name || emp.user_email);
                                setEmployeeListOpenAdd(false);
                              }}
                              className={`block w-full text-left px-3 py-2 hover:bg-gray-50 ${String(newMember.employee_id) === String(emp.user) ? 'bg-blue-50' : ''}`}
                            >
                              <div className="text-sm font-medium text-gray-800">{emp.full_name || emp.user_email}</div>
                              <div className="text-xs text-gray-500">{emp.user_email}{emp.employee_code ? ` • ${emp.employee_code}` : ''}</div>
                            </button>
                          ))}
                        {employeeRoleUsers.length === 0 && (
                          <div className="px-3 py-2 text-sm text-gray-500">
                            <p className="font-medium">No employees available</p>
                            <p className="text-xs mt-1">Only employees with completed profiles are shown</p>
                          </div>
                        )}
                      </div>
                    )}
                    {newMember.employee_id && (
                      <p className="mt-2 text-xs text-gray-500">Selected ID: {newMember.employee_id}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Role <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={newMember.role}
                      onChange={(e) => setNewMember(prev => ({ ...prev, role: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      {roles.map((role) => (
                        <option key={role} value={role}>{role}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddMemberModal(false);
                      setSelectedTeam(null);
                      setNewMember({ employee_id: '', role: 'Frontend Developer' });
                      setError('');
                    }}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                  >
                    Add Member
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* View Team Details Modal */}
      {showViewModal && selectedTeam && (
        <div className="fixed inset-0 bg-gradient-to-br from-blue-500/50 to-purple-600/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">{selectedTeam.name}</h2>
                  <p className="text-sm text-gray-500 mt-1">
                    {selectedTeam.member_count} member{selectedTeam.member_count !== 1 ? 's' : ''}
                  </p>
                </div>
                <button
                  onClick={() => { setShowViewModal(false); setSelectedTeam(null); }}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex items-center gap-2 mb-4">
                <span className={`px-2 py-1 text-xs rounded-full ${selectedTeam.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {selectedTeam.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>

              {selectedTeam.description && (
                <p className="text-gray-700 mb-4">{selectedTeam.description}</p>
              )}

              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-2">Team Members</h4>
                {selectedTeam.members && selectedTeam.members.length > 0 ? (
                  <div className="max-h-60 overflow-y-auto">
                    <div className="overflow-x-auto">
                      <table className="min-w-full text-sm">
                        <thead className="bg-gradient-to-br from-blue-500 to-purple-600 ">
                          <tr className="text-left text-white">
                            <th className="px-4 py-2 font-semibold">Name</th>
                            <th className="px-4 py-2 font-semibold">Role</th>
                            <th className="px-4 py-2 font-semibold">Employee Code</th>
                            <th className="px-4 py-2 font-semibold">Designation</th>
                            <th className="px-4 py-2 font-semibold text-center">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {selectedTeam.members.map((member) => (
                            <tr key={member.id} className="bg-white hover:bg-gray-50">
                              <td className="px-4 py-2 text-gray-800">
                                {member.employee?.full_name || member.employee?.username || member.employee?.email || 'N/A'}
                              </td>
                              <td className="px-4 py-2">
                                <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded">
                                  {member.role}
                                </span>
                              </td>
                              <td className="px-4 py-2 text-gray-700">
                                {member.employee?.employee_code || 'N/A'}
                              </td>
                              <td className="px-4 py-2 text-gray-700">
                                {member.employee?.designation || 'N/A'}
                              </td>
                              <td className="px-4 py-2 text-center">
                                {(user?.role === 'HR' || user?.role === 'ADMIN' || user?.role === 'PM' || user?.is_superuser) ? (
                                  <button
                                    onClick={() => handleRemoveMember(selectedTeam.id, member.id)}
                                    className="inline-flex items-center p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                    title="Remove member"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                ) : (
                                  <span className="text-xs text-gray-400">-</span>
                                )}
                              </td>
                              {/*
                              <p>
                                <span className="font-medium">Email:</span> {member.employee?.email || 'N/A'}
                              </p>
                              {member.employee?.employee_code && (
                                <p>
                                  <span className="font-medium">Employee Code:</span> {member.employee.employee_code}
                                </p>
                              )}
                              {member.employee?.designation && (
                                <p>
                                  <span className="font-medium">Designation:</span> {member.employee.designation}
                                </p>
                              )}
                              {member.employee?.department && (
                                <p>
                                  <span className="font-medium">Department:</span> {member.employee.department}
                                </p>
                              )}
                              <p>
                                <span className="font-medium">Profile:</span> {member.employee?.is_profile_completed ? '✓ Completed' : '✗ Incomplete'}
                              </p>
                              */}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-400 italic">No members yet</p>
                )}
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => { setShowViewModal(false); setSelectedTeam(null); }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
