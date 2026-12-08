import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const initialRegister = {
  name: '',
  email: '',
  mobile: '',
  address: '',
  password: '',
  confirmPassword: ''
};

export default function Login({ initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState(initialRegister);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode]);

  const switchMode = nextMode => {
    setMode(nextMode);
    setError('');
    setShowPassword(false);
  };

  const submitLogin = async event => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await api.post('/auth/login', form);
      login(response.data.token, response.data.user);
      navigate(response.data.user.role === 'admin' ? '/admin' : '/customer');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const submitRegister = async event => {
    event.preventDefault();
    setError('');
    if (registerForm.password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    if (registerForm.password !== registerForm.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      const response = await api.post('/auth/register', registerForm);
      login(response.data.token, response.data.user);
      navigate('/customer');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-page">
      <div className={`auth-card ${mode === 'register' ? 'auth-card-wide' : ''}`}>
        <div className="auth-brand"><span className="auth-mark" aria-hidden="true">F</span><span>FreshMart</span></div>
        <h2>{mode === 'register' ? 'Create account' : 'Welcome'}</h2>
        <p>{mode === 'register' ? 'Register as a new customer to start shopping fresh groceries.' : 'Sign in to shop fresh or manage your store.'}</p>
        <div className="btn-group w-100 mb-3" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`btn btn-sm ${mode === 'login' ? 'btn-success' : 'btn-outline-success'}`}
            onClick={() => switchMode('login')}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`btn btn-sm ${mode === 'register' ? 'btn-success' : 'btn-outline-success'}`}
            onClick={() => switchMode('register')}
          >
            New customer
          </button>
        </div>
        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {mode === 'login' ? (
          <form onSubmit={submitLogin}>
            <label className="form-label" htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              className="form-control mb-3"
              value={form.email}
              onChange={event => { setError(''); setForm({ ...form, email: event.target.value }); }}
              required
            />
            <label className="form-label" htmlFor="login-password">Password</label>
            <div className="input-group mb-2">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className="form-control"
                value={form.password}
                onChange={event => { setError(''); setForm({ ...form, password: event.target.value }); }}
                required
              />
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setShowPassword(value => !value)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            <div className="d-flex justify-content-between align-items-center mb-3 gap-2">
              <button type="button" className="btn btn-link p-0 small" onClick={() => switchMode('register')}>
                New customer? Create account
              </button>
              <span className="text-muted small">Need help? Contact admin</span>
            </div>
            <button className="btn btn-success w-100 py-2" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
          </form>
        ) : (
          <form onSubmit={submitRegister}>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label" htmlFor="register-name">Full name</label>
                <input
                  id="register-name"
                  type="text"
                  autoComplete="name"
                  className="form-control"
                  value={registerForm.name}
                  onChange={event => { setError(''); setRegisterForm({ ...registerForm, name: event.target.value }); }}
                  required
                />
              </div>
              <div className="col-md-6">
                <label className="form-label" htmlFor="register-email">Email address</label>
                <input
                  id="register-email"
                  type="email"
                  autoComplete="email"
                  className="form-control"
                  value={registerForm.email}
                  onChange={event => { setError(''); setRegisterForm({ ...registerForm, email: event.target.value }); }}
                  required
                />
              </div>
              <div className="col-md-6">
                <label className="form-label" htmlFor="register-mobile">Mobile (optional)</label>
                <input
                  id="register-mobile"
                  type="tel"
                  autoComplete="tel"
                  className="form-control"
                  value={registerForm.mobile}
                  onChange={event => { setError(''); setRegisterForm({ ...registerForm, mobile: event.target.value }); }}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label" htmlFor="register-password">Password</label>
                <div className="input-group">
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    className="form-control"
                    minLength={8}
                    placeholder="At least 8 characters"
                    value={registerForm.password}
                    onChange={event => { setError(''); setRegisterForm({ ...registerForm, password: event.target.value }); }}
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowPassword(value => !value)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
              <div className="col-md-6">
                <label className="form-label" htmlFor="register-confirm-password">Confirm password</label>
                <input
                  id="register-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className="form-control"
                  minLength={8}
                  value={registerForm.confirmPassword}
                  onChange={event => { setError(''); setRegisterForm({ ...registerForm, confirmPassword: event.target.value }); }}
                  required
                />
              </div>
              <div className="col-md-6">
                <label className="form-label" htmlFor="register-address">Delivery address (optional)</label>
                <input
                  id="register-address"
                  type="text"
                  autoComplete="street-address"
                  className="form-control"
                  value={registerForm.address}
                  onChange={event => { setError(''); setRegisterForm({ ...registerForm, address: event.target.value }); }}
                />
              </div>
            </div>
            <button className="btn btn-success w-100 py-2 mt-4" disabled={loading}>
              {loading ? 'Creating account…' : 'Create customer account'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
