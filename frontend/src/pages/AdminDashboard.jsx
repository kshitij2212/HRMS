import { useState, useEffect } from 'react';
import { attendanceAPI, leaveAPI, authAPI } from '../api.js';

const Icon = {
  users: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  list: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>,
  clock: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  file: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>,
};

export default function AdminDashboard({ activePage }) {
  const [attendances, setAttendances] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [users, setUsers] = useState([]);
  const [filterDate, setFilterDate] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterUserStatus, setFilterUserStatus] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'EMPLOYEE', department: 'Engineering' });
  const [creating, setCreating] = useState(false);
  const [alert, setAlert] = useState(null);

  const showAlert = (msg, type = 'success') => {
    setAlert({ msg, type });
    setTimeout(() => setAlert(null), 3500);
  };

  const loadAttendances = async () => {
    try {
      const r = await attendanceAPI.getAll(filterDate || undefined);
      setAttendances(r.data);
    } catch (e) { console.error(e); }
  };

  const loadLeaves = async () => {
    try {
      const r = await leaveAPI.getAll(filterStatus || undefined);
      setLeaves(r.data);
    } catch (e) { console.error(e); }
  };

  const loadUsers = async () => {
    try {
      const r = await authAPI.getUsers(filterUserStatus || undefined);
      setUsers(r.data);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadAttendances(); loadLeaves(); loadUsers(); }, []);
  useEffect(() => { loadAttendances(); }, [filterDate]);
  useEffect(() => { loadLeaves(); }, [filterStatus]);
  useEffect(() => { loadUsers(); }, [filterUserStatus]);

  const handleLeaveAction = async (id, status) => {
    try {
      await leaveAPI.updateStatus(id, status);
      showAlert(`Leave ${status.toLowerCase()} successfully.`);
      loadLeaves();
    } catch (e) { showAlert(e.message, 'error'); }
  };

  const handleDeleteLeave = async (id) => {
    try {
      await leaveAPI.delete(id);
      showAlert('Leave request deleted.');
      loadLeaves();
    } catch (e) { showAlert(e.message, 'error'); }
  };

  const handleUserAction = async (id, status) => {
    try {
      await authAPI.updateUserStatus(id, status);
      showAlert(`User ${status.toLowerCase()} successfully.`);
      loadUsers();
    } catch (e) { showAlert(e.message, 'error'); }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (newUser.name.trim().length < 2) {
      showAlert('Name must be at least 2 characters.', 'error');
      return;
    }
    if (newUser.password.length < 6) {
      showAlert('Password must be at least 6 characters.', 'error');
      return;
    }
    setCreating(true);
    try {
      await authAPI.createUser(newUser);
      showAlert('User created successfully.');
      setNewUser({ name: '', email: '', password: '', role: 'EMPLOYEE', department: 'Engineering' });
      setShowCreateUser(false);
      loadUsers();
    } catch (err) {
      showAlert(err.message, 'error');
    } finally {
      setCreating(false);
    }
  };

  const fmtTime = (iso) => iso ? new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—';
  const fmtDate = (iso) => iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

  const badge = (s) => {
    const m = {
      CHECKED_IN: 'badge-checked-in',
      PRESENT: 'badge-present',
      HALF_DAY: 'badge-half-day',
      SHORT_HOURS: 'badge-short',
      PENDING: 'badge-pending',
      APPROVED: 'badge-approved',
      REJECTED: 'badge-rejected',
    };
    return <span className={`badge ${m[s] || ''}`}>{s.replace('_', ' ')}</span>;
  };

  const pendingLeaves = leaves.filter((l) => l.status === 'PENDING').length;
  const pendingUsers = users.filter((u) => u.status === 'PENDING');
  const totalEmployees = [...new Set(attendances.map((a) => a.userId))].length;

  const filteredAttendances = attendances.filter((r) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return r.user?.name?.toLowerCase().includes(q) || r.user?.department?.toLowerCase().includes(q);
  });

  if (activePage === 'dashboard') return (
    <div>
      {alert && <div className={`alert alert-${alert.type}`}>{alert.msg}</div>}

      <div className="stats-row">
        <div className="stat-card"><div className="stat-icon">{Icon.users}</div><div className="stat-info"><h4 className="tabular">{totalEmployees}</h4><p>Active Staff</p></div></div>
        <div className="stat-card"><div className="stat-icon">{Icon.list}</div><div className="stat-info"><h4 className="tabular">{attendances.length}</h4><p>Attendance Logs</p></div></div>
        <div className="stat-card"><div className="stat-icon">{Icon.clock}</div><div className="stat-info"><h4 className="tabular">{pendingLeaves}</h4><p>Pending Leaves</p></div></div>
        <div className="stat-card"><div className="stat-icon">{Icon.file}</div><div className="stat-info"><h4 className="tabular">{pendingUsers.length}</h4><p>Pending Users</p></div></div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header"><h3>Recent Attendance</h3></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Employee</th><th>Date</th><th>In</th><th>Out</th><th>Hours</th><th>Status</th></tr></thead>
              <tbody>
                {attendances.slice(0, 8).map((r) => (
                  <tr key={r.id}>
                    <td><div className="td-name">{r.user?.name}</div><div className="td-sub">{r.user?.department}</div></td>
                    <td>{fmtDate(r.date)}</td>
                    <td className="tabular">{fmtTime(r.checkInTime)}</td>
                    <td className="tabular">{fmtTime(r.checkOutTime)}</td>
                    <td className="tabular">{r.totalHours != null ? `${r.totalHours}h` : '—'}</td>
                    <td>{badge(r.status)}</td>
                  </tr>
                ))}
                {attendances.length === 0 && <tr><td colSpan={6}><div className="empty-state"><p>No attendance records yet</p></div></td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3>Pending Approvals</h3></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Employee</th><th>Type</th><th>Dates</th><th>Actions</th></tr></thead>
              <tbody>
                {leaves.filter((l) => l.status === 'PENDING').slice(0, 6).map((l) => (
                  <tr key={l.id}>
                    <td><div className="td-name">{l.user?.name}</div><div className="td-sub">{l.user?.department}</div></td>
                    <td><strong>{l.leaveType}</strong></td>
                    <td>{fmtDate(l.startDate)} → {fmtDate(l.endDate)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-approve btn-sm" onClick={() => handleLeaveAction(l.id, 'APPROVED')}>Approve</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleLeaveAction(l.id, 'REJECTED')}>Reject</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {leaves.filter((l) => l.status === 'PENDING').length === 0 && (
                  <tr><td colSpan={4}><div className="empty-state"><p>All caught up! No pending requests.</p></div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );

  if (activePage === 'attendance') return (
    <div>
      {alert && <div className={`alert alert-${alert.type}`}>{alert.msg}</div>}
      <div className="card">
        <div className="card-header">
          <h3>Employee Attendance Records</h3>
          <div className="filter-bar">
            <input
              type="text"
              placeholder="Search employee or dept..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <input type="date" value={filterDate} onChange={(e) => setFilterDate(e.target.value)} />
            {(filterDate || searchQuery) && (
              <button className="btn btn-ghost btn-sm" onClick={() => { setFilterDate(''); setSearchQuery(''); }}>Clear</button>
            )}
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Employee</th><th>Department</th><th>Date</th><th>Check In</th><th>Check Out</th><th>Hours</th><th>Status</th></tr></thead>
            <tbody>
              {filteredAttendances.map((r) => (
                <tr key={r.id}>
                  <td><div className="td-name">{r.user?.name}</div><div className="td-sub">{r.user?.email}</div></td>
                  <td>{r.user?.department}</td>
                  <td>{fmtDate(r.date)}</td>
                  <td className="tabular">{fmtTime(r.checkInTime)}</td>
                  <td className="tabular">{fmtTime(r.checkOutTime)}</td>
                  <td className="tabular">{r.totalHours != null ? `${r.totalHours}h` : '—'}</td>
                  <td>{badge(r.status)}</td>
                </tr>
              ))}
              {filteredAttendances.length === 0 && (
                <tr><td colSpan={7}><div className="empty-state"><p>No attendance records found</p></div></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  if (activePage === 'leaves') return (
    <div>
      {alert && <div className={`alert alert-${alert.type}`}>{alert.msg}</div>}
      <div className="card">
        <div className="card-header">
          <h3>Leave Requests</h3>
          <div className="filter-bar">
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Employee</th><th>Type</th><th>From</th><th>To</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {leaves.map((l) => (
                <tr key={l.id}>
                  <td><div className="td-name">{l.user?.name}</div><div className="td-sub">{l.user?.department}</div></td>
                  <td><strong>{l.leaveType}</strong></td>
                  <td>{fmtDate(l.startDate)}</td>
                  <td>{fmtDate(l.endDate)}</td>
                  <td style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.reason}</td>
                  <td>{badge(l.status)}</td>
                  <td>
                    {l.status === 'PENDING' ? (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-approve btn-sm" onClick={() => handleLeaveAction(l.id, 'APPROVED')}>Approve</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleLeaveAction(l.id, 'REJECTED')}>Reject</button>
                      </div>
                    ) : (
                      <button className="btn btn-ghost btn-sm" onClick={() => handleDeleteLeave(l.id)}>Delete</button>
                    )}
                  </td>
                </tr>
              ))}
              {leaves.length === 0 && (
                <tr><td colSpan={7}><div className="empty-state"><p>No leave requests found</p></div></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  if (activePage === 'users') return (
    <div>
      {alert && <div className={`alert alert-${alert.type}`}>{alert.msg}</div>}
      <div className="card">
        <div className="card-header">
          <h3>User Management &amp; Approvals</h3>
          <div className="filter-bar">
            <select value={filterUserStatus} onChange={(e) => setFilterUserStatus(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="PENDING">Pending Approval</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>
            <button className="btn btn-primary btn-sm" onClick={() => setShowCreateUser(true)}>+ Create User</button>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Department</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><div className="td-name">{u.name}</div></td>
                  <td>{u.email}</td>
                  <td>{u.department}</td>
                  <td><strong>{u.role}</strong></td>
                  <td>{badge(u.status)}</td>
                  <td>
                    {u.status === 'PENDING' ? (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-approve btn-sm" onClick={() => handleUserAction(u.id, 'APPROVED')}>Approve</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleUserAction(u.id, 'REJECTED')}>Reject</button>
                      </div>
                    ) : (
                      <span className="td-sub">{fmtDate(u.createdAt)}</span>
                    )}
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr><td colSpan={6}><div className="empty-state"><p>No users found</p></div></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showCreateUser && (
        <div className="modal-backdrop" onClick={() => setShowCreateUser(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Create New User</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowCreateUser(false)}>✕</button>
            </div>
            <form className="modal-body" onSubmit={handleCreateUser}>
              <div className="form-group">
                <label>Full Name</label>
                <input type="text" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} required placeholder="Rahul Sharma" />
              </div>
              <div className="form-group">
                <label>Email Address</label>
                <input type="email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} required placeholder="user@company.com" />
              </div>
              <div className="form-group">
                <label>Password</label>
                <input type="password" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} required placeholder="Min 6 characters" />
              </div>
              <div className="form-group">
                <label>Department</label>
                <select value={newUser.department} onChange={(e) => setNewUser({ ...newUser, department: e.target.value })}>
                  <option>Engineering</option>
                  <option>Human Resources</option>
                  <option>Marketing</option>
                  <option>Finance</option>
                  <option>Sales</option>
                </select>
              </div>
              <div className="form-group">
                <label>Role</label>
                <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}>
                  <option value="EMPLOYEE">Employee</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowCreateUser(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={creating}>{creating ? 'Creating...' : 'Create User'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  return null;
}
