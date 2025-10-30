// API Configuration for Employee Management System
const env = import.meta.env;

const API_BASE_URL = env?.VITE_API_BASE_URL || 'http://localhost:8000/api';
const AUTH_BASE_URL = `${API_BASE_URL}/auth`;
const PROJECT_BASE_URL = `${API_BASE_URL}/project`;
const ATTENDANCE_BASE_URL = `${API_BASE_URL}/attendance`;
const FINANCE_BASE_URL = `${API_BASE_URL}/finance`;
const INVENTORY_BASE_URL = `${API_BASE_URL}/inventory`;

// API Helper Functions
class API {
  // In-flight request de-duplication and simple GET cache
  static inFlight = new Map(); // key -> Promise
  static cache = new Map(); // key -> { t: timestampMs, data }
  static CACHE_TTL_MS = 1500; // 15s default TTL for GETs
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
    const baseUrl = options.baseUrl || AUTH_BASE_URL;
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

    const method = (config.method || 'GET').toUpperCase();
    const isGet = method === 'GET';
    const cacheKey = `${method} ${url}`;

    // Serve from cache for GET unless bypassed
    if (isGet && !options.noCache) {
      const cached = this.cache.get(cacheKey);
      if (cached && (Date.now() - cached.t) < this.CACHE_TTL_MS) {
        return cached.data;
      }
    }

    // De-duplicate identical in-flight requests
    if (!options.skipDedup && this.inFlight.has(cacheKey)) {
      return this.inFlight.get(cacheKey);
    }

    try {
      const p = (async () => {
        const response = await fetch(url, config);

        // Handle 401 Unauthorized - try to refresh token
        if (response.status === 401 && !options.skipAuth) {
          const refreshed = await this.refreshAccessToken();
          if (refreshed) {
            // Retry the request with new token
            config.headers['Authorization'] = `Bearer ${this.getToken()}`;
            const retryResponse = await fetch(url, config);
            const data = await this.handleResponse(retryResponse);
            if (isGet && !options.noCache) this.cache.set(cacheKey, { t: Date.now(), data });
            return data;
          } else {
            // Refresh failed, logout user
            this.clearTokens();
            window.location.href = '/';
            throw new Error('Session expired. Please login again.');
          }
        }

        const data = await this.handleResponse(response);
        if (isGet && !options.noCache) this.cache.set(cacheKey, { t: Date.now(), data });
        return data;
      })();

      if (!options.skipDedup) this.inFlight.set(cacheKey, p);
      const result = await p;
      return result;
    } catch (error) {
      console.error('API Request Error:', error);
      throw error;
    } finally {
      if (!options || !options.skipDedup) this.inFlight.delete(cacheKey);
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
      const response = await fetch(`${AUTH_BASE_URL}/token/refresh/`, {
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
  static async getEmployees(params = {}) {
    // Build query string locally
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    ).toString();
    const endpoint = qs ? `/employees/?${qs}` : '/employees/';
    return this.request(endpoint);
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

  // Bank Management APIs
  static async getBanks(search = '') {
    const endpoint = search ? `/banks/?search=${encodeURIComponent(search)}` : '/banks/';
    return this.request(endpoint);
  }

  static async getBank(id) {
    return this.request(`/banks/${id}/`);
  }

  // Upload file (for resume, certificates, CNIC images)
  static async uploadFile(endpoint, formData) {
    const url = `${AUTH_BASE_URL}${endpoint}`;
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
    return this.request('/teams/', { baseUrl: PROJECT_BASE_URL });
  }

  static async getTeam(id) {
    return this.request(`/teams/${id}/`, { baseUrl: PROJECT_BASE_URL });
  }

  static async createTeam(teamData) {
    return this.request('/teams/', {
      method: 'POST',
      body: JSON.stringify(teamData),
      baseUrl: PROJECT_BASE_URL,
    });
  }

  static async updateTeam(id, teamData) {
    return this.request(`/teams/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(teamData),
      baseUrl: PROJECT_BASE_URL,
    });
  }

  static async deleteTeam(id) {
    return this.request(`/teams/${id}/`, {
      method: 'DELETE',
      baseUrl: PROJECT_BASE_URL,
    });
  }

  static async addTeamMember(teamId, memberData) {
    return this.request(`/teams/${teamId}/add_member/`, {
      method: 'POST',
      body: JSON.stringify(memberData),
      baseUrl: PROJECT_BASE_URL,
    });
  }

  static async removeTeamMember(teamId, memberId) {
    return this.request(`/teams/${teamId}/remove_member/`, {
      method: 'DELETE',
      body: JSON.stringify({ member_id: memberId }),
      baseUrl: PROJECT_BASE_URL,
    });
  }

  // ========== Project Management APIs ==========
  
  static async getProjects() {
    return this.request('/projects/', { baseUrl: PROJECT_BASE_URL });
  }

  static async getProject(id) {
    return this.request(`/projects/${id}/`, { baseUrl: PROJECT_BASE_URL });
  }

  static async createProject(projectData) {
    return this.request('/projects/', {
      method: 'POST',
      body: JSON.stringify(projectData),
      baseUrl: PROJECT_BASE_URL,
    });
  }

  static async updateProject(id, projectData) {
    return this.request(`/projects/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(projectData),
      baseUrl: PROJECT_BASE_URL,
    });
  }

  static async deleteProject(id) {
    return this.request(`/projects/${id}/`, {
      method: 'DELETE',
      baseUrl: PROJECT_BASE_URL,
    });
  }

  static async getProjectTasks(projectId) {
    return this.request(`/projects/${projectId}/tasks/`, { 
      baseUrl: PROJECT_BASE_URL 
    });
  }

  static async getMyProjectTasks(projectId) {
    return this.request(`/projects/${projectId}/my_tasks/`, { 
      baseUrl: PROJECT_BASE_URL 
    });
  }

  // ========== Task Management APIs ==========
  
  static async getTasks() {
    return this.request('/tasks/', { baseUrl: PROJECT_BASE_URL });
  }

  static async getTask(id) {
    return this.request(`/tasks/${id}/`, { baseUrl: PROJECT_BASE_URL });
  }

  static async createTask(taskData) {
    return this.request('/tasks/', {
      method: 'POST',
      body: JSON.stringify(taskData),
      baseUrl: PROJECT_BASE_URL,
    });
  }

  static async updateTask(id, taskData) {
    return this.request(`/tasks/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(taskData),
      baseUrl: PROJECT_BASE_URL,
    });
  }

  static async deleteTask(id) {
    return this.request(`/tasks/${id}/`, {
      method: 'DELETE',
      baseUrl: PROJECT_BASE_URL,
    });
  }

  static async getMyTasksToday() {
    return this.request('/tasks/my_tasks_today/', { 
      baseUrl: PROJECT_BASE_URL 
    });
  }

  static async getTasksByProject(projectId) {
    return this.request(`/tasks/by_project/?project_id=${projectId}`, { 
      baseUrl: PROJECT_BASE_URL 
    });
  }

  // ========== Attendance Management APIs (NEW BIOMETRIC SYSTEM) ==========
  
  // Attendance Records
  static async getAttendances() {
    return this.request('/records/', { baseUrl: ATTENDANCE_BASE_URL });
  }

  static async getAttendance(id) {
    return this.request(`/records/${id}/`, { baseUrl: ATTENDANCE_BASE_URL });
  }

  static async createAttendance(attendanceData) {
    return this.request('/records/', {
      method: 'POST',
      body: JSON.stringify(attendanceData),
      baseUrl: ATTENDANCE_BASE_URL,
    });
  }

  static async updateAttendance(id, attendanceData) {
    return this.request(`/records/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(attendanceData),
      baseUrl: ATTENDANCE_BASE_URL,
    });
  }

  static async deleteAttendance(id) {
    return this.request(`/records/${id}/`, {
      method: 'DELETE',
      baseUrl: ATTENDANCE_BASE_URL,
    });
  }

  // CSV Upload for Biometric Data
  static async uploadAttendanceCSV(file, filterDate = null) {
    const url = `${ATTENDANCE_BASE_URL}/records/upload_csv/`;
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
    const url = `${ATTENDANCE_BASE_URL}/records/download_sample_csv/`;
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
      baseUrl: ATTENDANCE_BASE_URL 
    });
  }

  // Get Upload History
  static async getUploadHistory() {
    return this.request('/upload-logs/', { 
      baseUrl: ATTENDANCE_BASE_URL 
    });
  }

  // Get Biometric Records
  static async getBiometricRecords() {
    return this.request('/biometric/', { 
      baseUrl: ATTENDANCE_BASE_URL 
    });
  }

  // Working Hours Management
  static async getWorkingHours() {
    return this.request('/working-hours/', { 
      baseUrl: ATTENDANCE_BASE_URL 
    });
  }

  static async createWorkingHours(data) {
    return this.request('/working-hours/', {
      method: 'POST',
      body: JSON.stringify(data),
      baseUrl: ATTENDANCE_BASE_URL,
    });
  }

  static async updateWorkingHours(id, data) {
    return this.request(`/working-hours/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
      baseUrl: ATTENDANCE_BASE_URL,
    });
  }

  static async deleteWorkingHours(id) {
    return this.request(`/working-hours/${id}/`, {
      method: 'DELETE',
      baseUrl: ATTENDANCE_BASE_URL,
    });
  }

  // Assign employees to template
  static async assignTemplateToEmployees(templateId, data) {
    return this.request(`/working-hours/${templateId}/assign_employees/`, {
      method: 'POST',
      body: JSON.stringify(data),
      baseUrl: ATTENDANCE_BASE_URL,
    });
  }

  // Remove employees from template
  static async removeEmployeesFromTemplate(templateId, data) {
    return this.request(`/working-hours/${templateId}/remove_employees/`, {
      method: 'POST',
      body: JSON.stringify(data),
      baseUrl: ATTENDANCE_BASE_URL,
    });
  }

  // Get assigned employees for template
  static async getTemplateAssignedEmployees(templateId) {
    return this.request(`/working-hours/${templateId}/get_assigned_employees/`, {
      baseUrl: ATTENDANCE_BASE_URL,
    });
  }

  // ========== Finance/Salary APIs ==========
  
  // Salary Calculations
  static async getSalaryCalculations() {
    return this.request('/salary-calculations/', { 
      baseUrl: FINANCE_BASE_URL 
    });
  }

  static async getSalaryCalculation(id) {
    return this.request(`/salary-calculations/${id}/`, { 
      baseUrl: FINANCE_BASE_URL 
    });
  }

  static async createSalaryCalculation(data) {
    return this.request('/salary-calculations/', {
      method: 'POST',
      body: JSON.stringify(data),
      baseUrl: FINANCE_BASE_URL,
    });
  }

  static async updateSalaryCalculation(id, data) {
    return this.request(`/salary-calculations/${id}/`, {
      method: 'PUT',
      body: JSON.stringify(data),
      baseUrl: FINANCE_BASE_URL,
    });
  }

  static async deleteSalaryCalculation(id) {
    return this.request(`/salary-calculations/${id}/`, {
      method: 'DELETE',
      baseUrl: FINANCE_BASE_URL,
    });
  }

  static async calculateAllSalaries(data) {
    return this.request('/salary-calculations/calculate_all/', {
      method: 'POST',
      body: JSON.stringify(data),
      baseUrl: FINANCE_BASE_URL,
    });
  }

  static async recalculateSalary(id) {
    return this.request(`/salary-calculations/${id}/recalculate/`, {
      method: 'POST',
      baseUrl: FINANCE_BASE_URL,
    });
  }

  static async getSalaryBreakdown(monthStart, monthEnd) {
    const params = monthStart && monthEnd ? `?month_start=${monthStart}&month_end=${monthEnd}` : '';
    return this.request(`/salary-calculations/breakdown/${params}`, { 
      baseUrl: FINANCE_BASE_URL 
    });
  }

  static async getCurrentMonthSalaries() {
    return this.request('/salary-calculations/current_month/', { 
      baseUrl: FINANCE_BASE_URL 
    });
  }

  static async getUnpaidSalaries() {
    return this.request('/salary-calculations/unpaid/', { 
      baseUrl: FINANCE_BASE_URL 
    });
  }

  // Salary Payments
  static async getSalaryPayments() {
    return this.request('/salary-payments/', { 
      baseUrl: FINANCE_BASE_URL 
    });
  }

  static async getSalaryPayment(id) {
    return this.request(`/salary-payments/${id}/`, { 
      baseUrl: FINANCE_BASE_URL 
    });
  }

  static async createSalaryPayment(data) {
    // Handle FormData differently (for file uploads)
    if (data instanceof FormData) {
      const url = `${FINANCE_BASE_URL}/salary-payments/`;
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
      baseUrl: FINANCE_BASE_URL,
    });
  }

  static async getRecentPayments() {
    return this.request('/salary-payments/recent/', { 
      baseUrl: FINANCE_BASE_URL 
    });
  }

  // New Salary System APIs
  static async getSalaries(params = {}) {
    // Build query string locally (no global helper)
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    ).toString();
    const endpoint = qs ? `/salaries/?${qs}` : '/salaries/';
    return this.request(endpoint, { baseUrl: FINANCE_BASE_URL });
  }

  static async getSalary(id) {
    return this.request(`/salaries/${id}/`, { 
      baseUrl: FINANCE_BASE_URL 
    });
  }

  static async createSalary(data) {
    return this.request('/salaries/', {
      method: 'POST',
      body: JSON.stringify(data),
      baseUrl: FINANCE_BASE_URL,
    });
  }

  static async recalculateSalaryNew(id) {
    return this.request(`/salaries/${id}/recalculate/`, {
      method: 'POST',
      baseUrl: FINANCE_BASE_URL,
    });
  }

  static async markSalaryPaid(id, data) {
    return this.request(`/salaries/${id}/mark_paid/`, {
      method: 'POST',
      body: JSON.stringify(data),
      baseUrl: FINANCE_BASE_URL,
    });
  }

  static async getSalaryBreakdownNew(payPeriodStart, payPeriodEnd) {
    const params = payPeriodStart && payPeriodEnd ? `?pay_period_start=${payPeriodStart}&pay_period_end=${payPeriodEnd}` : '';
    return this.request(`/salaries/breakdown/${params}`, { 
      baseUrl: FINANCE_BASE_URL 
    });
  }

  static async calculateAllSalariesNew(data) {
    return this.request('/salaries/calculate_all/', {
      method: 'POST',
      body: JSON.stringify(data),
      baseUrl: FINANCE_BASE_URL,
    });
  }

  // Arrears APIs
  static async getArrears() {
    return this.request('/arrears/', { 
      baseUrl: FINANCE_BASE_URL 
    });
  }

  static async createArrears(data) {
    return this.request('/arrears/', {
      method: 'POST',
      body: JSON.stringify(data),
      baseUrl: FINANCE_BASE_URL,
    });
  }

  static async deleteArrears(id) {
    return this.request(`/arrears/${id}/`, {
      method: 'DELETE',
      baseUrl: FINANCE_BASE_URL,
    });
  }

  // Deductions APIs
  static async getDeductions() {
    return this.request('/deductions/', { 
      baseUrl: FINANCE_BASE_URL 
    });
  }

  static async createDeduction(data) {
    return this.request('/deductions/', {
      method: 'POST',
      body: JSON.stringify(data),
      baseUrl: FINANCE_BASE_URL,
    });
  }

  static async deleteDeduction(id) {
    return this.request(`/deductions/${id}/`, {
      method: 'DELETE',
      baseUrl: FINANCE_BASE_URL,
    });
  }

  // Bank Slip APIs
  static async getBankSlips(params = {}) {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    ).toString();
    const endpoint = qs ? `/bank-slips/?${qs}` : '/bank-slips/';
    return this.request(endpoint, { baseUrl: FINANCE_BASE_URL });
  }

  static async getBankSlip(id) {
    return this.request(`/bank-slips/${id}/`, { 
      baseUrl: FINANCE_BASE_URL 
    });
  }

  static async generateBankSlips(salaryMonth) {
    return this.request('/bank-slips/generate/', {
      method: 'POST',
      body: JSON.stringify({ salary_month: salaryMonth }),
      baseUrl: FINANCE_BASE_URL,
    });
  }

  static async getAvailableMonths() {
    return this.request('/bank-slips/available_months/', { 
      baseUrl: FINANCE_BASE_URL 
    });
  }

  // ========== Inventory APIs ==========
  static inventoryEndpoints = {
    cpu: '/cpus/',
    laptop: '/laptops/',
    lcd: '/lcds/',
    keyboard: '/keyboards/',
    mouse: '/mice/',
    other: '/others/',
    cable: '/cables/',
    headset: '/headsets/',
  };

  static resolveInventoryEndpoint(category) {
    const key = String(category || '').toLowerCase();
    const endpoint = this.inventoryEndpoints[key];
    if (!endpoint) {
      throw new Error(`Unsupported inventory category: ${category}`);
    }
    return endpoint;
  }

  static async getInventoryItems(category, params = {}) {
    const endpointBase = this.resolveInventoryEndpoint(category);
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    ).toString();
    const endpoint = qs ? `${endpointBase}?${qs}` : endpointBase;
    return this.request(endpoint, { baseUrl: INVENTORY_BASE_URL, noCache: true });
  }

  static async getInventoryItem(category, id) {
    const endpointBase = this.resolveInventoryEndpoint(category);
    return this.request(`${endpointBase}${id}/`, { baseUrl: INVENTORY_BASE_URL, noCache: true });
  }

  static async createInventoryItem(category, data) {
    const endpointBase = this.resolveInventoryEndpoint(category);
    return this.request(endpointBase, {
      method: 'POST',
      body: JSON.stringify(data),
      baseUrl: INVENTORY_BASE_URL,
      noCache: true,
    });
  }

  static async updateInventoryItem(category, id, data) {
    const endpointBase = this.resolveInventoryEndpoint(category);
    return this.request(`${endpointBase}${id}/`, {
      method: 'PUT',
      body: JSON.stringify(data),
      baseUrl: INVENTORY_BASE_URL,
      noCache: true,
    });
  }

  static async deleteInventoryItem(category, id) {
    const endpointBase = this.resolveInventoryEndpoint(category);
    return this.request(`${endpointBase}${id}/`, {
      method: 'DELETE',
      baseUrl: INVENTORY_BASE_URL,
      noCache: true,
    });
  }

  // -------- Inventory Distributions ---------
  static async getInventoryDistributions(params = {}) {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    ).toString();
    const endpoint = qs ? `/distributions/?${qs}` : '/distributions/';
    return this.request(endpoint, { baseUrl: INVENTORY_BASE_URL, noCache: true });
  }

  static async createInventoryDistribution(data) {
    return this.request('/distributions/', {
      method: 'POST',
      body: JSON.stringify(data),
      baseUrl: INVENTORY_BASE_URL,
      noCache: true,
    });
  }

  static async updateInventoryDistribution(id, data) {
    return this.request(`/distributions/${id}/`, {
      method: 'PUT',
      body: JSON.stringify(data),
      baseUrl: INVENTORY_BASE_URL,
      noCache: true,
    });
  }

  static async deleteInventoryDistribution(id) {
    return this.request(`/distributions/${id}/`, {
      method: 'DELETE',
      baseUrl: INVENTORY_BASE_URL,
      noCache: true,
    });
  }
}

export default API;
export { API_BASE_URL, AUTH_BASE_URL, PROJECT_BASE_URL, ATTENDANCE_BASE_URL, FINANCE_BASE_URL, INVENTORY_BASE_URL };
