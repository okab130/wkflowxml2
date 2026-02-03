import axios from 'axios';

const API_BASE_URL = 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const workflowAPI = {
  // ユーザー
  getUsers: () => api.get('/users'),
  getUser: (id) => api.get(`/users/${id}`),
  
  // ワークフロー定義
  getWorkflows: () => api.get('/workflows'),
  getWorkflow: (id) => api.get(`/workflows/${id}`),
  createWorkflow: (data) => api.post('/workflows', data),
  
  // フォーム定義
  getForms: () => api.get('/forms'),
  getForm: (formId) => api.get(`/forms/${formId}`),
  
  // ワークフローインスタンス
  getInstances: (params) => api.get('/instances', { params }),
  getInstance: (id) => api.get(`/instances/${id}`),
  createInstance: (data) => api.post('/instances', data),
  
  // 承認タスク
  getTasks: (params) => api.get('/tasks', { params }),
  approveTask: (id, data) => api.post(`/tasks/${id}/approve`, data),
  rejectTask: (id, data) => api.post(`/tasks/${id}/reject`, data),
  
  // ヘルスチェック
  healthCheck: () => api.get('/health'),
};

export default api;
