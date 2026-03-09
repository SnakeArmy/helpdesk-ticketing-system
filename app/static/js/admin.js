/**
 * Admin Dashboard — KPIs, charts, ticket management, user management.
 */

// Guard
if (!requireAuth()) throw new Error('Not authenticated');
if (getUserRole() !== 'admin') {
    window.location.href = '/dashboard';
    throw new Error('Not admin');
}

// Populate navbar
document.getElementById('user-name').textContent = getUserName() || 'Admin';
document.getElementById('user-avatar').textContent = (getUserName() || 'A').charAt(0).toUpperCase();

function logout() {
    clearAuth();
    window.location.href = '/';
}

let currentTicketId = null;
let priorityChart = null;
let departmentChart = null;

// ─── Tab Switching ───────────────────────────────────────────────────────────

function switchAdminTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

    document.getElementById(`tab-${tab}-btn`).classList.add('active');
    document.getElementById(`tab-${tab}`).classList.add('active');

    if (tab === 'users') loadUsers();
}

// ─── Dashboard Stats ─────────────────────────────────────────────────────────

async function loadDashboard() {
    try {
        const stats = await apiFetch('/admin/dashboard');

        // KPIs
        animateNumber('kpi-total', stats.total_tickets);
        animateNumber('kpi-open', stats.open_tickets);
        animateNumber('kpi-progress', stats.in_progress_tickets);
        animateNumber('kpi-resolved', stats.resolved_tickets);

        // Charts
        renderPriorityChart(stats.priority_breakdown);
        renderDepartmentChart(stats.department_breakdown);
    } catch (err) {
        showToast('Failed to load dashboard: ' + err.message, 'error');
    }
}

function animateNumber(elementId, target) {
    const el = document.getElementById(elementId);
    const duration = 600;
    const start = performance.now();
    const initial = parseInt(el.textContent) || 0;

    function update(now) {
        const elapsed = now - start;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
        el.textContent = Math.round(initial + (target - initial) * eased);
        if (progress < 1) requestAnimationFrame(update);
    }
    requestAnimationFrame(update);
}

// ─── Charts ──────────────────────────────────────────────────────────────────

const chartColors = {
    low: '#6ee7b7',
    medium: '#60a5fa',
    high: '#fb923c',
    critical: '#f87171',
    it: '#6366f1',
    hr: '#8b5cf6',
    finance: '#10b981',
    operations: '#f59e0b',
    marketing: '#ec4899',
};

function renderPriorityChart(data) {
    const canvas = document.getElementById('priority-chart');
    const wrapper = canvas.parentElement;
    canvas.width = wrapper.clientWidth;
    canvas.height = wrapper.clientHeight || 260;
    const ctx = canvas.getContext('2d');

    if (priorityChart) priorityChart.destroy();

    priorityChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(data).map(k => k.charAt(0).toUpperCase() + k.slice(1)),
            datasets: [{
                data: Object.values(data),
                backgroundColor: Object.keys(data).map(k => chartColors[k] || '#64748b'),
                borderColor: 'transparent',
                borderWidth: 0,
                hoverOffset: 8,
            }]
        },
        options: {
            responsive: false,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#94a3b8', font: { family: 'Inter', size: 12 }, padding: 16, usePointStyle: true }
                }
            }
        }
    });
}

function renderDepartmentChart(data) {
    const canvas = document.getElementById('department-chart');
    const wrapper = canvas.parentElement;
    canvas.width = wrapper.clientWidth;
    canvas.height = wrapper.clientHeight || 260;
    const ctx = canvas.getContext('2d');

    if (departmentChart) departmentChart.destroy();

    departmentChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: Object.keys(data).map(k => k.toUpperCase()),
            datasets: [{
                label: 'Tickets',
                data: Object.values(data),
                backgroundColor: Object.keys(data).map(k => chartColors[k] || '#64748b'),
                borderRadius: 6,
                borderSkipped: false,
                barThickness: 36,
            }]
        },
        options: {
            responsive: false,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: { grid: { display: false }, ticks: { color: '#94a3b8', font: { family: 'Inter', size: 11 } } },
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: { color: '#64748b', font: { family: 'Inter', size: 11 }, stepSize: 1 }
                }
            }
        }
    });
}

// ─── Tickets Table ───────────────────────────────────────────────────────────

async function loadAdminTickets() {
    const tbody = document.getElementById('tickets-table-body');
    tbody.innerHTML = '<tr><td colspan="9"><div class="loading-overlay"><span class="spinner"></span> Loading...</div></td></tr>';

    const status = document.getElementById('admin-filter-status').value;
    const priority = document.getElementById('admin-filter-priority').value;
    const department = document.getElementById('admin-filter-dept').value;

    let endpoint = '/admin/tickets?';
    if (status) endpoint += `status=${status}&`;
    if (priority) endpoint += `priority=${priority}&`;
    if (department) endpoint += `department=${department}&`;

    try {
        const data = await apiFetch(endpoint);
        renderTicketsTable(data.tickets);
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;color:var(--danger)">${err.message}</td></tr>`;
    }
}

function renderTicketsTable(tickets) {
    const tbody = document.getElementById('tickets-table-body');

    if (!tickets || tickets.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9"><div class="empty-state"><div class="empty-state-icon">📭</div><h3>No tickets found</h3></div></td></tr>`;
        return;
    }

    tbody.innerHTML = tickets.map(t => `
    <tr>
      <td style="color:var(--text-primary);font-weight:600">#${t.id}</td>
      <td style="color:var(--text-primary);max-width:200px;overflow:hidden;text-overflow:ellipsis">${escapeHtml(t.subject)}</td>
      <td>${escapeHtml(t.submitter_name || '—')}</td>
      <td><span class="${priorityClass(t.priority)}">${t.priority}</span></td>
      <td><span class="badge badge-dept">${t.department.toUpperCase()}</span></td>
      <td><span class="${statusClass(t.status)}">${statusLabel(t.status)}</span></td>
      <td>${t.assignee_name ? escapeHtml(t.assignee_name) : '<span style="color:var(--text-muted)">—</span>'}</td>
      <td>${formatDate(t.created_at)}</td>
      <td>
        <div style="display:flex;gap:4px">
          ${!t.assigned_to ? `<button class="btn btn-primary btn-sm" onclick="claimTicket(${t.id})">Claim</button>` : ''}
          <button class="btn btn-secondary btn-sm" onclick="openTicketDetail(${t.id})">View</button>
        </div>
      </td>
    </tr>
  `).join('');
}

// ─── Ticket Actions ──────────────────────────────────────────────────────────

async function claimTicket(id) {
    try {
        await apiFetch(`/admin/tickets/${id}/claim`, { method: 'PATCH' });
        showToast('Ticket claimed!', 'success');
        loadAdminTickets();
        loadDashboard();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function openTicketDetail(id) {
    currentTicketId = id;
    const modal = document.getElementById('ticket-detail-modal');
    modal.classList.remove('hidden');

    try {
        // Fetch ticket details (use user endpoint which admins can access)
        const ticket = await apiFetch(`/tickets/${id}`);

        document.getElementById('detail-title').textContent = `Ticket #${ticket.id}`;
        document.getElementById('detail-status').value = ticket.status;

        document.getElementById('detail-info').innerHTML = `
      <div style="display:grid;gap:var(--space-sm)">
        <div><strong style="color:var(--text-primary)">${escapeHtml(ticket.subject)}</strong></div>
        <div style="font-size:var(--font-sm);color:var(--text-secondary);line-height:1.6">${escapeHtml(ticket.description)}</div>
        <div style="display:flex;gap:var(--space-sm);flex-wrap:wrap;margin-top:var(--space-sm)">
          <span class="${priorityClass(ticket.priority)}">${ticket.priority}</span>
          <span class="badge badge-dept">${ticket.department.toUpperCase()}</span>
          <span class="${statusClass(ticket.status)}">${statusLabel(ticket.status)}</span>
        </div>
        <div style="font-size:var(--font-xs);color:var(--text-muted);margin-top:var(--space-xs)">
          Submitted by <strong>${escapeHtml(ticket.submitter_name || '—')}</strong> · ${formatDate(ticket.created_at)}
          ${ticket.assignee_name ? ` · Assigned to <strong>${escapeHtml(ticket.assignee_name)}</strong>` : ''}
        </div>
      </div>
    `;

        // Load notes
        loadNotes(id);
    } catch (err) {
        showToast(err.message, 'error');
        closeTicketModal();
    }
}

function closeTicketModal() {
    document.getElementById('ticket-detail-modal').classList.add('hidden');
    currentTicketId = null;
}

async function updateTicketStatus() {
    if (!currentTicketId) return;
    const newStatus = document.getElementById('detail-status').value;

    try {
        await apiFetch(`/admin/tickets/${currentTicketId}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status: newStatus }),
        });
        showToast('Status updated!', 'success');
        loadAdminTickets();
        loadDashboard();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ─── Resolution Notes ────────────────────────────────────────────────────────

async function loadNotes(ticketId) {
    const container = document.getElementById('detail-notes');

    try {
        const notes = await apiFetch(`/admin/tickets/${ticketId}/notes`);

        if (!notes || notes.length === 0) {
            container.innerHTML = '<p style="color:var(--text-muted);font-size:var(--font-sm)">No notes yet.</p>';
            return;
        }

        container.innerHTML = notes.map(n => `
      <div class="note-item">
        <div class="note-header">
          <span class="note-author">${escapeHtml(n.author_name || 'Admin')}</span>
          <span class="note-date">${formatDate(n.created_at)}</span>
        </div>
        <div class="note-content">${escapeHtml(n.content)}</div>
      </div>
    `).join('');
    } catch (err) {
        container.innerHTML = `<p style="color:var(--danger);font-size:var(--font-sm)">Error loading notes</p>`;
    }
}

async function addNote() {
    if (!currentTicketId) return;
    const input = document.getElementById('note-input');
    const content = input.value.trim();
    if (!content) return;

    try {
        await apiFetch(`/admin/tickets/${currentTicketId}/notes`, {
            method: 'POST',
            body: JSON.stringify({ content }),
        });
        input.value = '';
        showToast('Note added!', 'success');
        loadNotes(currentTicketId);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ─── User Management ─────────────────────────────────────────────────────────

async function loadUsers() {
    const tbody = document.getElementById('users-table-body');
    tbody.innerHTML = '<tr><td colspan="7"><div class="loading-overlay"><span class="spinner"></span> Loading...</div></td></tr>';

    try {
        const users = await apiFetch('/admin/users');
        renderUsersTable(users);
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--danger)">${err.message}</td></tr>`;
    }
}

function renderUsersTable(users) {
    const tbody = document.getElementById('users-table-body');
    const myId = parseInt(getUserId());

    tbody.innerHTML = users.map(u => `
    <tr>
      <td style="color:var(--text-primary);font-weight:600">#${u.id}</td>
      <td style="color:var(--text-primary)">${escapeHtml(u.full_name)}</td>
      <td>${escapeHtml(u.email)}</td>
      <td><span class="badge ${u.role === 'admin' ? 'badge-high' : 'badge-medium'}">${u.role}</span></td>
      <td><span class="badge ${u.is_active ? 'badge-resolved' : 'badge-critical'}">${u.is_active ? 'Active' : 'Inactive'}</span></td>
      <td>${formatDate(u.created_at)}</td>
      <td>
        ${u.id !== myId ? `
          <button class="btn btn-secondary btn-sm" onclick="toggleRole(${u.id}, '${u.role === 'admin' ? 'user' : 'admin'}')">
            ${u.role === 'admin' ? 'Demote' : 'Promote'}
          </button>
        ` : '<span style="color:var(--text-muted);font-size:var(--font-xs)">You</span>'}
      </td>
    </tr>
  `).join('');
}

async function toggleRole(userId, newRole) {
    try {
        await apiFetch(`/admin/users/${userId}/role`, {
            method: 'PATCH',
            body: JSON.stringify({ role: newRole }),
        });
        showToast(`User role updated to ${newRole}`, 'success');
        loadUsers();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ─── Utilities ───────────────────────────────────────────────────────────────

function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ─── Initial Load ────────────────────────────────────────────────────────────

loadDashboard();
loadAdminTickets();
