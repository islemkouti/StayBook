import { useEffect, useState } from 'react';
import {
  Calendar,
  CreditCard,
  Star,
  Heart,
  Clock,
  CheckCircle,
} from 'lucide-react';
import api from '../../services/api';

export default function DashboardPage() {
  const [stats, setStats] = useState({
    totalBookings: 0,
    totalSpent: 0,
    totalNights: 0,
    completedStays: 0,
    upcomingBookings: 0,
    reviewsCount: 0,
    favoritesCount: 0,
    memberSince: null,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await api.get('/users/dashboard-stats');
      setStats(response.data.data.stats || {});
    } catch (err) {
      console.error('Failed to fetch dashboard stats:', err);
      setError(err.response?.data?.message || 'Failed to load dashboard stats');
    } finally {
      setLoading(false);
    }
  };

  const cards = [
    {
      title: 'Total Bookings',
      value: stats.totalBookings || 0,
      icon: Calendar,
    },
    {
      title: 'Upcoming Bookings',
      value: stats.upcomingBookings || 0,
      icon: Clock,
    },
    {
      title: 'Completed Stays',
      value: stats.completedStays || 0,
      icon: CheckCircle,
    },
    {
      title: 'Favorites',
      value: stats.favoritesCount || 0,
      icon: Heart,
    },
    {
      title: 'My Reviews',
      value: stats.reviewsCount || 0,
      icon: Star,
    },
    {
      title: 'Total Spent',
      value: `$${stats.totalSpent || 0}`,
      icon: CreditCard,
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Client Dashboard</h1>
        <p className="text-slate-500">
          Welcome back{stats.memberSince ? ` • Member since ${new Date(stats.memberSince).toLocaleDateString()}` : ''}
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-lg bg-red-50 text-red-700 border border-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
        {cards.map(({ title, value, icon: Icon }) => (
          <div
            key={title}
            className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm"
          >
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-medium text-slate-500">{title}</p>
              <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center">
                <Icon className="h-5 w-5 text-teal-600" />
              </div>
            </div>
            <p className="text-3xl font-bold text-slate-900">{value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}