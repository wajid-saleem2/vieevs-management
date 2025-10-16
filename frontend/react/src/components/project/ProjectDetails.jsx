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
  Plus,
  Search,
  X
} from 'lucide-react';
import Swal from 'sweetalert2';

export default function ProjectDetails() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState(null);
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAssignTaskModal, setShowAssignTaskModal] = useState(false);
  const [showEditTaskModal, setShowEditTaskModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [assignTaskForm, setAssignTaskForm] = useState({
    title: '',
    description: '',
    assigned_to: '',
    status: 'Pending'
  });
  const [editTaskForm, setEditTaskForm] = useState({
    title: '',
    description: '',
    assigned_to: '',
    status: 'Pending'
  });
  const [assigneeQuery, setAssigneeQuery] = useState('');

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
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to load project details',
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

  const handleDeleteTask = async (taskId) => {
    const result = await Swal.fire({
      title: 'Delete task?',
      text: 'Are you sure you want to delete this task?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, delete',
    });
    if (!result.isConfirmed) return;

    try {
      const res = await API.deleteTask(taskId);
      
      // Remove the task from local state without refetching
      setTasks(prevTasks => prevTasks.filter(task => task.id !== taskId));
      
      const successMsg = (res && (res.message || res.detail)) || 'Task deleted successfully!';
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
      console.error('Failed to delete task:', error);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to delete task',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    }
  };

  const handleAssignTask = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const taskData = {
        title: assignTaskForm.title,
        description: assignTaskForm.description,
        project: parseInt(id),
        assigned_to_id: assignTaskForm.assigned_to ? parseInt(assignTaskForm.assigned_to) : null,
        status: assignTaskForm.status
      };
      
      const createdTask = await API.createTask(taskData);
      
      // Refetch the created task with full nested data (includes date and assigned_to details)
      const newTask = await API.getTask(createdTask.id);
      
      // Add the new task to local state
      setTasks(prevTasks => [...prevTasks, newTask]);
      
      setShowAssignTaskModal(false);
      resetAssignTaskForm();
      const successMsg = (createdTask && (createdTask.message || createdTask.detail)) || 'Task assigned successfully!';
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
      console.error('Failed to assign task:', error);
      setError(error.message || 'Failed to assign task');
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to assign task',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    }
  };

  const resetAssignTaskForm = () => {
    setAssignTaskForm({
      title: '',
      description: '',
      assigned_to: '',
      status: 'Pending'
    });
  };

  const handleEditTask = (task) => {
    setSelectedTask(task);
    setEditTaskForm({
      title: task.title,
      description: task.description || '',
      assigned_to: task.assigned_to?.id || '',
      status: task.status
    });
    setShowEditTaskModal(true);
  };

  const handleUpdateTask = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const taskData = {
        title: editTaskForm.title,
        description: editTaskForm.description,
        project: parseInt(id),
        assigned_to_id: editTaskForm.assigned_to ? parseInt(editTaskForm.assigned_to) : null,
        status: editTaskForm.status
      };
      
      const res = await API.updateTask(selectedTask.id, taskData);
      
      // Refetch the updated task with full nested data
      const updatedTask = await API.getTask(selectedTask.id);
      
      // Update the task in the local state
      setTasks(prevTasks => 
        prevTasks.map(task => 
          task.id === selectedTask.id ? updatedTask : task
        )
      );
      
      setShowEditTaskModal(false);
      setSelectedTask(null);
      resetEditTaskForm();
      const successMsg = (res && (res.message || res.detail)) || 'Task updated successfully!';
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
      console.error('Failed to update task:', error);
      setError(error.message || 'Failed to update task');
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to update task',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    }
  };

  const resetEditTaskForm = () => {
    setEditTaskForm({
      title: '',
      description: '',
      assigned_to: '',
      status: 'Pending'
    });
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const res = await API.updateTask(taskId, { status: newStatus });
      
      // Refetch the task with full nested data
      const updatedTask = await API.getTask(taskId);
      
      // Update the task in local state
      setTasks(prevTasks => 
        prevTasks.map(task => 
          task.id === taskId ? updatedTask : task
        )
      );
      const successMsg = (res && (res.message || res.detail)) || 'Task status updated';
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
      console.error('Failed to update task status:', error);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to update task status',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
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
  const visibleTasks = (assigneeQuery.trim()
    ? tasks.filter((t) => {
        const q = assigneeQuery.trim().toLowerCase();
        const assigned = t.assigned_to || {};
        const creator = t.created_by || {};
        const a = assigned.employee || assigned; // handle nested shape
        const c = creator.employee || creator;
        const makeHaystack = (obj) => [
          obj.full_name,
          obj.username,
          obj.email,
          obj.employee_code,
          obj.designation,
          obj.role_display || obj.role,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        const assignedText = makeHaystack(a);
        const creatorText = makeHaystack(c);
        return assignedText.includes(q) || creatorText.includes(q);
      })
    : tasks);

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
              <div className="flex justify-between items-center gap-3">
                <h2 className="text-xl font-bold text-gray-800">Project Tasks</h2>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={assigneeQuery}
                      onChange={(e) => setAssigneeQuery(e.target.value)}
                      placeholder="Search by employee name"
                      className="pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setAssigneeQuery((q) => q)}
                    className="px-3 py-2 bg-gradient-to-br from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all text-sm"
                  >
                    Search
                  </button>
                  {(user?.role === 'HR' || user?.role === 'ADMIN' || user?.role === 'PM' || user?.is_superuser) && (
                    <button
                      onClick={() => setShowAssignTaskModal(true)}
                      className="flex items-center gap-2 px-4 py-2 bg-gradient-to-br from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all text-sm"
                    >
                      <Plus className="w-4 h-4" />
                      Assign Task
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-br from-blue-500 to-purple-600 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Task</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Assigned To</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Created By</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Status</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Date</th>
                    <th className="px-6 py-3 text-center text-sm font-semibold text-white">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {visibleTasks.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center">
                        <Circle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-gray-500">No tasks found{assigneeQuery.trim() ? ' for this employee' : ' for this project'}</p>
                        <p className="text-sm text-gray-400 mt-1">Assign tasks to get started</p>
                      </td>
                    </tr>
                  ) : (
                    visibleTasks.map((task) => {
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
                            {task.assigned_to ? (
                              <div>
                                <p className="text-sm font-medium text-blue-700">
                                  {task.assigned_to.full_name || task.assigned_to.username || task.assigned_to.email}
                                </p>
                                {task.assigned_to.employee_code && (
                                  <p className="text-xs text-gray-500">Code: {task.assigned_to.employee_code}</p>
                                )}
                                <p className="text-xs text-gray-500">{task.assigned_to.role_display || task.assigned_to.role}</p>
                              </div>
                            ) : (
                              <p className="text-sm text-gray-400 italic">Unassigned</p>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <div>
                              <p className="text-sm font-medium text-gray-700">
                                {task.created_by?.full_name || task.created_by?.username || task.created_by?.email}
                              </p>
                              {task.created_by?.employee_code && (
                                <p className="text-xs text-gray-500">Code: {task.created_by.employee_code}</p>
                              )}
                              <p className="text-xs text-gray-500">{task.created_by?.role_display || task.created_by?.role}</p>
                            </div>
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
                              {task.date ? new Date(task.date).toLocaleDateString() : 'N/A'}
                            </p>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => handleEditTask(task)}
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

      {/* Assign Task Modal */}
      {showAssignTaskModal && (
        <div className="fixed inset-0 bg-gradient-to-br from-blue-500/50 to-purple-600/50 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-gray-800">Assign New Task</h2>
                <button
                  onClick={() => {
                    setShowAssignTaskModal(false);
                    resetAssignTaskForm();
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

              <form onSubmit={handleAssignTask}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Task Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={assignTaskForm.title}
                      onChange={(e) => setAssignTaskForm(prev => ({ ...prev, title: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., Implement login page"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description
                    </label>
                    <textarea
                      value={assignTaskForm.description}
                      onChange={(e) => setAssignTaskForm(prev => ({ ...prev, description: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      rows={4}
                      placeholder="Add task details..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Assign To
                    </label>
                    <select
                      value={assignTaskForm.assigned_to}
                      onChange={(e) => setAssignTaskForm(prev => ({ ...prev, assigned_to: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Unassigned</option>
                      {project.team.members && project.team.members.map((member) => (
                        <option key={member.id} value={member.employee?.id}>
                          {member.employee?.full_name || member.employee?.username || member.employee?.email} - {member.role}
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-gray-500 mt-1">Select a team member or leave unassigned</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Status <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={assignTaskForm.status}
                      onChange={(e) => setAssignTaskForm(prev => ({ ...prev, status: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAssignTaskModal(false);
                      resetAssignTaskForm();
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
                    Assign Task
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Task Modal */}
      {showEditTaskModal && selectedTask && (
        <div className="fixed inset-0 bg-gradient-to-br from-blue-500/50 to-purple-600/50 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-gray-800">Edit Task</h2>
                <button
                  onClick={() => {
                    setShowEditTaskModal(false);
                    setSelectedTask(null);
                    resetEditTaskForm();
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

              <form onSubmit={handleUpdateTask}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Task Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={editTaskForm.title}
                      onChange={(e) => setEditTaskForm(prev => ({ ...prev, title: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., Implement login page"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description
                    </label>
                    <textarea
                      value={editTaskForm.description}
                      onChange={(e) => setEditTaskForm(prev => ({ ...prev, description: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      rows={4}
                      placeholder="Add task details..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Assign To
                    </label>
                    <select
                      value={editTaskForm.assigned_to}
                      onChange={(e) => setEditTaskForm(prev => ({ ...prev, assigned_to: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Unassigned</option>
                      {project.team.members && project.team.members.map((member) => (
                        <option key={member.id} value={member.employee?.id}>
                          {member.employee?.full_name || member.employee?.username || member.employee?.email} - {member.role}
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-gray-500 mt-1">Select a team member or leave unassigned</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Status <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={editTaskForm.status}
                      onChange={(e) => setEditTaskForm(prev => ({ ...prev, status: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditTaskModal(false);
                      setSelectedTask(null);
                      resetEditTaskForm();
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
                    Update Task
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
