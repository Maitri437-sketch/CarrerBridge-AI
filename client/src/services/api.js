import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const SERVER_BASE_URL = API_BASE_URL.replace(/\/api\/?$/, '');
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || SERVER_BASE_URL;

export const getFileUrl = (relativePath) => {
  if (!relativePath) return '';
  if (/^https?:\/\//i.test(relativePath)) return relativePath;
  return `${SERVER_BASE_URL}${relativePath.startsWith('/') ? '' : '/'}${relativePath}`;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cb_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || '';
      if (!url.includes('/auth/login') && !url.includes('/auth/register')) {
        localStorage.removeItem('cb_token');
      }
    }
    return Promise.reject(error);
  }
);

export const fetchHealthStatus = async () => {
  const { data } = await api.get('/health');
  return data;
};

export const authApi = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  getMe: () => api.get('/auth/me').then((r) => r.data),
  updateProfile: (payload) => api.put('/auth/profile', payload).then((r) => r.data),
  changePassword: (payload) => api.put('/auth/change-password', payload).then((r) => r.data),
  forgotPassword: (payload) => api.post('/auth/forgot-password', payload).then((r) => r.data),
  resetPassword: (token, payload) => api.post(`/auth/reset-password/${token}`, payload).then((r) => r.data),
};

export const studentApi = {
  getProfile: () => api.get('/students/profile').then((r) => r.data),
  updateProfile: (payload) => api.put('/students/profile', payload).then((r) => r.data),
  uploadResume: (formData) =>
    api.post('/students/upload-resume', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data),
  getDashboard: () => api.get('/students/dashboard').then((r) => r.data),
};

export const recruiterApi = {
  getProfile: () => api.get('/recruiters/profile').then((r) => r.data),
  updateProfile: (payload) => api.put('/recruiters/profile', payload).then((r) => r.data),
  getDashboard: () => api.get('/recruiters/dashboard').then((r) => r.data),
  searchCandidates: (params) => api.get('/recruiters/candidates/search', { params }).then((r) => r.data),
  aiAnalyzeCandidates: (jobId) => api.get(`/recruiters/jobs/${jobId}/ai-analyze`).then((r) => r.data),
};

export const companyApi = {
  getCompanies: (params) => api.get('/companies', { params }).then((r) => r.data),
  getCompanyById: (id) => api.get(`/companies/${id}`).then((r) => r.data),
  createCompany: (payload) => api.post('/companies', payload).then((r) => r.data),
  updateCompany: (id, payload) => api.put(`/companies/${id}`, payload).then((r) => r.data),
};

export const jobApi = {
  getJobs: (params) => api.get('/jobs', { params }).then((r) => r.data),
  getJobById: (id) => api.get(`/jobs/${id}`).then((r) => r.data),
  createJob: (payload) => api.post('/jobs', payload).then((r) => r.data),
  updateJob: (id, payload) => api.put(`/jobs/${id}`, payload).then((r) => r.data),
  deleteJob: (id) => api.delete(`/jobs/${id}`).then((r) => r.data),
  getRecruiterJobs: () => api.get('/jobs/recruiter/my-jobs').then((r) => r.data),
  getSavedJobs: () => api.get('/jobs/saved').then((r) => r.data),
  saveJob: (jobId) => api.post('/jobs/saved', { jobId }).then((r) => r.data),
  unsaveJob: (jobId) => api.delete(`/jobs/saved/${jobId}`).then((r) => r.data),
};

export const applicationApi = {
  apply: (payload) => api.post('/applications', payload).then((r) => r.data),
  getMyApplications: () => api.get('/applications/my-applications').then((r) => r.data),
  getById: (id) => api.get(`/applications/${id}`).then((r) => r.data),
  getJobApplications: (jobId, params) =>
    api.get(`/applications/job/${jobId}`, { params }).then((r) => r.data),
  updateStatus: (id, payload) => api.patch(`/applications/${id}/status`, payload).then((r) => r.data),
};

export const resumeApi = {
  getMyResume: () => api.get('/resumes/my-resume').then((r) => r.data),
  saveResume: (payload) => api.post('/resumes/save', payload).then((r) => r.data),
  uploadPdf: (formData) =>
    api.post('/resumes/upload-pdf', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data),
};

export const interviewApi = {
  schedule: (payload) => api.post('/interviews/schedule', payload).then((r) => r.data),
  getStudentInterviews: () => api.get('/interviews/student').then((r) => r.data),
  getRecruiterInterviews: () => api.get('/interviews/recruiter').then((r) => r.data),
  updateInterview: (id, payload) => api.put(`/interviews/${id}`, payload).then((r) => r.data),
};

export const notificationApi = {
  getNotifications: () => api.get('/notifications').then((r) => r.data),
  markAsRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllAsRead: () => api.patch('/notifications/mark-all-read').then((r) => r.data),
  deleteNotification: (id) => api.delete(`/notifications/${id}`).then((r) => r.data),
};

export const messageApi = {
  startConversation: (recipientId) =>
    api.post('/messages/conversations', { recipientId }).then((r) => r.data),
  getConversations: () => api.get('/messages/conversations').then((r) => r.data),
  getMessages: (conversationId) =>
    api.get(`/messages/conversations/${conversationId}`).then((r) => r.data),
  sendMessage: (payload) => api.post('/messages/messages', payload).then((r) => r.data),
};

export const aiApi = {
  analyzeResume: (formDataOrBody) => {
    const isFormData = formDataOrBody instanceof FormData;
    return api
      .post(
        '/ai/analyze-resume',
        formDataOrBody,
        isFormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
      )
      .then((r) => r.data);
  },
  getSkillGap: (targetRole) =>
    api.get('/ai/skill-gap', { params: targetRole ? { targetRole } : {} }).then((r) => r.data),
  getJobMatch: (jobId) => api.get(`/ai/job-match/${jobId}`).then((r) => r.data),
  chat: (messages) => api.post('/ai/chat', { messages }).then((r) => r.data),
};

export const adminApi = {
  getAnalytics: () => api.get('/admin/analytics').then((r) => r.data),
  getCharts: () => api.get('/admin/charts').then((r) => r.data),
  getStudents: (params) => api.get('/admin/students', { params }).then((r) => r.data),
  toggleUserStatus: (userId) =>
    api.patch(`/admin/users/${userId}/toggle-status`).then((r) => r.data),
  getRecruiters: () => api.get('/admin/recruiters').then((r) => r.data),
  getCompanies: (params) => api.get('/admin/companies', { params }).then((r) => r.data),
  verifyCompany: (companyId, payload) =>
    api.patch(`/admin/companies/${companyId}/verify`, payload).then((r) => r.data),
  getJobs: () => api.get('/admin/jobs').then((r) => r.data),
  approveJob: (jobId, approvalStatus) =>
    api.patch(`/admin/jobs/${jobId}/approve`, { approvalStatus }).then((r) => r.data),
  getApplications: () => api.get('/admin/applications').then((r) => r.data),
};

export const analyticsApi = {
  getOverview: () => api.get('/analytics/overview').then((r) => r.data),
  getTrends: () => api.get('/analytics/trends').then((r) => r.data),
};

export default api;
