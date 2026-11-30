import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLogin } from '../hooks/useAuth';

export default function Login() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const login = useLogin();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      await login.mutateAsync({ username, password });
      navigate('/dashboard');
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Login failed';
      setError(errorMessage);
    }
  };

  return (
    <div className="min-h-[calc(100vh-200px)] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="card p-8">
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center gap-2 text-2xl font-display text-valentine-600 dark:text-valentine-400 mb-6">
              <span className="animate-heart-beat">♡</span>
              <span className="font-semibold text-xl">AH Valentine's</span>
            </Link>
            <h1 className="text-2xl font-display font-bold text-valentine-900 dark:text-valentine-100">Welcome back</h1>
            <p className="text-valentine-600 dark:text-valentine-400 mt-2">Sign in to your anonymous profile</p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-300 text-sm" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="username" className="label">Username</label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input"
                placeholder="your_username"
                required
                autoComplete="username"
                disabled={login.isPending}
              />
            </div>

            <div>
              <label htmlFor="password" className="label">Password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
                placeholder="••••••••"
                required
                autoComplete="current-password"
                disabled={login.isPending}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={login.isPending}
            >
              {login.isPending ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-valentine-600 dark:text-valentine-400">
            Don't have an account?{' '}
            <Link to="/register" className="text-valentine-600 dark:text-valentine-400 hover:text-valentine-700 dark:hover:text-valentine-300 font-medium">
              Register
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}