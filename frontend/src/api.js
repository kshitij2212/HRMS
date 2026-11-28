const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('hrms_token');
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  } catch (networkErr) {
    throw new Error('Network error: Unable to reach the server. Please check your connection.');
  }

  if (res.status === 401 && token) {
    localStorage.removeItem('hrms_token');
    localStorage.removeItem('hrms_user');
    window.location.reload();
    throw new Error('Session expired. Please log in again.');
  }

  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error('Server returned an invalid response.');
  }

  if (!res.ok) {
    throw new Error(data.message || 'Something went wrong');
  }
  return data;
}

export const authAPI = {
  login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  getMe: () => request('/auth/me'),
  getUsers: (status) => request(`/auth/users${status ? `?status=${status}` : ''}`),
  createUser: (body) => request('/auth/users', { method: 'POST', body: JSON.stringify(body) }),
  updateUserStatus: (id, status) => request(`/auth/users/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
};

export const attendanceAPI = {
  checkIn: () => request('/attendance/check-in', { method: 'POST' }),
  checkOut: () => request('/attendance/check-out', { method: 'POST' }),
  getToday: () => request('/attendance/today'),
  getMy: (page = 1) => request(`/attendance/my?page=${page}&limit=10`),
  getSummary: (month) => request(`/attendance/summary${month ? `?month=${month}` : ''}`),
  getAll: (date) => request(`/attendance/all${date ? `?date=${date}` : ''}`),
};

export const leaveAPI = {
  apply: (body) => request('/leaves', { method: 'POST', body: JSON.stringify(body) }),
  getMy: (page = 1) => request(`/leaves/my?page=${page}&limit=10`),
  getAll: (status) => request(`/leaves${status ? `?status=${status}` : ''}`),
  getById: (id) => request(`/leaves/${id}`),
  update: (id, body) => request(`/leaves/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  updateStatus: (id, status) => request(`/leaves/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  delete: (id) => request(`/leaves/${id}`, { method: 'DELETE' }),
};
