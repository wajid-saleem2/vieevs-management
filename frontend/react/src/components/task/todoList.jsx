import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../api.config';
import Swal from 'sweetalert2';
import { ListTodo, Plus, X, CheckCircle2, Circle, Clock, Trash2, Edit2 } from 'lucide-react';

export default function TodoList() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [filterProject, setFilterProject] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterAssignment, setFilterAssignment] = useState('all');
  const [error, setError] = useState('');
  const [updatingIds, setUpdatingIds] = useState(new Set());

  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    project: '',
    status: 'Pending'
  });

  const statusOptions = [
    { value: 'Pending', icon: Circle, color: 'text-gray-500' },
    { value: 'In Progress', icon: Clock, color: 'text-yellow-500' },
    { value: 'Completed', icon: CheckCircle2, color: 'text-green-500' }
  ];

  const statusColors = {
    'Pending': 'bg-gray-100 text-gray-700',
    'In Progress': 'bg-yellow-100 text-yellow-700',
    'Completed': 'bg-green-100 text-green-700'
  };

  useEffect(() => {
    let isMounted = true;
    
    const initializeComponent = async () => {
      const userData = API.getCurrentUser();
      setUser(userData);
      
      if (isMounted) {
        await fetchData(true);
      }
    };
    
    initializeComponent();
    
    return () => {
      isMounted = false;
    };
  }, []);

  const fetchData = async (initial = false) => {
    if (initial) setLoading(true); else setIsFetching(true);
    try {
      const [tasksData, projectsData] = await Promise.all([
        API.getTasks(),
        API.getProjects()
      ]);
      setTasks(tasksData);
      setProjects(projectsData);
    } catch (error) {
      setError('Failed to load data');
    } finally {
      setLoading(false);
      setIsFetching(false);
    }
  };



  const handleCreateTask = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const newTask = await API.createTask({
        title: taskForm.title,
        description: taskForm.description,
        project: parseInt(taskForm.project),
        status: taskForm.status
      });
      // Optimistically add to list
      setTasks(prev => [newTask, ...prev]);
      setShowCreateModal(false);
      resetForm();
      // Background refresh to sync
      fetchData(false);
      await Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Task created successfully',
        showConfirmButton: false,
        timer: 1500,
        timerProgressBar: true,
      });
    } catch (error) {
      console.error('Failed to create task:', error);
      setError(error.message || 'Failed to create task');
    }
  };

  const handleUpdateTask = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const updatedTask = await API.updateTask(selectedTask.id, {
        title: taskForm.title,
        description: taskForm.description,
        project: parseInt(taskForm.project),
        status: taskForm.status
      });
      // Optimistically update list
      setTasks(prev => prev.map(t => String(t.id) === String(updatedTask.id) ? updatedTask : t));
      setShowEditModal(false);
      setSelectedTask(null);
      resetForm();
      // Background refresh
      fetchData(false);
      await Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Task updated successfully',
        showConfirmButton: false,
        timer: 1500,
        timerProgressBar: true,
      });
    } catch (error) {
      console.error('Failed to update task:', error);
      setError(error.message || 'Failed to update task');
    }
  };

  const handleDeleteTask = async (taskId) => {
    const result = await Swal.fire({
      title: 'Delete task?',
      text: 'This action cannot be undone',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete',
      cancelButtonText: 'Cancel',
    });
    if (!result.isConfirmed) return;

    try {
      await API.deleteTask(taskId);
      // Optimistically remove
      setTasks(prev => prev.filter(t => String(t.id) !== String(taskId)));
      // Background refresh
      fetchData(false);
      await Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Task deleted successfully',
        showConfirmButton: false,
        timer: 1500,
        timerProgressBar: true,
      });
    } catch (error) {
      console.error('Failed to delete task:', error);
      await Swal.fire({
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

  const handleStatusChange = async (taskId, newStatus) => {
    // Optimistic update
    const prevTasks = tasks;
    setTasks(prev => prev.map(t => String(t.id) === String(taskId) ? { ...t, status: newStatus } : t));
    setUpdatingIds(prev => {
      const next = new Set(prev);
      next.add(String(taskId));
      return next;
    });
    try {
      const res = await API.updateTask(taskId, { status: newStatus });
      // If API returns updated task object, merge it in to ensure consistency
      if (res && typeof res === 'object') {
        setTasks(prev => prev.map(t => String(t.id) === String(taskId) ? { ...t, ...res } : t));
      }
      // No table overlay here; skip background refetch to avoid flicker
    } catch (error) {
      console.error('Failed to update status:', error);
      // Revert on error
      setTasks(prevTasks);
      await Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to update status',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } finally {
      setUpdatingIds(prev => {
        const next = new Set(prev);
        next.delete(String(taskId));
        return next;
      });
    }
  };

  const handleEditClick = (task) => {
    setSelectedTask(task);
    setTaskForm({
      title: task.title,
      description: task.description || '',
      project: task.project.id.toString(),
      status: task.status
    });
    setShowEditModal(true);
  };

  const resetForm = () => {
    setTaskForm({
      title: '',
      description: '',
      project: '',
      status: 'Pending'
    });
  };

  const filteredTasks = tasks.filter(task => {
    const matchesProject = filterProject === 'all' || task.project.id === parseInt(filterProject);
    const matchesStatus = filterStatus === 'all' || task.status === filterStatus;
    const matchesAssignment = filterAssignment === 'all' || 
      (filterAssignment === 'assigned' && task.assigned_to !== null) ||
      (filterAssignment === 'unassigned' && task.assigned_to === null);
    return matchesProject && matchesStatus && matchesAssignment;
  });

  // Group tasks by status
  const groupedTasks = {
    'Pending': filteredTasks.filter(t => t.status === 'Pending'),
    'In Progress': filteredTasks.filter(t => t.status === 'In Progress'),
    'Completed': filteredTasks.filter(t => t.status === 'Completed')
  };

  // Get today's date
  const today = new Date().toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  // Always render; show loader overlay on table when loading/isFetching

  return (


        <div className="p-8">
          {/* Header */}
          <div className="mb-6">
            <div className="flex justify-between items-center mb-2">
              <div>
                <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                  <ListTodo className="w-8 h-8 text-blue-600" />
                  My Daily Tasks
                </h1>
                <p className="text-gray-600 mt-1">{today}</p>
              </div>
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-[#ffb502] hover:bg-[#ff9602] text-white rounded-lg  transition-all shadow-md"
              >
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full border-2 border-white bg-transparent">
                <Plus className="w-5 h-5" />
                </span>
                Add Task
              </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
              <div className="bg-white rounded-lg shadow p-4">
                <div className="flex items-center gap-3">
                  <Circle className="w-8 h-8 text-gray-500" />
                  <div>
                    <p className="text-sm text-gray-600">Pending</p>
                    <p className="text-2xl font-bold text-gray-800">{groupedTasks['Pending'].length}</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <div className="flex items-center gap-3">
                  <Clock className="w-8 h-8 text-yellow-500" />
                  <div>
                    <p className="text-sm text-gray-600">In Progress</p>
                    <p className="text-2xl font-bold text-gray-800">{groupedTasks['In Progress'].length}</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-8 h-8 text-green-500" />
                  <div>
                    <p className="text-sm text-gray-600">Completed</p>
                    <p className="text-2xl font-bold text-gray-800">{groupedTasks['Completed'].length}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Project</label>
              <select
                value={filterProject}
                onChange={(e) => setFilterProject(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Projects</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>{project.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Status</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Status</option>
                {statusOptions.map((status) => (
                  <option key={status.value} value={status.value}>{status.value}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Assignment</label>
              <select
                value={filterAssignment}
                onChange={(e) => setFilterAssignment(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Tasks</option>
                <option value="assigned">Assigned Tasks</option>
                <option value="unassigned">Unassigned Tasks</option>
              </select>
            </div>
          </div>

          {/* Tasks Table */}
          <div className="bg-white rounded-lg shadow-md overflow-hidden relative">
            {(loading || isFetching) && (
              <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] z-10 flex items-center justify-center">
                <div className="flex items-center gap-3 bg-white px-5 py-3 rounded shadow">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                  <span className="text-gray-700 text-sm">Loading tasks...</span>
                </div>
              </div>
            )}
            <div className="overflow-x-auto max-h-[60vh] overflow-y-auto">
              <table className="w-full">
                <thead className="bg-[#0077FF] text-white sticky top-0 z-10">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Task</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Description</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Project</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Assigned To</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Status</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Date</th>
                    <th className="px-6 py-4 text-center text-sm font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredTasks.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center">
                        <ListTodo className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-500 text-lg">No tasks found</p>
                        <p className="text-gray-400 text-sm mt-2">Create your first task to get started!</p>
                      </td>
                    </tr>
                  ) : (
                    filteredTasks.map((task, index) => {
                      const StatusIcon = statusOptions.find(s => s.value === task.status)?.icon || Circle;
                      const iconColor = statusOptions.find(s => s.value === task.status)?.color || 'text-gray-500';
                      
                      return (
                        <tr key={task.id} className={`hover:bg-gray-50 transition-colors ${index % 2 === 1 ? 'bg-[#e4f1ff]' : 'bg-white'} ${updatingIds.has(String(task.id)) ? 'opacity-75' : ''}`}>
                          <td className="px-6 py-4">
                            <div className="flex items-start gap-2">
                              <StatusIcon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${iconColor}`} />
                              <p className="font-semibold text-gray-800">{task.title}</p>
                          </div>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-sm text-gray-600 max-w-md line-clamp-2">
                              {task.description || '-'}
                            </p>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-sm font-medium text-blue-600">{task.project.name}</p>
                          </td>
                          <td className="px-6 py-4">
                            {task.assigned_to ? (
                              <span className="text-sm font-semibold text-green-600">Assigned</span>
                            ) : (
                              <span className="text-sm text-gray-400 italic">Unassigned</span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col gap-2">
                              <span className={`px-3 py-1 text-xs font-medium rounded-full inline-flex items-center gap-2 w-fit ${statusColors[task.status]}`}>
                                {task.status}
                                {updatingIds.has(String(task.id)) && (
                                  <span className="inline-block w-3 h-3 border-2 border-blue-600 border-b-transparent rounded-full animate-spin"></span>
                                )}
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
                                onClick={() => handleEditClick(task)}
                                className="p-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                                title="Edit Task"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteTask(task.id)}
                                className="p-2 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
                                title="Delete Task"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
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


      {/* Create Task Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-gray-800">Add New Task</h2>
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

              <form onSubmit={handleCreateTask}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Task Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={taskForm.title}
                      onChange={(e) => setTaskForm(prev => ({ ...prev, title: e.target.value }))}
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
                      value={taskForm.description}
                      onChange={(e) => setTaskForm(prev => ({ ...prev, description: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      rows={3}
                      placeholder="Add task details..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Project <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={taskForm.project}
                      onChange={(e) => setTaskForm(prev => ({ ...prev, project: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Select Project</option>
                      {projects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Status <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={taskForm.status}
                      onChange={(e) => setTaskForm(prev => ({ ...prev, status: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      {statusOptions.map((status) => (
                        <option key={status.value} value={status.value}>{status.value}</option>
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
                    className="flex-1 px-4 py-2 bg-[#ffb502] hover:bg-[#ff9602] text-white rounded-lg 
                     transition-all"
                  >
                    Add Task
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Task Modal */}
      {showEditModal && selectedTask && (
        <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-gray-800">Edit Task</h2>
                <button
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedTask(null);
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

              <form onSubmit={handleUpdateTask}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Task Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={taskForm.title}
                      onChange={(e) => setTaskForm(prev => ({ ...prev, title: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description
                    </label>
                    <textarea
                      value={taskForm.description}
                      onChange={(e) => setTaskForm(prev => ({ ...prev, description: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      rows={3}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Project <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={taskForm.project}
                      onChange={(e) => setTaskForm(prev => ({ ...prev, project: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Select Project</option>
                      {projects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Status <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={taskForm.status}
                      onChange={(e) => setTaskForm(prev => ({ ...prev, status: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      {statusOptions.map((status) => (
                        <option key={status.value} value={status.value}>{status.value}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditModal(false);
                      setSelectedTask(null);
                      resetForm();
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
