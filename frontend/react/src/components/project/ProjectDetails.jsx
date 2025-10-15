import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';
import API from '../../api.config';
import { 
  FolderKanban, 
  ArrowLeft, 
  Calendar, 
  Users, 
  CheckCircle2, 
  Clock, 
  Circle,
  Edit,
  Trash2,
  Plus
} from 'lucide-react';

export default function ProjectDetails() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState(null);
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const statusColors = {
    'Planning': 'bg-blue-100 text-blue-700',
    'In Progress': 'bg-yellow-100 text-yellow-700',
    'On Hold': 'bg-orange-100 text-orange-700',
    'Completed': 'bg-green-100 text-green-700',
    'Cancelled': 'bg-red-100 text-red-700'
  };

  const taskStatusColors = {
    'Pending': 'bg-gray-100 text-gray-700',
    'In Progress': 'bg-yellow-100 text-yellow-700',
    'Completed': 'bg-green-100 text-green-700'
  };

  const taskStatusIcons = {
    'Pending': Circle,
    'In Progress': Clock,
    'Completed': CheckCircle2
  };

  useEffect(() => {
    const userData = API.getCurrentUser();
    setUser(userData);
    fetchProjectDetails();
  }, [id]);

  const fetchProjectDetails = async () => {
    setLoading(true);
    setError('');
    try {
      const [projectData, tasksData] = await Promise.all([
        API.getProject(id),
        API.getProjectTasks(id)
      ]);
      setProject(projectData);
      setTasks(tasksData);
    } catch (error) {
      console.error('Failed to fetch project details:', error);
      setError('Failed to load project details');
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

  const handleDeleteTask = async (taskId) => {
    if (!confirm('Are you sure you want to delete this task?')) return;

    try {
      await API.deleteTask(taskId);
      await fetchProjectDetails();
      alert('Task deleted successfully!');
    } catch (error) {
      console.error('Failed to delete task:', error);
      alert(error.message || 'Failed to delete task');
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await API.updateTask(taskId, { status: newStatus });
      await fetchProjectDetails();
    } catch (error) {
      console.error('Failed to update task status:', error);
      alert(error.message || 'Failed to update task status');
    }
  };

  // Calculate project statistics
  const getTaskStats = () => {
    const pending = tasks.filter(t => t.status === 'Pending').length;
    const inProgress = tasks.filter(t => t.status === 'In Progress').length;
    const completed = tasks.filter(t => t.status === 'Completed').length;
    return { pending, inProgress, completed, total: tasks.length };
  };

  const getDaysRemaining = () => {
    if (!project?.deadline) return null;
    const deadline = new Date(project.deadline);
    const today = new Date();
    const diffTime = deadline - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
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
            <p className="text-lg text-gray-600">Loading project details...</p>
          </div>
        </main>
      </div>
    );
  }

  if (error || !project) {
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
            <div className="text-center">
              <FolderKanban className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">{error || 'Project not found'}</p>
              <button
                onClick={() => navigate('/projects')}
                className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
              >
                Back to Projects
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const stats = getTaskStats();
  const daysRemaining = getDaysRemaining();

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
          {/* Header with Back Button */}
          <div className="mb-6">
            <button
              onClick={() => navigate('/projects')}
              className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4"
            >
              <ArrowLeft className="w-5 h-5" />
              Back to Projects
            </button>

            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                  <FolderKanban className="w-8 h-8 text-blue-600" />
                  {project.name}
                </h1>
                <p className="text-gray-600 mt-1">{project.description}</p>
              </div>
              <span className={`px-4 py-2 text-sm font-semibold rounded-full ${statusColors[project.status]}`}>
                {project.status}
              </span>
            </div>
          </div>

          {/* Project Information Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {/* Team Info */}
            <div className="bg-white rounded-lg shadow p-4">
              <div className="flex items-center gap-3">
                <Users className="w-8 h-8 text-blue-500" />
                <div>
                  <p className="text-sm text-gray-600">Team</p>
                  <p className="text-lg font-bold text-gray-800">{project.team.name}</p>
                  <p className="text-xs text-gray-500">{project.team.member_count} members</p>
                </div>
              </div>
            </div>

            {/* Start Date */}
            <div className="bg-white rounded-lg shadow p-4">
              <div className="flex items-center gap-3">
                <Calendar className="w-8 h-8 text-green-500" />
                <div>
                  <p className="text-sm text-gray-600">Start Date</p>
                  <p className="text-lg font-bold text-gray-800">
                    {new Date(project.start_date).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>

            {/* Deadline */}
            <div className="bg-white rounded-lg shadow p-4">
              <div className="flex items-center gap-3">
                <Calendar className="w-8 h-8 text-red-500" />
                <div>
                  <p className="text-sm text-gray-600">Deadline</p>
                  <p className="text-lg font-bold text-gray-800">
                    {new Date(project.deadline).toLocaleDateString()}
                  </p>
                  {daysRemaining !== null && (
                    <p className={`text-xs ${daysRemaining < 0 ? 'text-red-500' : daysRemaining < 7 ? 'text-orange-500' : 'text-gray-500'}`}>
                      {daysRemaining < 0 ? `${Math.abs(daysRemaining)} days overdue` : `${daysRemaining} days remaining`}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Total Tasks */}
            <div className="bg-white rounded-lg shadow p-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-8 h-8 text-purple-500" />
                <div>
                  <p className="text-sm text-gray-600">Total Tasks</p>
                  <p className="text-lg font-bold text-gray-800">{stats.total}</p>
                  <p className="text-xs text-gray-500">{stats.completed} completed</p>
                </div>
              </div>
            </div>
          </div>

          {/* Task Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-white rounded-lg shadow p-4">
              <div className="flex items-center gap-3">
                <Circle className="w-8 h-8 text-gray-500" />
                <div>
                  <p className="text-sm text-gray-600">Pending Tasks</p>
                  <p className="text-2xl font-bold text-gray-800">{stats.pending}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-4">
              <div className="flex items-center gap-3">
                <Clock className="w-8 h-8 text-yellow-500" />
                <div>
                  <p className="text-sm text-gray-600">In Progress</p>
                  <p className="text-2xl font-bold text-gray-800">{stats.inProgress}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-8 h-8 text-green-500" />
                <div>
                  <p className="text-sm text-gray-600">Completed</p>
                  <p className="text-2xl font-bold text-gray-800">{stats.completed}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Team Members */}
          <div className="bg-white rounded-lg shadow mb-6 p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Users className="w-6 h-6 text-blue-600" />
              Team Members
            </h2>
            {project.team.members && project.team.members.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {project.team.members.map((member) => (
                  <div key={member.id} className="p-3 bg-gray-50 rounded border border-gray-200">
                    <p className="font-semibold text-gray-800">
                      {member.employee?.full_name || member.employee?.username || member.employee?.email}
                    </p>
                    <p className="text-xs text-gray-500">{member.role}</p>
                    {member.employee?.employee_code && (
                      <p className="text-xs text-gray-600 mt-1">Code: {member.employee.employee_code}</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm italic">No team members assigned</p>
            )}
          </div>

          {/* Tasks Table */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800">Project Tasks</h2>
                <button
                  onClick={() => navigate('/tasks')}
                  className="flex items-center gap-2 px-4 py-2 bg-gradient-to-br from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Add Task
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Task</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Assigned To</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Date</th>
                    <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {tasks.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center">
                        <Circle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-gray-500">No tasks found for this project</p>
                        <p className="text-sm text-gray-400 mt-1">Create tasks to get started</p>
                      </td>
                    </tr>
                  ) : (
                    tasks.map((task) => {
                      const StatusIcon = taskStatusIcons[task.status] || Circle;
                      return (
                        <tr key={task.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-start gap-2">
                              <StatusIcon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                                task.status === 'Completed' ? 'text-green-500' : 
                                task.status === 'In Progress' ? 'text-yellow-500' : 'text-gray-500'
                              }`} />
                              <div>
                                <p className="font-semibold text-gray-800">{task.title}</p>
                                {task.description && (
                                  <p className="text-sm text-gray-600 mt-1 line-clamp-2">{task.description}</p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-sm text-gray-700">{task.created_by?.username || task.created_by?.email}</p>
                            <p className="text-xs text-gray-500">{task.created_by?.role_display}</p>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col gap-2">
                              <span className={`px-3 py-1 text-xs font-medium rounded-full inline-block w-fit ${taskStatusColors[task.status]}`}>
                                {task.status}
                              </span>
                              {/* Quick Status Change */}
                              <div className="flex gap-1">
                                {task.status !== 'Pending' && (
                                  <button
                                    onClick={() => handleStatusChange(task.id, 'Pending')}
                                    className="text-xs px-2 py-1 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition-colors"
                                    title="Mark as Pending"
                                  >
                                    Pending
                                  </button>
                                )}
                                {task.status !== 'In Progress' && (
                                  <button
                                    onClick={() => handleStatusChange(task.id, 'In Progress')}
                                    className="text-xs px-2 py-1 bg-yellow-200 text-yellow-700 rounded hover:bg-yellow-300 transition-colors"
                                    title="Mark as In Progress"
                                  >
                                    Progress
                                  </button>
                                )}
                                {task.status !== 'Completed' && (
                                  <button
                                    onClick={() => handleStatusChange(task.id, 'Completed')}
                                    className="text-xs px-2 py-1 bg-green-200 text-green-700 rounded hover:bg-green-300 transition-colors"
                                    title="Mark as Completed"
                                  >
                                    Complete
                                  </button>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-sm text-gray-600">
                              {new Date(task.date).toLocaleDateString()}
                            </p>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => navigate(`/tasks`)}
                                className="p-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                                title="Edit Task"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              {(user?.role === 'HR' || user?.role === 'ADMIN' || user?.role === 'PM' || user?.is_superuser || user?.id === task.created_by?.id) && (
                                <button
                                  onClick={() => handleDeleteTask(task.id)}
                                  className="p-2 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
                                  title="Delete Task"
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
    </div>
  );
}
