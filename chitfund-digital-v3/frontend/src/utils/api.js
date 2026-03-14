import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const api = axios.create({ baseURL: API_BASE, headers: { 'Content-Type': 'application/json' } });

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) { localStorage.clear(); window.location.href = '/login'; }
    return Promise.reject(err);
  }
);

export default api;

// Auth
export const sendOTP = (phone) => api.post('/api/auth/send-otp', { phone });
export const verifyOTP = (phone, otp, name) => api.post('/api/auth/verify-otp', { phone, otp, name });
export const getMe = () => api.get('/api/auth/me');

// Users
export const getUser = (id) => api.get(`/api/users/${id}`);
export const updateUser = (id, data) => api.put(`/api/users/${id}`, data);
export const getCreditScore = (id) => api.get(`/api/users/${id}/credit-score`);

// Documents
export const getDocStatus = () => api.get('/api/documents/status');
export const getMyDocs = () => api.get('/api/documents/my');
export const uploadDocument = (formData) => api.post('/api/documents/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });

// Groups
export const createGroup = (data) => api.post('/api/groups/create', data);
export const listGroups = () => api.get('/api/groups/');
export const getGroup = (id) => api.get(`/api/groups/${id}`);
export const getGroupMembers = (id) => api.get(`/api/groups/${id}/members`);
export const joinGroup = (id) => api.post(`/api/groups/${id}/join`);
export const myGroups = () => api.get('/api/groups/my/groups');

// Leader admin
export const getLeaderDashboard = (groupId) => api.get(`/api/groups/${groupId}/admin/dashboard`);
export const openAuction = (groupId) => api.post(`/api/groups/${groupId}/admin/open-auction`);
export const scheduleAuction = (groupId, scheduled_date) => api.post(`/api/groups/${groupId}/admin/schedule-auction`, { scheduled_date });
export const closeAuction = (groupId) => api.post(`/api/groups/${groupId}/admin/close-auction`);
export const getLeaderBids = (groupId) => api.get(`/api/groups/${groupId}/admin/bids`);
export const removeMember = (groupId, memberId) => api.post(`/api/groups/${groupId}/admin/remove-member/${memberId}`);

// Contributions
export const submitContribution = (formData) => api.post('/api/contributions/submit', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
export const getContributions = (groupId, month) => api.get(`/api/contributions/${groupId}/${month}`);
export const getContributionHistory = (userId) => api.get(`/api/contributions/history/${userId}`);

// Auctions
export const getCurrentAuction = (groupId) => api.get(`/api/auctions/${groupId}/current`);
export const placeBid = (auctionId, amount) => api.post(`/api/auctions/${auctionId}/bid`, { amount });
export const getAuctionBids = (auctionId) => api.get(`/api/auctions/${auctionId}/bids`);
export const getAuctionHistory = (groupId) => api.get(`/api/auctions/history/${groupId}`);
