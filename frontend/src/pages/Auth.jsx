import { useState } from 'react';
import api, { errorText } from '../services/api';

export default function Auth({ onLogin }) {
  const [isNew, setNew] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const body = Object.fromEntries(new FormData(e.target));
      const { data } = await api.post(`/auth/${isNew ? 'register' : 'login'}`, body);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      onLogin(data.user);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setNew((prev) => !prev);
    setError('');
  };

  return (
    <section
      aria-labelledby="auth-heading"
      style={{ maxWidth: '30rem', margin: '1.5rem auto' }}
    >
      <div className="vl-card" style={{ padding: '1.75rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
          <span
            className="vl-role-badge"
            style={{ marginBottom: '0.75rem' }}
          >
            {isNew ? 'Join VoiceLearn' : 'Welcome Back'}
          </span>
          <h1 id="auth-heading" style={{ margin: '0.25rem 0 0.4rem', fontSize: '1.6rem' }}>
            {isNew ? 'Create your account' : 'Log in to learn by listening'}
          </h1>
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.95rem' }}>
            {isNew
              ? 'Choose Student or Teacher to get your personalized accessible dashboard.'
              : 'Your role is verified securely by the server when you sign in.'}
          </p>
        </div>

        <form
          onSubmit={submit}
          style={{
            margin: 0,
            padding: 0,
            border: 'none',
            boxShadow: 'none',
            background: 'transparent',
          }}
        >
          {isNew && (
            <>
              <label htmlFor="auth-name">
                Full Name
                <input
                  id="auth-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Enter your name"
                  required
                />
              </label>

              <label htmlFor="auth-role">
                I am a
                <select id="auth-role" name="role" defaultValue="student">
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                </select>
              </label>
            </>
          )}

          <label htmlFor="auth-email">
            Email
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
            />
          </label>

          <label htmlFor="auth-password">
            Password
            <input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={isNew ? 'new-password' : 'current-password'}
              placeholder={isNew ? 'At least 8 characters' : 'Enter your password'}
              minLength={isNew ? 8 : undefined}
              required
            />
          </label>

          {error && (
            <p
              role="alert"
              style={{
                color: '#9B1C31',
                background: 'var(--soft)',
                border: '1px solid var(--accent)',
                padding: '0.65rem 0.85rem',
                borderRadius: '10px',
                fontWeight: 600,
                margin: '0.75rem 0',
              }}
            >
              {error}
            </p>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1.1rem' }}>
            <button type="submit" className="vl-btn vl-btn--full" disabled={loading}>
              {loading
                ? isNew
                  ? 'Creating account…'
                  : 'Logging in…'
                : isNew
                  ? 'Register'
                  : 'Log in'}
            </button>

            <button
              type="button"
              className="vl-btn vl-btn--secondary vl-btn--full"
              onClick={toggleMode}
              disabled={loading}
            >
              {isNew ? 'I already have an account' : 'Create a new account'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}