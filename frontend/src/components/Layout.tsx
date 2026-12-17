import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <div className="app">
      <header className="site-header">
        <div className="header-inner">
          <Link to="/" className="logo">
            IdeaHub
          </Link>

          <nav className="main-nav">
            <Link to="/">Feed</Link>

            {user && (
              <>
                <Link to="/my-ideas">My Ideas</Link>
                <Link to="/ideas/new">Propose Idea</Link>
                <Link to="/profile">Profile</Link>
                {user.role === 'admin' && <Link to="/admin">Admin</Link>}
              </>
            )}
          </nav>

          <div className="account-nav">
            {user ? (
              <>
                <span className="current-user">{user.username}</span>
                <button className="button button-small" onClick={handleLogout}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login">Log in</Link>
                <Link to="/register" className="button button-small">
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="page">
        <Outlet />
      </main>

      <footer className="site-footer">
        <p>IdeaHub — share ideas, vote and discuss.</p>
      </footer>
    </div>
  );
}
