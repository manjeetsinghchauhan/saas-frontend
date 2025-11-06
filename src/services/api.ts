import axios from 'axios';

// Use environment variable for API URL
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle common errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Unauthorized - clear token and redirect to login
      localStorage.removeItem('authToken');
      localStorage.removeItem('userData');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API endpoints
export const authAPI = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  
  logout: () => api.post('/auth/logout'),
  
  refreshToken: () => api.post('/auth/refresh'),
  
  getProfile: () => api.get('/auth/profile'),
  
  updateProfile: (data: any) => api.put('/auth/profile', data),
};

// Users API
export const userAPI = {
  getUsers: () => api.get('/users'),
  getUser: (id: string) => api.get(`/users/${id}`),
  createUser: (data: { name: string; roleId: number; email: string; password: string }) => 
    api.post('/register/users', data),
  updateUser: (id: string, data: any) => api.put(`/users/${id}`, data),
  deleteUser: (id: string) => api.delete(`/users/${id}`),
};

// Dashboard API endpoints
export const dashboardAPI = {
  getStats: () => api.get('/dashboard/stats'),
  
  getRecentActivity: () => api.get('/dashboard/activity'),
  
  getUpcomingEvents: () => api.get('/dashboard/events'),
};

// Projects API
export const projectAPI = {
  getProjects: () => api.get('/projects'),
  getProject: (id: string) => api.get(`/projects/${id}`),
  createProject: (data: { name: string }) => api.post('/projects', data),
  updateProject: (id: string, data: any) => api.put(`/projects/${id}`, data),
  deleteProject: (id: string) => api.delete(`/projects/${id}`),
  getProjectMembers: (projectId: number) => api.get(`/projects/${projectId}/members`),
};

// Team API endpoints
export const teamAPI = {
  getTeams: () => api.get('/teams'),
  
  getTeamById: (id: string) => api.get(`/teams/${id}`),
  
  createTeam: (data: any) => api.post('/teams', data),
  
  updateTeam: (id: string, data: any) => api.put(`/teams/${id}`, data),
  
  deleteTeam: (id: string) => api.delete(`/teams/${id}`),
  
  getTeamMembers: (id: string) => api.get(`/teams/${id}/members`),
  
  addTeamMember: (id: string, data: any) => api.post(`/teams/${id}/members`, data),
  
  removeTeamMember: (id: string, memberId: string) => 
    api.delete(`/teams/${id}/members/${memberId}`),
};

// Permissions API
export const permissionsAPI = {
  getUserPermissions: () => api.get('/users/me/permissions'),
};

// Roles API
export const rolesAPI = {
  getRoles: () => api.get('/roles'),
};

// User Projects API
export const userProjectAPI = {
  assignUserToProject: (data: { userId: string; projectId: number }) => 
    api.post('/user-projects/assign', data),
  getUserProjects: (userId: string) => api.get(`/user-projects/${userId}`),
  removeUserFromProject: (userId: string, projectId: number) => 
    api.delete(`/user-projects/${userId}/${projectId}`),
};

// Chat API endpoints
export const chatAPI = {
  getOnlineUsers: () => api.get('/chat/online-users'),
  sendMessage: (data: { recipientId: string; body: string; projectId: number }) => 
    api.post('/chat/send', data),
  getChatHistory: (recipientId: string, projectId: number = 0, limit: number = 50, offset: number = 0) =>
    api.get(`/chat/history?recipientId=${recipientId}&projectId=${projectId}&limit=${limit}&offset=${offset}`),
};

// Utility functions
export const setAuthToken = (token: string) => {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    localStorage.setItem('authToken', token);
  } else {
    delete api.defaults.headers.common['Authorization'];
    localStorage.removeItem('authToken');
  }
};

export const clearAuthToken = () => {
  delete api.defaults.headers.common['Authorization'];
  localStorage.removeItem('authToken');
  localStorage.removeItem('userData');
};

export default api; 