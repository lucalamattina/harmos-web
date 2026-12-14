import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token.trim()}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Only log out when a token was stored; otherwise the login form handles the error.
    const token = localStorage.getItem('token');
    if (error.response?.status === 401 && token) {
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      window.dispatchEvent(new Event('auth-logout'));
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const loginUser = async (email, password) => {
  try {
    const response = await api.post('/api/authenticate', { email, password });
    const { token } = response.data;
    
    localStorage.setItem('token', token);
    
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const logoutUser = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  window.dispatchEvent(new Event('auth-logout'));
};

export const requestPasswordReset = async (email) => {
  try {
    const response = await api.post('/api/users/forgot-password', { email });
    return response.data;
  } catch (error) {
    throw error;
  }
};



export const getSchedules = async (params = {}) => {
  const response = await api.get('/api/schedules', { params });
  return response.data;
};



export const getUserById = async (id) => {
  if (!id) throw new Error("User ID is required");
  const response = await api.get(`/api/users/${id}`);
  return response.data;
};

export const getPatientById = async (id) => {
  if (!id) throw new Error("Patient ID is required");
  const response = await api.get(`/api/patients/${id}`);
  return response.data;
};

export const getUsers = async (params = {}) => {
  const response = await api.get('/api/users', { params });
  // The endpoint is paginated; return its content, or an empty array if the shape is unexpected.
  if (response.data && Array.isArray(response.data.content)) {
    return response.data.content;
  }
  return Array.isArray(response.data) ? response.data : [];
};

export const getPatients = async (params = {}) => {
  const response = await api.get('/api/patients', { params });
  if (response.data && Array.isArray(response.data.content)) {
    return response.data.content;
  }
  return Array.isArray(response.data) ? response.data : [];
};

export const createSchedule = async (scheduleData) => {
  const response = await api.post('/api/schedules', scheduleData);
  return response.data;
};

export const deleteSchedule = async (id) => {
  if (!id) throw new Error("Schedule ID is required");
  await api.delete(`/api/schedules/${id}`);
};





export default api;