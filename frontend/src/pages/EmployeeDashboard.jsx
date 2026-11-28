import { useState, useEffect } from 'react';
import { attendanceAPI, leaveAPI } from '../api.js';

const Icon = {
  clock: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  calendar: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  check: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>,
  zap: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
  timer: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3 2 6"/><path d="m22 6-3-3"/><path d="M6.38 18.7 4 21"/><path d="M17.64 18.67 20 21"/></svg>,
};

export default function EmployeeDashboard({ activePage }) {
  const [todayStatus, setTodayStatus] = useState(null);
  const [attendanceHistory, setAttendanceHistory] = useState([]);
  const [summary, setSummary] = useState(null);
  const [leaves, setLeaves] = useState([]);
  const [alert, setAlert] = useState(null);
  const [loading, setLoading] = useState(false);
  const [elapsed, setElapsed] = useState('');
  const [leaveForm, setLeaveForm] = useState({ leaveType: 'CASUAL', startDate: '', endDate: '', reason: '' });
  const [editingLeave, setEditingLeave] = useState(null);

  const showAlert = (msg, type = 'success') => {
    setAlert({ msg, type });
    setTimeout(() => setAlert(null), 3500);
  };

  const loadData = async () => {
    try {
      const [today, history, sum, myLeaves] = await Promise.all([
        attendanceAPI.getToday(),
        attendanceAPI.getMy(),
        attendanceAPI.getSummary(),
        leaveAPI.getMy(),
      ]);
      setTodayStatus(today.data);
      setAttendanceHistory(history.data.records);
      setSummary(sum.data);
      setLeaves(myLeaves.data.records);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    if (!todayStatus?.hasCheckedIn || todayStatus?.hasCheckedOut || !todayStatus?.record?.checkInTime) {
      setElapsed('');
      return;
    }
    const updateTimer = () => {
      const diff = Math.max(0, Date.now() - new Date(todayStatus.record.checkInTime).getTime());
      const h = String(Math.floor(diff / 3600000)).padStart(2, '0');
      const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
      const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
      setElapsed(`${h}:${m}:${s}`);
    };
    updateTimer();
    const id = setInterval(updateTimer, 1000);
    return () => clearInterval(id);
  }, [todayStatus]);

  const handleCheckIn = async () => {
    setLoading(true);
    try {
      await attendanceAPI.checkIn();
      showAlert('Checked in successfully.');
      loadData();
    } catch (e) { showAlert(e.message, 'error'); }
    finally { setLoading(false); }
  };

  const handleCheckOut = async () => {
    setLoading(true);
    try {
      const r = await attendanceAPI.checkOut();
      showAlert(r.message);
      loadData();
    } catch (e) { showAlert(e.message, 'error'); }
    finally { setLoading(false); }
  };

  const handleApplyLeave = async (e) => {
    e.preventDefault();

    if (leaveForm.startDate && leaveForm.endDate && leaveForm.endDate < leaveForm.startDate) {
      showAlert('End date cannot be before start date.', 'error');
      return;
    }
    if (leaveForm.reason.trim().length < 3) {
      showAlert('Reason must be at least 3 characters.', 'error');
      return;
    }

    setLoading(true);
    try {
      await leaveAPI.apply(leaveForm);
      showAlert('Leave request submitted.');
      setLeaveForm({ leaveType: 'CASUAL', startDate: '', endDate: '', reason: '' });
      loadData();
    } catch (err) { showAlert(err.message, 'error'); }
    finally { setLoading(false); }
  };

  const handleUpdateLeave = async (e) => {
    e.preventDefault();

    if (editingLeave.startDate && editingLeave.endDate && editingLeave.endDate < editingLeave.startDate) {
      showAlert('End date cannot be before start date.', 'error');
      return;
    }

    setLoading(true);
    try {
      await leaveAPI.update(editingLeave.id, {
        leaveType: editingLeave.leaveType,
        startDate: editingLeave.startDate,
        endDate: editingLeave.endDate,
        reason: editingLeave.reason,
      });
      showAlert('Leave request updated.');
      setEditingLeave(null);
      loadData();
    } catch (err) { showAlert(err.message, 'error'); }
    finally { setLoading(false); }
  };

  const handleDeleteLeave = async (id) => {
    try {
      await leaveAPI.delete(id);
      showAlert('Leave request cancelled.');
      loadData();
    } catch (e) { showAlert(e.message, 'error'); }
  };

  const fmtTime = (iso) => iso ? new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—';
  const fmtDate = (iso) => iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
  const toInputDate = (iso) => iso ? new Date(iso).toISOString().split('T')[0] : '';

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

  const isActive = todayStatus?.hasCheckedIn && !todayStatus?.hasCheckedOut;

  if (activePage === 'dashboard') return (
    <div>
      {alert && <div className={`alert alert-${alert.type}`}>{alert.msg}</div>}

      <div className="punch-widget">
        <div className={`punch-icon ${isActive ? 'active' : ''}`}>{Icon.clock}</div>
        <div className="punch-info">
          <h3>Today&apos;s Attendance</h3>
          {!todayStatus?.hasCheckedIn && <p>You haven&apos;t checked in yet today.</p>}
          {isActive && <p>Checked in at <strong className="tabular">{fmtTime(todayStatus.record?.checkInTime)}</strong> — session active</p>}
          {todayStatus?.hasCheckedOut && (
            <p>Shift completed — <strong className="tabular">{todayStatus.record?.totalHours}h</strong> logged ({todayStatus.record?.status.replace('_', ' ')})</p>
          )}
        </div>
        {elapsed && <div className="punch-timer">{elapsed}</div>}
        {!todayStatus?.hasCheckedIn && (
          <button className="btn btn-success btn-lg" onClick={handleCheckIn} disabled={loading}>Check In →</button>
        )}
        {isActive && (
          <button className="btn btn-danger btn-lg" onClick={handleCheckOut} disabled={loading}>Check Out</button>
        )}
        {todayStatus?.hasCheckedOut && badge(todayStatus.record?.status || 'PRESENT')}
      </div>

      {summary && (
        <div className="stats-row">
          <div className="stat-card"><div className="stat-icon">{Icon.calendar}</div><div className="stat-info"><h4 className="tabular">{summary.totalDaysLogged}</h4><p>Days Logged</p></div></div>
          <div className="stat-card"><div className="stat-icon">{Icon.check}</div><div className="stat-info"><h4 className="tabular">{summary.presentDays}</h4><p>Present Days</p></div></div>
          <div className="stat-card"><div className="stat-icon">{Icon.zap}</div><div className="stat-info"><h4 className="tabular">{summary.halfDays}</h4><p>Half Days</p></div></div>
          <div className="stat-card"><div className="stat-icon">{Icon.timer}</div><div className="stat-info"><h4 className="tabular">{summary.totalHoursWorked}h</h4><p>Hours This Month</p></div></div>
        </div>
      )}

      <div className="grid-2">
        <div className="card">
          <div className="card-header"><h3>Recent Attendance</h3></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>In</th><th>Out</th><th>Hours</th><th>Status</th></tr></thead>
              <tbody>
                {attendanceHistory.slice(0, 5).map((r) => (
                  <tr key={r.id}>
                    <td>{fmtDate(r.date)}</td>
                    <td className="tabular">{fmtTime(r.checkInTime)}</td>
                    <td className="tabular">{fmtTime(r.checkOutTime)}</td>
                    <td className="tabular">{r.totalHours != null ? `${r.totalHours}h` : '—'}</td>
                    <td>{badge(r.status)}</td>
                  </tr>
                ))}
                {attendanceHistory.length === 0 && (
                  <tr><td colSpan={5}><div className="empty-state"><p>No attendance records yet</p></div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3>Recent Leave Requests</h3></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Type</th><th>Dates</th><th>Status</th></tr></thead>
              <tbody>
                {leaves.slice(0, 5).map((l) => (
                  <tr key={l.id}>
                    <td><strong>{l.leaveType}</strong></td>
                    <td>{fmtDate(l.startDate)} → {fmtDate(l.endDate)}</td>
                    <td>{badge(l.status)}</td>
                  </tr>
                ))}
                {leaves.length === 0 && (
                  <tr><td colSpan={3}><div className="empty-state"><p>No leave requests yet</p></div></td></tr>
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
        <div className="card-header"><h3>Attendance History</h3></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Check In</th><th>Check Out</th><th>Total Hours</th><th>Status</th></tr></thead>
            <tbody>
              {attendanceHistory.map((r) => (
                <tr key={r.id}>
                  <td>{fmtDate(r.date)}</td>
                  <td className="tabular">{fmtTime(r.checkInTime)}</td>
                  <td className="tabular">{fmtTime(r.checkOutTime)}</td>
                  <td className="tabular">{r.totalHours != null ? `${r.totalHours}h` : '—'}</td>
                  <td>{badge(r.status)}</td>
                </tr>
              ))}
              {attendanceHistory.length === 0 && (
                <tr><td colSpan={5}><div className="empty-state"><p>No records found</p></div></td></tr>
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
      <div className="grid-3">
        <div className="card">
          <div className="card-header"><h3>My Leave Requests</h3></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Type</th><th>From</th><th>To</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {leaves.map((l) => (
                  <tr key={l.id}>
                    <td><strong>{l.leaveType}</strong></td>
                    <td>{fmtDate(l.startDate)}</td>
                    <td>{fmtDate(l.endDate)}</td>
                    <td style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.reason}</td>
                    <td>{badge(l.status)}</td>
                    <td>
                      {l.status === 'PENDING' && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => setEditingLeave({
                              id: l.id,
                              leaveType: l.leaveType,
                              startDate: toInputDate(l.startDate),
                              endDate: toInputDate(l.endDate),
                              reason: l.reason,
                            })}
                          >
                            Edit
                          </button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDeleteLeave(l.id)}>Cancel</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {leaves.length === 0 && (
                  <tr><td colSpan={6}><div className="empty-state"><p>No leave requests yet</p></div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3>Apply for Leave</h3></div>
          <form onSubmit={handleApplyLeave}>
            <div className="form-group">
              <label>Leave Type</label>
              <select value={leaveForm.leaveType} onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })}>
                <option value="CASUAL">Casual Leave</option>
                <option value="SICK">Sick Leave</option>
                <option value="ANNUAL">Annual Leave</option>
              </select>
            </div>
            <div className="form-group">
              <label>Start Date</label>
              <input type="date" value={leaveForm.startDate} onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>End Date</label>
              <input type="date" value={leaveForm.endDate} onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Reason</label>
              <textarea rows={3} value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} required placeholder="Brief reason for leave..." />
            </div>
            <button className="btn btn-primary" type="submit" style={{ width: '100%' }} disabled={loading}>Submit Request →</button>
          </form>
        </div>
      </div>

      {editingLeave && (
        <div className="modal-backdrop" onClick={() => setEditingLeave(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Leave Request</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditingLeave(null)}>✕</button>
            </div>
            <form className="modal-body" onSubmit={handleUpdateLeave}>
              <div className="form-group">
                <label>Leave Type</label>
                <select value={editingLeave.leaveType} onChange={(e) => setEditingLeave({ ...editingLeave, leaveType: e.target.value })}>
                  <option value="CASUAL">Casual Leave</option>
                  <option value="SICK">Sick Leave</option>
                  <option value="ANNUAL">Annual Leave</option>
                </select>
              </div>
              <div className="form-group">
                <label>Start Date</label>
                <input type="date" value={editingLeave.startDate} onChange={(e) => setEditingLeave({ ...editingLeave, startDate: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>End Date</label>
                <input type="date" value={editingLeave.endDate} onChange={(e) => setEditingLeave({ ...editingLeave, endDate: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Reason</label>
                <textarea rows={3} value={editingLeave.reason} onChange={(e) => setEditingLeave({ ...editingLeave, reason: e.target.value })} required />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setEditingLeave(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={loading}>Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  return null;
}
