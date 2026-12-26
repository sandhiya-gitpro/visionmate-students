import { useEffect, useState } from 'react';
import { Routes, Route, NavLink, Navigate, useNavigate } from 'react-router-dom';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Search from './pages/Search';
import Vision from './pages/Vision';

function parseStoredUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [user, setUser] = useState(parseStoredUser);
  const [contrast, setContrast] = useState(false);
  const [size, setSize] = useState(18);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.style.fontSize = `${size}px`;
    document.documentElement.dataset.contrast = contrast ? 'high' : 'normal';
  }, [size, contrast]);

  const handleLogin = (loggedInUser) => {
    if (loggedInUser) {
      localStorage.setItem('user', JSON.stringify(loggedInUser));
    }
    setUser(loggedInUser);
    setMenuOpen(false);
    navigate('/', { replace: true });
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setMenuOpen(false);
    navigate('/', { replace: true });
  };

  const roleLabel =
    user?.role === 'teacher'
      ? 'Teacher Mode'
      : user?.role === 'student'
        ? 'Student Mode'
        : 'Member';

  return (
    <div className={`vl-shell ${user ? 'vl-shell--authed' : 'vl-shell--auth'}`}>
      <a className="vl-skip" href="#main">
        Skip to content
      </a>

      {user ? (
        <>
          <aside
            className={`vl-sidebar ${menuOpen ? 'is-open' : ''}`}
            aria-label="Primary navigation"
          >
            <div className="vl-brand">
              <span className="vl-brand-mark" aria-hidden="true">
                VL
              </span>
              <div>
                <strong className="vl-brand-name">VoiceLearn</strong>
                <span className="vl-brand-sub">Accessible Learning</span>
              </div>
              <button
                type="button"
                className="vl-icon-btn vl-mobile-close"
                aria-label="Close navigation menu"
                onClick={() => setMenuOpen(false)}
              >
                ×
              </button>
            </div>

            <nav className="vl-nav" aria-label="Workspace sections">
              <NavLink
                to="/"
                end
                className={({ isActive }) => `vl-nav-link ${isActive ? 'is-active' : ''}`}
                onClick={() => setMenuOpen(false)}
              >
                <span className="vl-nav-icon" aria-hidden="true">◈</span>
                <span>{user.role === 'teacher' ? 'Teacher Dashboard' : 'Student Dashboard'}</span>
              </NavLink>

              <NavLink
                to="/search"
                className={({ isActive }) => `vl-nav-link ${isActive ? 'is-active' : ''}`}
                onClick={() => setMenuOpen(false)}
              >
                <span className="vl-nav-icon" aria-hidden="true">🎤</span>
                <span>Voice Search</span>
              </NavLink>

              <NavLink
                to="/vision"
                className={({ isActive }) => `vl-nav-link ${isActive ? 'is-active' : ''}`}
                onClick={() => setMenuOpen(false)}
              >
                <span className="vl-nav-icon" aria-hidden="true">👁</span>
                <span>AI Vision Assistant</span>
              </NavLink>
            </nav>

            <div className="vl-profile-card">
              <div className="vl-profile-row">
                <span className="vl-avatar" aria-hidden="true">
                  {(user.name || 'U').slice(0, 1).toUpperCase()}
                </span>
                <div className="vl-profile-meta">
                  <strong className="vl-profile-name">{user.name || 'User'}</strong>
                  <span className="vl-role-badge" aria-label={`Current role: ${roleLabel}`}>
                    {roleLabel}
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="vl-btn vl-btn--secondary vl-btn--full"
                onClick={logout}
                title="Sign out to switch between Student and Teacher accounts"
              >
                Switch Account / Log out
              </button>
            </div>
          </aside>

          <div className="vl-main-area">
            <header className="vl-topbar">
              <div className="vl-topbar-left">
                <button
                  type="button"
                  className="vl-icon-btn vl-mobile-toggle"
                  aria-expanded={menuOpen}
                  aria-label="Open navigation menu"
                  onClick={() => setMenuOpen((prev) => !prev)}
                >
                  ☰
                </button>
                <span className="vl-role-pill">{roleLabel}</span>
              </div>

              <div className="vl-a11y-bar" role="group" aria-label="Accessibility controls">
                <button
                  type="button"
                  className="vl-chip-btn"
                  aria-pressed={contrast}
                  onClick={() => setContrast((prev) => !prev)}
                >
                  High contrast
                </button>
                <button
                  type="button"
                  className="vl-chip-btn"
                  aria-label="Smaller text"
                  onClick={() => setSize((prev) => Math.max(14, prev - 2))}
                >
                  A−
                </button>
                <button
                  type="button"
                  className="vl-chip-btn"
                  aria-label="Larger text"
                  onClick={() => setSize((prev) => Math.min(28, prev + 2))}
                >
                  A+
                </button>
              </div>
            </header>

            <main id="main" className="vl-content" tabIndex={-1}>
              <Routes>
                <Route path="/" element={<Dashboard user={user} />} />
                <Route path="/search" element={<Search user={user} />} />
                <Route path="/vision" element={<Vision user={user} />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </div>
        </>
      ) : (
        <div className="vl-auth-wrap">
          <header className="vl-auth-header">
            <div className="vl-brand">
              <span className="vl-brand-mark" aria-hidden="true">
                VL
              </span>
              <div>
                <strong className="vl-brand-name">VoiceLearn</strong>
                <span className="vl-brand-sub">AI-Powered Accessible Learning</span>
              </div>
            </div>

            <div className="vl-a11y-bar" role="group" aria-label="Accessibility controls">
              <button
                type="button"
                className="vl-chip-btn"
                aria-pressed={contrast}
                onClick={() => setContrast((prev) => !prev)}
              >
                High contrast
              </button>
              <button
                type="button"
                className="vl-chip-btn"
                aria-label="Smaller text"
                onClick={() => setSize((prev) => Math.max(14, prev - 2))}
              >
                A−
              </button>
              <button
                type="button"
                className="vl-chip-btn"
                aria-label="Larger text"
                onClick={() => setSize((prev) => Math.min(28, prev + 2))}
              >
                A+
              </button>
            </div>
          </header>

          <main id="main" className="vl-auth-main" tabIndex={-1}>
            <Auth onLogin={handleLogin} />
          </main>
        </div>
      )}
    </div>
  );
}