/**
 * User Dashboard — ticket list and submission logic.
 */

// Guard: require authentication
if (!requireAuth()) throw new Error('Not authenticated');

// Populate navbar
document.getElementById('user-name').textContent = getUserName() || 'User';
document.getElementById('user-avatar').textContent = (getUserName() || 'U').charAt(0).toUpperCase();

function logout() {
    clearAuth();
    window.location.href = '/';
}

// ─── Load Tickets ────────────────────────────────────────────────────────────

async function loadTickets() {
    const container = document.getElementById('ticket-list');
    container.innerHTML = '<div class="loading-overlay"><span class="spinner"></span> Loading tickets...</div>';

    const statusFilter = document.getElementById('filter-status').value;
    const priorityFilter = document.getElementById('filter-priority').value;

    let endpoint = '/tickets?';
    if (statusFilter) endpoint += `status=${statusFilter}&`;
    if (priorityFilter) endpoint += `priority=${priorityFilter}&`;

    try {
        const data = await apiFetch(endpoint);
        renderTickets(data.tickets, container);
    } catch (err) {
        container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">⚠️</div><h3>Error loading tickets</h3><p>${err.message}</p></div>`;
    }
}

function renderTickets(tickets, container) {
    if (!tickets || tickets.length === 0) {
        container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📭</div>
        <h3>No tickets found</h3>
        <p>Submit a new ticket to get started.</p>
      </div>`;
        return;
    }

    container.innerHTML = tickets.map((t, i) => `
    <div class="ticket-card" style="animation-delay: ${i * 60}ms">
      <div class="ticket-card-content">
        <h3>#${t.id} — ${escapeHtml(t.subject)}</h3>
        <div class="ticket-card-meta">
          <span class="${priorityClass(t.priority)}">${t.priority}</span>
          <span class="${statusClass(t.status)}">${statusLabel(t.status)}</span>
          <span class="badge badge-dept">${t.department.toUpperCase()}</span>
          <span class="ticket-card-date">${formatDate(t.created_at)}</span>
        </div>
      </div>
      <div class="ticket-card-actions">
        ${t.assigned_to ? `<span style="font-size:var(--font-xs);color:var(--text-muted)">Assigned to: ${escapeHtml(t.assignee_name || 'Admin')}</span>` : '<span style="font-size:var(--font-xs);color:var(--text-muted)">Unassigned</span>'}
      </div>
    </div>
  `).join('');
}

// ─── New Ticket Modal ────────────────────────────────────────────────────────

function openNewTicketModal() {
    document.getElementById('new-ticket-modal').classList.remove('hidden');
    document.getElementById('ticket-subject').focus();
}

function closeNewTicketModal() {
    document.getElementById('new-ticket-modal').classList.add('hidden');
    document.getElementById('ticket-form').reset();
}

function closeModalOnOverlay(e) {
    if (e.target.classList.contains('modal-overlay')) {
        closeNewTicketModal();
    }
}

async function handleSubmitTicket(e) {
    e.preventDefault();
    const btn = document.getElementById('submit-ticket-btn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Submitting...';

    const payload = {
        subject: document.getElementById('ticket-subject').value.trim(),
        description: document.getElementById('ticket-description').value.trim(),
        priority: document.getElementById('ticket-priority').value,
        department: document.getElementById('ticket-department').value,
    };

    try {
        await apiFetch('/tickets', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
        showToast('Ticket submitted successfully!', 'success');
        closeNewTicketModal();
        loadTickets();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Submit Ticket';
    }
}

// ─── Utilities ───────────────────────────────────────────────────────────────

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// Initial load
loadTickets();
