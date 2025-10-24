// API Configuration for Employee Management System
const API_BASE_URL = 'http://localhost:8000/api/auth';

// API Helper Functions
class API {
  // Get auth token from localStorage
  static getToken() {
    return localStorage.getItem('access_token');
  }

  // Get refresh token from localStorage
  static getRefreshToken() {
    return localStorage.getItem('refresh_token');
  }

  // Save tokens to localStorage
  static setTokens(accessToken, refreshToken) {
    localStorage.setItem('access_token', accessToken);
    localStorage.setItem('refresh_token', refreshToken);
  }

  // Remove tokens from localStorage
  static clearTokens() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
  }

  // Save user data to localStorage
  static setUser(user) {
    localStorage.setItem('user', JSON.stringify(user));
  }

  // Get user data from localStorage
  static getCurrentUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  }

  // Check if user is authenticated
  static isAuthenticated() {
    return !!this.getToken();
  }

  // Generic request handler
  static async request(endpoint, options = {}) {
    const baseUrl = options.baseUrl || API_BASE_URL;
    const url = `${baseUrl}${endpoint}`;
    const token = this.getToken();

    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    // Remove baseUrl from config as it's not a fetch option
    delete config.baseUrl;

    // Add auth token if available
    if (token && !options.skipAuth) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, config);
      
      // Handle 401 Unauthorized - try to refresh token
      if (response.status === 401 && !options.skipAuth) {
        const refreshed = await this.refreshAccessToken();
        if (refreshed) {
          // Retry the request with new token
          config.headers['Authorization'] = `Bearer ${this.getToken()}`;
          const retryResponse = await fetch(url, config);
          return this.handleResponse(retryResponse);
        } else {
          // Refresh failed, logout user
          this.clearTokens();
          window.location.href = '/';
          throw new Error('Session expired. Please login again.');
        }
      }

      return this.handleResponse(response);
    } catch (error) {
      console.error('API Request Error:', error);
      throw error;
    }
  }

  // Handle API response
  static async handleResponse(response) {
    // Handle 204 No Content responses
    if (response.status === 204) {
      return null;
    }

    const contentType = response.headers.get('content-type');
    const isJson = contentType && contentType.includes('application/json');
    
    // Only try to parse JSON if there's content
    let data;
    try {
      data = isJson ? await response.json() : await response.text();
    } catch (error) {
      // If parsing fails and response is ok, return null (empty response)
      if (response.ok) {
        return null;
      }
      throw error;
    }

    if (!response.ok) {
      // Handle validation errors (return object with field errors)
      if (data && typeof data === 'object') {
        // If it's a validation error with field-specific errors
        if (data.detail) {
          throw new Error(data.detail);
        } else if (data.error) {
          throw new Error(data.error);
        } else {
          // Format validation errors nicely
          const errors = Object.entries(data)
            .map(([field, messages]) => {
              const msg = Array.isArray(messages) ? messages.join(', ') : messages;
              return `${field}: ${msg}`;
            })
            .join('\n');
          throw new Error(errors || 'Validation error');
        }
      }
      
      throw new Error(data || response.statusText);
    }

    return data;
  }

  // Refresh access token using refresh token
  static async refreshAccessToken() {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) return false;

    try {
      const response = await fetch(`${API_BASE_URL}/token/refresh/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh: refreshToken }),
      });

      if (response.ok) {
        const data = await response.json();
        this.setTokens(data.access, data.refresh);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Token refresh failed:', error);
      return false;
    }
  }

  // Authentication APIs
  static async login(email, password) {
    const data = await this.request('/login/', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email, password }),
    });

    // Save tokens and user data
    this.setTokens(data.access, data.refresh);
    this.setUser(data.user);

    return data;
  }

  static async logout() {
    const refreshToken = this.getRefreshToken();
    try {
      await this.request('/logout/', {
        method: 'POST',
        body: JSON.stringify({ refresh: refreshToken }),
      });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      this.clearTokens();
    }
  }

  // User Management APIs
  static async getUsers() {
    return this.request('/users/');
  }

  static async getUser(id) {
    return this.request(`/users/${id}/`);
  }

  static async createUser(userData) {
    return this.request('/users/', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  static async updateUser(id, userData) {
    return this.request(`/users/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(userData),
    });
  }

  static async deleteUser(id) {
    return this.request(`/users/${id}/`, {
      method: 'DELETE',
    });
  }

  // Employee Management APIs
  static async getEmployees() {
    return this.request('/employees/');
  }

  static async getEmployee(id) {
    return this.request(`/employees/${id}/`);
  }

  static async updateEmployee(id, employeeData) {
    return this.request(`/employees/${id}/`, {
      method: 'PUT',
      body: JSON.stringify(employeeData),
    });
  }

  static async completeProfile(id, profileData) {
    return this.request(`/employees/${id}/complete_profile/`, {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  }

  static async deleteEmployee(id) {
    return this.request(`/employees/${id}/`, {
      method: 'DELETE',
    });
  }

  // Upload file (for resume, certificates, CNIC images)
  static async uploadFile(endpoint, formData) {
    const url = `${API_BASE_URL}${endpoint}`;
    const token = this.getToken();

    const config = {
      method: 'PATCH',  // Use PATCH for partial updates
      headers: {
        'Authorization': `Bearer ${token}`,
        // Don't set Content-Type, let browser set it with boundary for FormData
      },
      body: formData,
    };

    try {
      const response = await fetch(url, config);
      return this.handleResponse(response);
    } catch (error) {
      console.error('File upload error:', error);
      throw error;
    }
  }

  // ========== Team Management APIs ==========
  
  static async getTeams() {
    return this.request('/teams/', { baseUrl: 'http://localhost:8000/api/project' });
  }

  static async getTeam(id) {
    return this.request(`/teams/${id}/`, { baseUrl: 'http://localhost:8000/api/project' });
  }

  static async createTeam(teamData) {
    return this.request('/teams/', {
      method: 'POST',
      body: JSON.stringify(teamData),
      baseUrl: 'http://localhost:8000/api/project',
    });
  }

  static async updateTeam(id, teamData) {
    return this.request(`/teams/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(teamData),
      baseUrl: 'http://localhost:8000/api/project',
    });
  }

  static async deleteTeam(id) {
    return this.request(`/teams/${id}/`, {
      method: 'DELETE',
      baseUrl: 'http://localhost:8000/api/project',
    });
  }

  static async addTeamMember(teamId, memberData) {
    return this.request(`/teams/${teamId}/add_member/`, {
      method: 'POST',
      body: JSON.stringify(memberData),
      baseUrl: 'http://localhost:8000/api/project',
    });
  }

  static async removeTeamMember(teamId, memberId) {
    return this.request(`/teams/${teamId}/remove_member/`, {
      method: 'DELETE',
      body: JSON.stringify({ member_id: memberId }),
      baseUrl: 'http://localhost:8000/api/project',
    });
  }

  // ========== Project Management APIs ==========
  
  static async getProjects() {
    return this.request('/projects/', { baseUrl: 'http://localhost:8000/api/project' });
  }

  static async getProject(id) {
    return this.request(`/projects/${id}/`, { baseUrl: 'http://localhost:8000/api/project' });
  }

  static async createProject(projectData) {
    return this.request('/projects/', {
      method: 'POST',
      body: JSON.stringify(projectData),
      baseUrl: 'http://localhost:8000/api/project',
    });
  }

  static async updateProject(id, projectData) {
    return this.request(`/projects/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(projectData),
      baseUrl: 'http://localhost:8000/api/project',
    });
  }

  static async deleteProject(id) {
    return this.request(`/projects/${id}/`, {
      method: 'DELETE',
      baseUrl: 'http://localhost:8000/api/project',
    });
  }

  static async getProjectTasks(projectId) {
    return this.request(`/projects/${projectId}/tasks/`, { 
      baseUrl: 'http://localhost:8000/api/project' 
    });
  }

  static async getMyProjectTasks(projectId) {
    return this.request(`/projects/${projectId}/my_tasks/`, { 
      baseUrl: 'http://localhost:8000/api/project' 
    });
  }

  // ========== Task Management APIs ==========
  
  static async getTasks() {
    return this.request('/tasks/', { baseUrl: 'http://localhost:8000/api/project' });
  }

  static async getTask(id) {
    return this.request(`/tasks/${id}/`, { baseUrl: 'http://localhost:8000/api/project' });
  }

  static async createTask(taskData) {
    return this.request('/tasks/', {
      method: 'POST',
      body: JSON.stringify(taskData),
      baseUrl: 'http://localhost:8000/api/project',
    });
  }

  static async updateTask(id, taskData) {
    return this.request(`/tasks/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(taskData),
      baseUrl: 'http://localhost:8000/api/project',
    });
  }

  static async deleteTask(id) {
    return this.request(`/tasks/${id}/`, {
      method: 'DELETE',
      baseUrl: 'http://localhost:8000/api/project',
    });
  }

  static async getMyTasksToday() {
    return this.request('/tasks/my_tasks_today/', { 
      baseUrl: 'http://localhost:8000/api/project' 
    });
  }

  static async getTasksByProject(projectId) {
    return this.request(`/tasks/by_project/?project_id=${projectId}`, { 
      baseUrl: 'http://localhost:8000/api/project' 
    });
  }

  // ========== Attendance Management APIs (NEW BIOMETRIC SYSTEM) ==========
  
  // Attendance Records
  static async getAttendances() {
    return this.request('/records/', { baseUrl: 'http://localhost:8000/api/attendance' });
  }

  static async getAttendance(id) {
    return this.request(`/records/${id}/`, { baseUrl: 'http://localhost:8000/api/attendance' });
  }

  static async createAttendance(attendanceData) {
    return this.request('/records/', {
      method: 'POST',
      body: JSON.stringify(attendanceData),
      baseUrl: 'http://localhost:8000/api/attendance',
    });
  }

  static async updateAttendance(id, attendanceData) {
    return this.request(`/records/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(attendanceData),
      baseUrl: 'http://localhost:8000/api/attendance',
    });
  }

  static async deleteAttendance(id) {
    return this.request(`/records/${id}/`, {
      method: 'DELETE',
      baseUrl: 'http://localhost:8000/api/attendance',
    });
  }

  // CSV Upload for Biometric Data
  static async uploadAttendanceCSV(file, filterDate = null) {
    const url = 'http://localhost:8000/api/attendance/records/upload_csv/';
    const token = this.getToken();

    const formData = new FormData();
    formData.append('file', file);
    if (filterDate) {
      // send as filter_date (backend expects 'filter_date') in YYYY-MM-DD format
      formData.append('filter_date', filterDate);
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        // Don't set Content-Type - browser will set it with boundary
      },
      body: formData,
    });

    return this.handleResponse(response);
  }

  // Download Sample CSV
  static async downloadSampleCSV() {
    const url = 'http://localhost:8000/api/attendance/records/download_sample_csv/';
    const token = this.getToken();
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    
    if (response.ok) {
      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = 'attendance_sample.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(downloadUrl);
    } else {
      throw new Error('Failed to download sample CSV');
    }
  }

  // Get Attendance Summary
  static async getAttendanceSummary(employeeId = null) {
    const params = employeeId ? `?employee_id=${employeeId}` : '';
    return this.request(`/records/summary/${params}`, { 
      baseUrl: 'http://localhost:8000/api/attendance' 
    });
  }

  // Get Upload History
  static async getUploadHistory() {
    return this.request('/upload-logs/', { 
      baseUrl: 'http://localhost:8000/api/attendance' 
    });
  }

  // Get Biometric Records
  static async getBiometricRecords() {
    return this.request('/biometric/', { 
      baseUrl: 'http://localhost:8000/api/attendance' 
    });
  }

  // Working Hours Management
  static async getWorkingHours() {
    return this.request('/working-hours/', { 
      baseUrl: 'http://localhost:8000/api/attendance' 
    });
  }

  static async createWorkingHours(data) {
    return this.request('/working-hours/', {
      method: 'POST',
      body: JSON.stringify(data),
      baseUrl: 'http://localhost:8000/api/attendance',
    });
  }

  static async updateWorkingHours(id, data) {
    return this.request(`/working-hours/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
      baseUrl: 'http://localhost:8000/api/attendance',
    });
  }

  static async deleteWorkingHours(id) {
    return this.request(`/working-hours/${id}/`, {
      method: 'DELETE',
      baseUrl: 'http://localhost:8000/api/attendance',
    });
  }

  // Assign employees to template
  static async assignTemplateToEmployees(templateId, data) {
    return this.request(`/working-hours/${templateId}/assign_employees/`, {
      method: 'POST',
      body: JSON.stringify(data),
      baseUrl: 'http://localhost:8000/api/attendance',
    });
  }

  // Remove employees from template
  static async removeEmployeesFromTemplate(templateId, data) {
    return this.request(`/working-hours/${templateId}/remove_employees/`, {
      method: 'POST',
      body: JSON.stringify(data),
      baseUrl: 'http://localhost:8000/api/attendance',
    });
  }

  // Get assigned employees for template
  static async getTemplateAssignedEmployees(templateId) {
    return this.request(`/working-hours/${templateId}/get_assigned_employees/`, {
      baseUrl: 'http://localhost:8000/api/attendance',
    });
  }

  // ========== Finance/Salary APIs ==========
  
  // Salary Calculations
  static async getSalaryCalculations() {
    return this.request('/salary-calculations/', { 
      baseUrl: 'http://localhost:8000/api/finance' 
    });
  }

  static async getSalaryCalculation(id) {
    return this.request(`/salary-calculations/${id}/`, { 
      baseUrl: 'http://localhost:8000/api/finance' 
    });
  }

  static async createSalaryCalculation(data) {
    return this.request('/salary-calculations/', {
      method: 'POST',
      body: JSON.stringify(data),
      baseUrl: 'http://localhost:8000/api/finance',
    });
  }

  static async updateSalaryCalculation(id, data) {
    return this.request(`/salary-calculations/${id}/`, {
      method: 'PUT',
      body: JSON.stringify(data),
      baseUrl: 'http://localhost:8000/api/finance',
    });
  }

  static async deleteSalaryCalculation(id) {
    return this.request(`/salary-calculations/${id}/`, {
      method: 'DELETE',
      baseUrl: 'http://localhost:8000/api/finance',
    });
  }

  static async calculateAllSalaries(data) {
    return this.request('/salary-calculations/calculate_all/', {
      method: 'POST',
      body: JSON.stringify(data),
      baseUrl: 'http://localhost:8000/api/finance',
    });
  }

  static async recalculateSalary(id) {
    return this.request(`/salary-calculations/${id}/recalculate/`, {
      method: 'POST',
      baseUrl: 'http://localhost:8000/api/finance',
    });
  }

  static async getSalaryBreakdown(monthStart, monthEnd) {
    const params = monthStart && monthEnd ? `?month_start=${monthStart}&month_end=${monthEnd}` : '';
    return this.request(`/salary-calculations/breakdown/${params}`, { 
      baseUrl: 'http://localhost:8000/api/finance' 
    });
  }

  static async getCurrentMonthSalaries() {
    return this.request('/salary-calculations/current_month/', { 
      baseUrl: 'http://localhost:8000/api/finance' 
    });
  }

  static async getUnpaidSalaries() {
    return this.request('/salary-calculations/unpaid/', { 
      baseUrl: 'http://localhost:8000/api/finance' 
    });
  }

  // Salary Payments
  static async getSalaryPayments() {
    return this.request('/salary-payments/', { 
      baseUrl: 'http://localhost:8000/api/finance' 
    });
  }

  static async getSalaryPayment(id) {
    return this.request(`/salary-payments/${id}/`, { 
      baseUrl: 'http://localhost:8000/api/finance' 
    });
  }

  static async createSalaryPayment(data) {
    // Handle FormData differently (for file uploads)
    if (data instanceof FormData) {
      const url = 'http://localhost:8000/api/finance/salary-payments/';
      const token = this.getToken();
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          // Don't set Content-Type for FormData - browser will set it with boundary
        },
        body: data,
      });
      
      return this.handleResponse(response);
    }
    
    // Handle regular JSON data
    return this.request('/salary-payments/', {
      method: 'POST',
      body: JSON.stringify(data),
      baseUrl: 'http://localhost:8000/api/finance',
    });
  }

  static async getRecentPayments() {
    return this.request('/salary-payments/recent/', { 
      baseUrl: 'http://localhost:8000/api/finance' 
    });
  }
}

export default API;
export { API_BASE_URL };
