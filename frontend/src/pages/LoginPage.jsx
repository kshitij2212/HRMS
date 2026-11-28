import { useState } from 'react';
import { authAPI } from '../api.js';

export default function LoginPage({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', department: 'Engineering' });
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (isRegister && form.name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        const res = await authAPI.register(form);
        setSuccessMsg(res.message || 'Account request submitted. Please wait for admin approval.');
        setForm({ name: '', email: '', password: '', department: 'Engineering' });
        setIsRegister(false);
      } else {
        const res = await authAPI.login({ email: form.email, password: form.password });
        localStorage.setItem('hrms_token', res.data.token);
        localStorage.setItem('hrms_user', JSON.stringify(res.data.user));
        onLogin(res.data.user);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (email, password) => {
    setError('');
    setLoading(true);
    try {
      const res = await authAPI.login({ email, password });
      localStorage.setItem('hrms_token', res.data.token);
      localStorage.setItem('hrms_user', JSON.stringify(res.data.user));
      onLogin(res.data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const set = (k, v) => setForm({ ...form, [k]: v });

  return (
    <div className="auth-wrapper">
      <div className="brand-header">
        <div className="brand-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        </div>
        <span className="brand-name">HRMS PORTAL</span>
      </div>

      <div className="auth-card">
        <div className="auth-card-header">
          <h2>{isRegister ? 'Create an account' : 'Welcome back'}</h2>
          <p>{isRegister ? 'Sign up to manage your attendance & leaves' : 'Sign in to manage your attendance'}</p>
        </div>

        <div className="auth-card-body">
          {error && <div className="error-banner">{error}</div>}
          {successMsg && <div className="alert alert-success">{successMsg}</div>}

          <form onSubmit={handleSubmit}>
            {isRegister && (
              <div>
                <label className="field-label">Full Name</label>
                <div className="input-box">
                  <span className="input-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                  </span>
                  <input type="text" value={form.name} onChange={(e) => set('name', e.target.value)} required placeholder="Rahul Sharma" />
                </div>
              </div>
            )}

            <div>
              <label className="field-label">Email Address</label>
              <div className="input-box">
                <span className="input-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                </span>
                <input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} required placeholder="you@company.com" />
              </div>
            </div>

            <div>
              <label className="field-label">Password</label>
              <div className="input-box">
                <span className="input-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                </span>
                <input type="password" value={form.password} onChange={(e) => set('password', e.target.value)} required placeholder="••••••••" />
              </div>
            </div>

            {isRegister && (
              <div>
                <label className="field-label">Department</label>
                <div className="input-box">
                  <span className="input-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/></svg>
                  </span>
                  <select value={form.department} onChange={(e) => set('department', e.target.value)}>
                    <option>Engineering</option>
                    <option>Human Resources</option>
                    <option>Marketing</option>
                    <option>Finance</option>
                    <option>Sales</option>
                  </select>
                </div>
              </div>
            )}

            <button type="submit" className="btn-black" disabled={loading}>
              {loading ? 'Please wait...' : isRegister ? 'Sign Up →' : 'Sign In →'}
            </button>
          </form>

          {!isRegister && (
            <>
              <div className="divider-text">Testing</div>
              <button
                type="button"
                className="btn-demo"
                disabled={loading}
                onClick={() => handleDemoLogin('admin@gmail.com', 'Admin@123')}
              >
                Login as Demo Admin
              </button>
              <button
                type="button"
                className="btn-demo"
                disabled={loading}
                onClick={() => handleDemoLogin('kshitij@gmail.com', 'Employee@123')}
              >
                Login as Demo Employee
              </button>
            </>
          )}

          <div className="auth-switch">
            {isRegister ? 'Already have an account?' : "Don't have an account?"}
            <button type="button" onClick={() => { setIsRegister(!isRegister); setError(''); setSuccessMsg(''); }}>
              {isRegister ? 'Sign In' : 'Sign Up'}
            </button>
          </div>
        </div>
      </div>

    </div>
  );
}
