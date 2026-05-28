import { Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import ScrollToTop from './components/ScrollToTop';
import Layout from './components/layout/Layout';
import AdminLayout from './components/layout/AdminLayout';
import DashboardLayout from './components/layout/DashboardLayout';
import ProtectedRoute from './components/auth/ProtectedRoute';
import AdminRoute from './components/auth/AdminRoute';
import Chatbot from './components/chatbot/Chatbot';

// Pages
import HomePage from './pages/HomePage';
import SearchResultsPage from './pages/SearchResultsPage';
import HotelDetailsPage from './pages/HotelDetailsPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// User Dashboard Pages
import ProfilePage from './pages/dashboard/ProfilePage';
import BookingsPage from './pages/dashboard/BookingsPage';
import UserReviewsPage from './pages/dashboard/UserReviewsPage';
import FavoritesPage from './pages/dashboard/FavoritesPage';
import DashboardPage from './pages/dashboard/DashboardPage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminHotelsPage from './pages/admin/AdminHotelsPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminBookingsPage from './pages/admin/AdminBookingsPage';
import AdminReviewsPage from './pages/admin/AdminReviewsPage';
import AdminRoomsPage from './pages/admin/AdminRoomsPage';
import AdminCalendarPage from './pages/admin/AdminCalendarPage';

import useAuthStore from './stores/authStore';

function App() {
  const checkAuth = useAuthStore((state) => state.checkAuth);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);

  useEffect(() => {
    if (hasHydrated) {
      checkAuth();
    }
  }, [hasHydrated, checkAuth]);

  return (
    <>
    {/* Public Routes with Layout */}
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="search" element={<SearchResultsPage />} />
          <Route path="hotels/:id" element={<HotelDetailsPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
        </Route>
        {/* User Dashboard Routes */}
        <Route
  path="/dashboard"
  element={
    <ProtectedRoute>
      <DashboardLayout />
    </ProtectedRoute>
  }
>
  <Route index element={<DashboardPage />} />
  <Route path="profile" element={<ProfilePage />} />
  <Route path="bookings" element={<BookingsPage />} />
  <Route path="reviews" element={<UserReviewsPage />} />
  <Route path="favorites" element={<FavoritesPage />} />
</Route>
         {/* Admin Routes */}
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="hotels" element={<AdminHotelsPage />} />
          <Route path="rooms" element={<AdminRoomsPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="bookings" element={<AdminBookingsPage />} />
          <Route path="reviews" element={<AdminReviewsPage />} />
          <Route path="calendar" element={<AdminCalendarPage />} />
        </Route>
      </Routes>
      {/* Global Chatbot */}
      <Chatbot />
    </>
  );
}

export default App;