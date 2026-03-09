/**
 * Helpdesk API Client
 * Wraps fetch() with JWT auth header injection and error handling.
 */

const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('helpdesk_token');
}

function setToken(token) {
  localStorage.setItem('helpdesk_token', token);
}

function clearAuth() {
  localStorage.removeItem('helpdesk_token');
  localStorage.removeItem('helpdesk_role');
  localStorage.removeItem('helpdesk_user_id');
  localStorage.removeItem('helpdesk_user_name');
}

function getUserRole() {
  return localStorage.getItem('helpdesk_role');
}

function getUserName() {
  return localStorage.getItem('helpdesk_user_name');
}

function getUserId() {
  return localStorage.getItem('helpdesk_user_id');
}

/**
 * Make an authenticated API request.
 */
async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    clearAuth();
    window.location.href = '/';
    throw new Error('Session expired');
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(error.detail || `Request failed (${response.status})`);
  }

  // Handle 204 No Content
  if (response.status === 204) return null;
  return response.json();
}

/**
 * Show a toast notification.
 */
function showToast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const icons = { success: '✓', error: '✕', info: 'ℹ' };
  toast.innerHTML = `<span>${icons[type] || '•'}</span> ${message}`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
    if (container.children.length === 0) container.remove();
  }, 3000);
}

/**
 * Format a date string for display.
 */
function formatDate(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  const diff = now - d;
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;

  return d.toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}

/**
 * Get CSS class for priority badge.
 */
function priorityClass(priority) {
  return `badge badge-${priority}`;
}

/**
 * Get CSS class for status badge.
 */
function statusClass(status) {
  return `badge badge-${status}`;
}

/**
 * Human-readable status label.
 */
function statusLabel(status) {
  const labels = { open: 'Open', in_progress: 'In Progress', resolved: 'Resolved' };
  return labels[status] || status;
}

/**
 * Check if user is logged in and redirect if not.
 */
function requireAuth() {
  if (!getToken()) {
    window.location.href = '/';
    return false;
  }
  return true;
}
