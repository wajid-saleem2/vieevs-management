import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';
import API from '../../api.config';
import { FolderKanban, Plus, X, Trash2, Edit, Eye } from 'lucide-react';
import Swal from 'sweetalert2';

export default function ProjectManagement() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState(null);
  const [projects, setProjects] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [error, setError] = useState('');

  const [projectForm, setProjectForm] = useState({
    name: '',
    description: '',
    team_id: '',
    start_date: '',
    deadline: '',
    status: 'Planning'
  });
  const [createTeamQuery, setCreateTeamQuery] = useState('');
  const [editTeamQuery, setEditTeamQuery] = useState('');
  const [showCreateTeamDropdown, setShowCreateTeamDropdown] = useState(false);
  const [showEditTeamDropdown, setShowEditTeamDropdown] = useState(false);

  const statusOptions = [
    'Planning',
    'In Progress',
    'On Hold',
    'Completed',
    'Cancelled'
  ];

  const statusColors = {
    'Planning': 'bg-blue-100 text-blue-700 rounded-md',
    'In Progress': 'bg-yellow-100 text-yellow-700 rounded-md',
    'On Hold': 'bg-orange-100 text-orange-700 rounded-md',
    'Completed': 'bg-green-100 text-green-700 rounded-md',
    'Cancelled': 'bg-red-100 text-red-700 rounded-md'
  };

  useEffect(() => {
    const userData = API.getCurrentUser();
    setUser(userData);
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [projectsData, teamsData] = await Promise.all([
        API.getProjects(),
        API.getTeams()
      ]);
      setProjects(projectsData);
      setTeams(teamsData);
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

  const handleCreateProject = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const res = await API.createProject({
        ...projectForm,
        team_id: parseInt(projectForm.team_id)
      });
      setShowCreateModal(false);
      resetForm();
      fetchData();
      const successMsg = (res && (res.message || res.detail)) || 'Project created successfully!';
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
      console.error('Failed to create project:', error);
      setError(error.message || 'Failed to create project');
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to create project',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    }
  };

  const handleUpdateProject = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const updateData = { ...projectForm };
      if (updateData.team_id) {
        updateData.team_id = parseInt(updateData.team_id);
      }
      
      const res = await API.updateProject(selectedProject.id, updateData);
      setShowEditModal(false);
      setSelectedProject(null);
      resetForm();
      fetchData();
      const successMsg = (res && (res.message || res.detail)) || 'Project updated successfully!';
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
      console.error('Failed to update project:', error);
      setError(error.message || 'Failed to update project');
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to update project',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    }
  };

  const handleDeleteProject = async (projectId) => {
    const result = await Swal.fire({
      title: 'Delete project?',
      text: 'Are you sure you want to delete this project?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, delete',
    });
    if (!result.isConfirmed) return;

    try {
      const res = await API.deleteProject(projectId);
      fetchData();
      const successMsg = (res && (res.message || res.detail)) || 'Project deleted successfully!';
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
      console.error('Failed to delete project:', error);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to delete project',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    }
  };

  const handleEditClick = (project) => {
    setSelectedProject(project);
    setProjectForm({
      name: project.name,
      description: project.description,
      team_id: project.team.id.toString(),
      start_date: project.start_date,
      deadline: project.deadline,
      status: project.status
    });
    setEditTeamQuery(project.team.name || '');
    setShowEditModal(true);
  };

  const resetForm = () => {
    setProjectForm({
      name: '',
      description: '',
      team_id: '',
      start_date: '',
      deadline: '',
      status: 'Planning'
    });
  };

  const filteredProjects = projects.filter(project => {
    const matchesSearch = project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         project.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'all' || project.status === filterStatus;
    return matchesSearch && matchesStatus;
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
            <p className="text-lg text-gray-600">Loading projects...</p>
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
                <FolderKanban className="w-8 h-8 text-blue-600" />
                Project Management
              </h1>
              <p className="text-gray-600 mt-1">Manage projects and assign to teams</p>
            </div>
            {(user?.role === 'HR' || user?.role === 'ADMIN' || user?.role === 'PM' || user?.is_superuser) && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-[#ffb634] text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all"
              >
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full border-2 border-white bg-transparent">
                  <Plus className="w-5 h-5" />
                </span>

                Create Project
              </button>
            )}
          </div>

          {/* Search and Filter */}
          <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Search projects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Status</option>
              {statusOptions.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          {/* Projects Table */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="max-h-[65vh] overflow-y-auto">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-[#0077FF] text-white">
                    <tr>
                      <th className="px-6 py-3 text-left text-sm font-semibold">Project</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold">Team</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold">Status</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold">Start</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold">Deadline</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold">Tasks</th>
                      <th className="px-6 py-3 text-center text-sm font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredProjects.map((project, index) => (
                      <tr key={project.id} className={`text-sm font-medium hover:bg-gray-50 transition-colors justify-center items-center ${index % 2 === 0 ? 'bg-white' : 'bg-blue-100'}`}>
                        <td className="px-6 py-4 text-sm text-gray-900 font-medium line-clamp-1" title={project.name}>{project.name}</td>
                        <td className="px-6 py-4 text-sm text-gray-700">{project.team.name}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex px-4 py-2 text-xs font-semibold rounded-full ${statusColors[project.status]}`}>
                            {project.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700">{new Date(project.start_date).toLocaleDateString()}</td>
                        <td className="px-6 py-4 text-sm text-gray-700">{new Date(project.deadline).toLocaleDateString()}</td>
                        <td className="px-6 py-4 text-sm text-gray-700">{project.task_count}</td>
                        <td className="px-6 py-4">
                          {(user?.role === 'HR' || user?.role === 'ADMIN' || user?.role === 'PM' || user?.is_superuser) ? (
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => navigate(`/project/${project.id}`)}
                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                title="View Details"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleEditClick(project)}
                                className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                                title="Edit"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteProject(project.id)}
                                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center">
                              <button
                                onClick={() => navigate(`/project/${project.id}`)}
                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                title="View Details"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {filteredProjects.length === 0 && (
            <div className="text-center py-12">
              <FolderKanban className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">No projects found</p>
            </div>
          )}
        </div>
      </main>

      {/* Create Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-gray-800">Create New Project</h2>
                <button
                  onClick={() => {
                    setShowCreateModal(false);
                    resetForm();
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

              <form onSubmit={handleCreateProject}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Project Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={projectForm.name}
                      onChange={(e) => setProjectForm(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={projectForm.description}
                      onChange={(e) => setProjectForm(prev => ({ ...prev, description: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      rows={4}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Assign to Team <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={createTeamQuery}
                        onChange={(e) => {
                          setCreateTeamQuery(e.target.value);
                          setShowCreateTeamDropdown(true);
                        }}
                        onFocus={() => setShowCreateTeamDropdown(true)}
                        placeholder="Search team..."
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      {showCreateTeamDropdown && (
                        <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow max-h-56 overflow-auto">
                          {teams
                            .filter(t => t.name.toLowerCase().includes(createTeamQuery.toLowerCase()))
                            .map(team => (
                              <button
                                type="button"
                                key={team.id}
                                className={`w-full text-left px-4 py-2 hover:bg-gray-50 ${projectForm.team_id === String(team.id) ? 'bg-blue-50' : ''}`}
                                onClick={() => {
                                  setProjectForm(prev => ({ ...prev, team_id: String(team.id) }));
                                  setCreateTeamQuery(team.name);
                                  setShowCreateTeamDropdown(false);
                                }}
                              >
                                {team.name} <span className="text-xs text-gray-500">({team.member_count} members)</span>
                              </button>
                            ))}
                          {teams.filter(t => t.name.toLowerCase().includes(createTeamQuery.toLowerCase())).length === 0 && (
                            <div className="px-4 py-3 text-sm text-gray-500">No teams found</div>
                          )}
                        </div>
                      )}
                    </div>
                    <input type="hidden" required value={projectForm.team_id} readOnly />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Start Date <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={projectForm.start_date}
                        onChange={(e) => setProjectForm(prev => ({ ...prev, start_date: e.target.value }))}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Deadline <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={projectForm.deadline}
                        onChange={(e) => setProjectForm(prev => ({ ...prev, deadline: e.target.value }))}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Status <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={projectForm.status}
                      onChange={(e) => setProjectForm(prev => ({ ...prev, status: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      {statusOptions.map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateModal(false);
                      resetForm();
                      setError('');
                    }}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-[#ffb634] text-white rounded-lg transition-all"
                  >
                    Create Project
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Project Modal */}
      {showEditModal && selectedProject && (
        <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-gray-800">Edit Project</h2>
                <button
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedProject(null);
                    resetForm();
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

              <form onSubmit={handleUpdateProject}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Project Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={projectForm.name}
                      onChange={(e) => setProjectForm(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={projectForm.description}
                      onChange={(e) => setProjectForm(prev => ({ ...prev, description: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      rows={4}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Assign to Team <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={editTeamQuery}
                        onChange={(e) => {
                          setEditTeamQuery(e.target.value);
                          setShowEditTeamDropdown(true);
                        }}
                        onFocus={() => setShowEditTeamDropdown(true)}
                        placeholder="Search team..."
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      {showEditTeamDropdown && (
                        <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow max-h-56 overflow-auto">
                          {teams
                            .filter(t => t.name.toLowerCase().includes(editTeamQuery.toLowerCase()))
                            .map(team => (
                              <button
                                type="button"
                                key={team.id}
                                className={`w-full text-left px-4 py-2 hover:bg-gray-50 ${projectForm.team_id === String(team.id) ? 'bg-blue-50' : ''}`}
                                onClick={() => {
                                  setProjectForm(prev => ({ ...prev, team_id: String(team.id) }));
                                  setEditTeamQuery(team.name);
                                  setShowEditTeamDropdown(false);
                                }}
                              >
                                {team.name} <span className="text-xs text-gray-500">({team.member_count} members)</span>
                              </button>
                            ))}
                          {teams.filter(t => t.name.toLowerCase().includes(editTeamQuery.toLowerCase())).length === 0 && (
                            <div className="px-4 py-3 text-sm text-gray-500">No teams found</div>
                          )}
                        </div>
                      )}
                    </div>
                    <input type="hidden" required value={projectForm.team_id} readOnly />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Start Date <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={projectForm.start_date}
                        onChange={(e) => setProjectForm(prev => ({ ...prev, start_date: e.target.value }))}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Deadline <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={projectForm.deadline}
                        onChange={(e) => setProjectForm(prev => ({ ...prev, deadline: e.target.value }))}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Status <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={projectForm.status}
                      onChange={(e) => setProjectForm(prev => ({ ...prev, status: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      {statusOptions.map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditModal(false);
                      setSelectedProject(null);
                      resetForm();
                      setError('');
                    }}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-[#ffb634] text-white rounded-lg hover:bg-blue-600 transition-colors"
                  >
                    Update Project
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
