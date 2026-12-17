import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { login } from '../api';
import { useAuth } from '../AuthContext';

export function LoginPage() {
  const { login: saveLogin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const data = await login(email, password);
      saveLogin(data.token, data.user);
      navigate('/');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not log in.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="narrow-page">
      <h1>Log in</h1>
      <p className="muted">Use your email or username.</p>

      {error && <p className="alert error">{error}</p>}

      <form className="form" onSubmit={handleSubmit}>
        <label htmlFor="email">Email or username</label>
        <input
          id="email"
          type="text"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          maxLength={255}
          required
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          maxLength={100}
          required
        />

        <button type="submit" className="button" disabled={loading}>
          {loading ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <p>
        No account yet? <Link to="/register">Sign up</Link>
      </p>
    </section>
  );
}
