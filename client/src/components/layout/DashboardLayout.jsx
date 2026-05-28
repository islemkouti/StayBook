import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import { getImageUrl } from '../../utils/image';
import {
  LayoutDashboard,
  Calendar,
  Star,
  Heart,
  User,
  LogOut,
  Menu,
  X,
  Home,
  Search,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import useAuthStore from '../../stores/authStore';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', end: true, type: 'navlink' },
  { to: '/', icon: Home, label: 'Home', type: 'link' },
  { to: '/search', icon: Search, label: 'Search Hotels', type: 'link' },
  { to: '/dashboard/bookings', icon: Calendar, label: 'My Bookings', type: 'navlink' },
  { to: '/dashboard/reviews', icon: Star, label: 'My Reviews', type: 'navlink' },
  { to: '/dashboard/favorites', icon: Heart, label: 'Favorites', type: 'navlink' },
  { to: '/dashboard/profile', icon: User, label: 'Profile', type: 'navlink' },
];

export default function DashboardLayout() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const initials = useMemo(() => {
    if (!user?.name) return 'U';
    return user.name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="lg:hidden flex items-center justify-between p-4 bg-white border-b border-slate-200">
        <button
          onClick={() => setSidebarOpen(true)}
          className="p-2 hover:bg-slate-100 rounded-lg"
        >
          <Menu className="h-6 w-6 text-slate-600" />
        </button>
        <h1 className="font-semibold text-slate-900">Dashboard</h1>
        <div className="w-10" />
      </div>

      <div className="flex">
        <aside
          className={`
            fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200
            transform transition-transform duration-300 lg:translate-x-0
            ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
          `}
        >
          <div className="lg:hidden flex justify-end p-4">
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-2 hover:bg-slate-100 rounded-lg"
            >
              <X className="h-6 w-6 text-slate-600" />
            </button>
          </div>

          <div className="p-6 border-b border-slate-200">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center overflow-hidden">
                {user?.avatar ? (
                  <img
                  src={getImageUrl(user.avatar)}
                  alt={user?.name}
                  className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-teal-700 font-semibold text-lg">{initials}</span>
                )}
              </div>

              <div>
                <p className="font-semibold text-slate-900">{user?.name || 'User'}</p>
                <p className="text-sm text-slate-500">{user?.email || 'user@example.com'}</p>
              </div>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map(({ to, icon: Icon, label, end, type }) =>
              type === 'link' ? (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setSidebarOpen(false)}
                  className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  <Icon className="h-5 w-5" />
                  <span>{label}</span>
                </Link>
              ) : (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-teal-50 text-teal-700 font-medium'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`
                  }
                >
                  <Icon className="h-5 w-5" />
                  <span>{label}</span>
                </NavLink>
              )
            )}

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-slate-600 hover:bg-red-50 hover:text-red-600 transition-colors"
            >
              <LogOut className="h-5 w-5" />
              <span>Logout</span>
            </button>
          </nav>
        </aside>

        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <main className="flex-1 p-6 lg:p-8 min-h-screen">
          <Outlet />
        </main>
      </div>
    </div>
  );
}