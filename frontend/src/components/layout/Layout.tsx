import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useCurrentUser, useLogout } from '../../hooks/useAuth';

export default function Layout() {
  const location = useLocation();
  const { user, isAuthenticated } = useCurrentUser();
  const logout = useLogout();
  const { user: storeUser } = useAuthStore();

  const currentUser = user || storeUser;

  const isAdminRoute = location.pathname.startsWith('/admin');

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: 'home' },
    { name: 'Profile', href: '/profile', icon: 'user' },
  ];

  const adminNavigation = [
    { name: 'Overview', href: '/admin', icon: 'chart' },
    { name: 'Users', href: '/admin/users', icon: 'users' },
    { name: 'Matches', href: '/admin/matches', icon: 'heart' },
    { name: 'Reports', href: '/admin/reports', icon: 'flag' },
    { name: 'Settings', href: '/admin/settings', icon: 'cog' },
  ];

  const handleLogout = async () => {
    await logout.mutateAsync();
  };

  return (
    <div className="min-h-screen bg-valentine-50 dark:bg-valentine-950">
      {/* Header */}
      <header className="bg-white dark:bg-valentine-900 border-b border-valentine-200 dark:border-valentine-800 sticky top-0 z-40">
        <nav className="container-main flex items-center justify-between h-16" aria-label="Main navigation">
          <Link to={isAdminRoute ? '/admin' : '/dashboard'} className="flex items-center gap-2">
            <span className="text-2xl font-display text-valentine-600 dark:text-valentine-400">♡</span>
            <span className="font-display text-xl font-semibold text-valentine-900 dark:text-valentine-100">
              AH Valentine's
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-6">
            {(isAdminRoute ? adminNavigation : navigation).map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className={`text-sm font-medium transition-colors ${
                  location.pathname === item.href
                    ? 'text-valentine-600 dark:text-valentine-400'
                    : 'text-valentine-600 dark:text-valentine-400 hover:text-valentine-700 dark:hover:text-valentine-300'
                }`}
              >
                {item.name}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-4">
            {isAuthenticated && (
              <>
                <Link
                  to={isAdminRoute ? '/admin' : '/dashboard'}
                  className="btn btn-primary hidden sm:inline-flex"
                >
                  {isAdminRoute ? 'Admin Panel' : 'Dashboard'}
                </Link>
                <div className="flex items-center gap-3">
                  <span className="hidden sm:block text-sm text-valentine-600 dark:text-valentine-400">
                    @{currentUser?.username}
                  </span>
                  <button onClick={handleLogout} className="btn btn-ghost text-sm">
                    Logout
                  </button>
                </div>
              </>
            )}
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="container-main py-8">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-valentine-900 border-t border-valentine-200 dark:border-valentine-800 mt-auto">
        <div className="container-main py-6 text-center text-sm text-valentine-500 dark:text-valentine-400">
          <p>AH Valentine's Anonymous Matching Event</p>
          <p className="mt-1">Made with ♡ for the community</p>
        </div>
      </footer>
    </div>
  );
}