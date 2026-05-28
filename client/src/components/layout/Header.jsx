import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X, User, LogOut, Heart, Calendar, Settings } from 'lucide-react';
import useAuthStore from '../../stores/authStore';
import { getImageUrl } from '../../utils/image';

function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [imageError, setImageError] = useState(false);

  const { isAuthenticated, user, logout } = useAuthStore();
  const navigate = useNavigate();

  const isAdmin = user?.role === 'admin';
  const dashboardLink = isAdmin ? '/admin' : '/dashboard';

  useEffect(() => {
    setImageError(false);
  }, [user?.avatar, user?.role]);

  const handleLogout = () => {
    logout();
    navigate('/');
    setIsUserMenuOpen(false);
    setIsMenuOpen(false);
  };

  const closeMenus = () => {
    setIsUserMenuOpen(false);
    setIsMenuOpen(false);
  };

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">S</span>
            </div>
            <span className="text-xl font-bold text-gray-900">StayBook</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            <Link to="/" className="text-gray-600 hover:text-gray-900 transition-colors">
              Home
            </Link>
            <Link to="/search" className="text-gray-600 hover:text-gray-900 transition-colors">
              Search
            </Link>

            {isAuthenticated && (
              <Link
                to={dashboardLink}
                className="text-gray-600 hover:text-gray-900 transition-colors"
              >
                Dashboard
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-2 p-2 border border-gray-300 rounded-full hover:shadow-md transition-shadow"
                >
                  <Menu className="w-4 h-4 text-gray-600" />

                  <div className="w-8 h-8 rounded-full overflow-hidden bg-gray-200">
                    {!isAdmin && user?.avatar && !imageError ? (
                      <img
                        src={getImageUrl(user.avatar)}
                        alt={user?.name || 'User'}
                        className="w-full h-full object-cover"
                        onError={() => setImageError(true)}
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-500 flex items-center justify-center">
                        <User className="w-5 h-5 text-white" />
                      </div>
                    )}
                  </div>
                </button>

                {isUserMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setIsUserMenuOpen(false)}
                    />

                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-200 z-20 py-2">
                      <div className="px-4 py-2 border-b border-gray-100">
                        <p className="font-medium text-gray-900">{user?.name}</p>
                        <p className="text-sm text-gray-500">{user?.email}</p>
                      </div>

                      {!isAdmin && (
                        <>
                          <Link
                            to="/dashboard/bookings"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center gap-3 px-4 py-2 text-gray-700 hover:bg-gray-50"
                          >
                            <Calendar className="w-4 h-4" />
                            My Bookings
                          </Link>

                          <Link
                            to="/dashboard/favorites"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center gap-3 px-4 py-2 text-gray-700 hover:bg-gray-50"
                          >
                            <Heart className="w-4 h-4" />
                            Favorites
                          </Link>
                        </>
                      )}

                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-3 px-4 py-2 text-brand hover:bg-gray-50 font-medium"
                        >
                          <Settings className="w-4 h-4" />
                          Admin Panel
                        </Link>
                      )}

                      <hr className="my-2" />

                      <button
                        onClick={handleLogout}
                        className="flex items-center gap-3 px-4 py-2 text-gray-700 hover:bg-gray-50 w-full"
                      >
                        <LogOut className="w-4 h-4" />
                        Log out
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  to="/login"
                  className="text-gray-700 hover:text-gray-900 font-medium"
                >
                  Log in
                </Link>

                <Link
                  to="/register"
                  className="btn btn-primary"
                >
                  Sign up
                </Link>
              </div>
            )}

            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden p-2 rounded-lg hover:bg-gray-100"
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {isMenuOpen && (
        <div className="md:hidden border-t border-gray-200 bg-white">
          <div className="px-4 py-4 space-y-2">
            <Link
              to="/"
              onClick={closeMenus}
              className="block py-2 text-gray-700 hover:text-brand"
            >
              Home
            </Link>

            <Link
              to="/search"
              onClick={closeMenus}
              className="block py-2 text-gray-700 hover:text-brand"
            >
              Search Hotels
            </Link>

            {isAuthenticated && (
              <>
                <Link
                  to={dashboardLink}
                  onClick={closeMenus}
                  className="block py-2 text-gray-700 hover:text-brand"
                >
                  Dashboard
                </Link>

                {!isAdmin && (
                  <Link
                    to="/dashboard/bookings"
                    onClick={closeMenus}
                    className="block py-2 text-gray-700 hover:text-brand"
                  >
                    My Bookings
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default Header;