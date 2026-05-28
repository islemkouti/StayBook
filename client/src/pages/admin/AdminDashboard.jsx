import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Users,
  Calendar,
  DollarSign,
  TrendingUp,
  Star,
  ArrowRight,
  Filter,
  RotateCcw,
} from 'lucide-react';
import api from '../../services/api';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';

const CHART_COLORS = ['#0ea5e9', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#14b8a6'];

const customTooltipStyle = {
  backgroundColor: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '12px',
  boxShadow: '0 10px 30px rgba(15, 23, 42, 0.12)',
  padding: '10px 12px',
};

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalHotels: 0,
    totalUsers: 0,
    totalBookings: 0,
    totalRevenue: 0,
    avgBookingValue: 0,
    monthlyBookings: [],
  });

  const [charts, setCharts] = useState({
    bookingsPerMonth: [],
    revenuePerMonth: [],
    bookingStatus: [],
    bookingsByHotel: [],
  });

  const [recentBookings, setRecentBookings] = useState([]);
  const [reviewStats, setReviewStats] = useState({
    totalReviews: 0,
    avgRating: 0,
    fiveStars: 0,
    fourStars: 0,
  });

  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async (customFilters = filters) => {
    try {
      setLoading(true);
      setError('');

      const params = {};
      if (customFilters.startDate) params.startDate = customFilters.startDate;
      if (customFilters.endDate) params.endDate = customFilters.endDate;

      const res = await api.get('/admin/stats', { params });
      const bookingsRes = await api.get('/admin/bookings?limit=5&page=1', { params });
      const reviewsRes = await api.get('/admin/reviews/stats', { params });

      console.log('ADMIN STATS RESPONSE:', res.data);

      setStats({
        totalHotels: res.data?.data?.stats?.totalHotels || 0,
        totalUsers: res.data?.data?.stats?.totalUsers || 0,
        totalBookings: res.data?.data?.stats?.totalBookings || 0,
        totalRevenue: res.data?.data?.stats?.totalRevenue || 0,
        avgBookingValue: res.data?.data?.stats?.avgBookingValue || 0,
        monthlyBookings: res.data?.data?.stats?.monthlyBookings || [],
      });

      setCharts({
        bookingsPerMonth: res.data?.data?.charts?.bookingsPerMonth || [],
        revenuePerMonth: res.data?.data?.charts?.revenuePerMonth || [],
        bookingStatus: res.data?.data?.charts?.bookingStatus || [],
        bookingsByHotel: res.data?.data?.charts?.bookingsByHotel || [],
      });

      setRecentBookings(bookingsRes.data?.data?.bookings || []);

      setReviewStats(
        reviewsRes.data?.data?.stats || {
          totalReviews: 0,
          avgRating: 0,
          fiveStars: 0,
          fourStars: 0,
        }
      );
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
      setError(err.response?.data?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const applyFilters = () => {
    fetchDashboardData(filters);
  };

  const resetFilters = () => {
    const emptyFilters = {
      startDate: '',
      endDate: '',
    };
    setFilters(emptyFilters);
    fetchDashboardData(emptyFilters);
  };

  const statCards = [
    {
      label: 'Total Hotels',
      value: stats.totalHotels || 0,
      icon: Building2,
      iconBg: 'bg-cyan-100',
      iconColor: 'text-cyan-600',
    },
    {
      label: 'Total Users',
      value: (stats.totalUsers || 0).toLocaleString(),
      icon: Users,
      iconBg: 'bg-blue-100',
      iconColor: 'text-blue-600',
    },
    {
      label: 'Total Bookings',
      value: (stats.totalBookings || 0).toLocaleString(),
      icon: Calendar,
      iconBg: 'bg-amber-100',
      iconColor: 'text-amber-600',
    },
    {
      label: 'Total Revenue',
      value: `${(stats.totalRevenue || 0).toLocaleString()} TND`,
      icon: DollarSign,
      iconBg: 'bg-emerald-100',
      iconColor: 'text-emerald-600',
    },
  ];

  const getUserDisplayName = (user) => {
    if (!user) return 'Unknown User';
    if (user.name) return user.name;
    return [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email || 'Unknown User';
  };

  const formatPieLabel = ({ name, percent }) => {
    if (!name) return '';
    return `${name} ${(percent * 100).toFixed(0)}%`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-cyan-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Dashboard Overview</h1>
          <p className="mt-1 text-sm text-slate-500">
            Visualisez les statistiques globales, les réservations et les revenus.
          </p>
        </div>

        {/* Date Filter */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 w-full xl:w-auto">
          <div className="flex items-center gap-2 mb-3">
            <Filter className="w-4 h-4 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-700">Filtre par date</h2>
          </div>

          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex flex-col">
              <label className="text-xs font-medium text-slate-500 mb-1">Date début</label>
              <input
                type="date"
                name="startDate"
                value={filters.startDate}
                onChange={handleFilterChange}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
              />
            </div>

            <div className="flex flex-col">
              <label className="text-xs font-medium text-slate-500 mb-1">Date fin</label>
              <input
                type="date"
                name="endDate"
                value={filters.endDate}
                onChange={handleFilterChange}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
              />
            </div>

            <div className="flex items-end gap-2">
              <button
                onClick={applyFilters}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-cyan-700"
              >
                <Filter className="w-4 h-4" />
                Appliquer
              </button>

              <button
                onClick={resetFilters}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <RotateCcw className="w-4 h-4" />
                Reset
              </button>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 shadow-sm">
          {error}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 2xl:grid-cols-4">
        {statCards.map(({ label, value, icon: Icon, iconBg, iconColor }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="mb-5 flex items-start justify-between">
              <div className={`rounded-2xl p-3 ${iconBg}`}>
                <Icon className={`h-6 w-6 ${iconColor}`} />
              </div>
              <div className="flex items-center gap-1 text-xs font-medium text-emerald-600">
                <TrendingUp className="h-4 w-4" />
                Live
              </div>
            </div>

            <p className="mb-1 text-3xl font-bold text-slate-900">{value}</p>
            <p className="text-sm text-slate-500">{label}</p>
          </div>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Réservations par mois */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Réservations par Mois</h2>
          <div className="h-[340px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.bookingsPerMonth || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip contentStyle={customTooltipStyle} cursor={{ fill: 'rgba(14,165,233,0.06)' }} />
                <Bar dataKey="bookings" fill="#0ea5e9" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Statuts des réservations */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Statuts des Réservations</h2>
          <div className="h-[340px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.bookingStatus || []}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={115}
                  innerRadius={55}
                  paddingAngle={3}
                  label={formatPieLabel}
                  labelLine
                >
                  {(charts.bookingStatus || []).map((entry, index) => (
                    <Cell
                      key={index}
                      fill={CHART_COLORS[index % CHART_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip contentStyle={customTooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenus par mois */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Revenus par Mois (TND)</h2>
          <div className="h-[340px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.revenuePerMonth || []}>
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip contentStyle={customTooltipStyle} />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#10b981"
                  strokeWidth={3}
                  dot={{ r: 4, strokeWidth: 2, fill: '#ffffff' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Réservations par hôtel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Réservations par Hôtel</h2>
          <div className="h-[340px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.bookingsByHotel || []} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis
                  dataKey="hotelName"
                  type="category"
                  width={140}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <Tooltip contentStyle={customTooltipStyle} />
                <Bar dataKey="count" fill="#8b5cf6" radius={[0, 10, 10, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Recent Bookings */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Recent Bookings</h2>
            <Link
              to="/admin/bookings"
              className="flex items-center gap-1 text-sm font-medium text-cyan-600 hover:text-cyan-700"
            >
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="space-y-4">
            {(recentBookings || []).length === 0 ? (
              <p className="text-sm text-slate-500">No bookings found.</p>
            ) : (
              (recentBookings || []).map((booking) => (
                <div
                  key={booking._id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 p-4 transition hover:bg-slate-50"
                >
                  <div>
                    <p className="font-medium text-slate-900">
                      {getUserDisplayName(booking.user)}
                    </p>
                    <p className="text-sm text-slate-500">
                      {booking.hotel?.name || 'Unknown Hotel'}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-semibold text-slate-900">{booking.totalPrice || 0} TND</p>
                    <span
                      className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                        booking.status === 'confirmed'
                          ? 'bg-green-100 text-green-700'
                          : booking.status === 'pending'
                          ? 'bg-amber-100 text-amber-700'
                          : booking.status === 'cancelled'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Reviews */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Review Statistics</h2>
            <Link
              to="/admin/reviews"
              className="flex items-center gap-1 text-sm font-medium text-cyan-600 hover:text-cyan-700"
            >
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-slate-100 p-4">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-amber-100 p-2">
                  <Star className="h-5 w-5 fill-amber-500 text-amber-500" />
                </div>
                <span className="text-slate-700">Average Rating</span>
              </div>
              <span className="font-semibold text-slate-900">
                {Number(reviewStats.avgRating || 0).toFixed(1)} / 5
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-100 p-4">
              <span className="text-slate-700">Total Reviews</span>
              <span className="font-semibold text-slate-900">
                {reviewStats.totalReviews || 0}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-100 p-4">
              <span className="text-slate-700">5 Stars</span>
              <span className="font-semibold text-slate-900">
                {reviewStats.fiveStars || 0}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-100 p-4">
              <span className="text-slate-700">4 Stars</span>
              <span className="font-semibold text-slate-900">
                {reviewStats.fourStars || 0}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}