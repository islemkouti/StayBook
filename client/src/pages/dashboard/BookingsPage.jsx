import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  MapPin,
  Users,
  Clock,
  X,
  Eye,
  Download,
  AlertCircle,
  Pencil,
} from 'lucide-react';
import api from '../../services/api';
import EditBookingModal from '../../components/booking/EditBookingModal';

const statusColors = {
  pending: 'bg-amber-100 text-amber-700',
  confirmed: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
  completed: 'bg-slate-100 text-slate-700',
};

const paymentStatusColors = {
  pending: 'bg-amber-100 text-amber-700',
  paid: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
  refunded: 'bg-blue-100 text-blue-700',
  failed: 'bg-red-100 text-red-700',
};

export default function BookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [cancelModalId, setCancelModalId] = useState(null);
  const [editingBooking, setEditingBooking] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await api.get('/bookings');
      setBookings(response.data.data.bookings || []);
    } catch (err) {
      setBookings([]);
      setError(err.response?.data?.message || 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (bookingId) => {
    try {
      const response = await api.put(`/bookings/${bookingId}/cancel`, {});
      const cancelledBooking = response.data.data?.booking;

      setBookings((prev) =>
        prev.map((booking) =>
          booking._id === bookingId
            ? {
                ...booking,
                ...cancelledBooking,
              }
            : booking
        )
      );

      setCancelModalId(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel booking');
      setCancelModalId(null);
    }
  };

  const handleBookingUpdated = (updatedBooking) => {
    setBookings((prev) =>
      prev.map((booking) =>
        booking._id === updatedBooking._id ? updatedBooking : booking
      )
    );
    setEditingBooking(null);
  };

const canModifyOrCancel = (booking) => {
  if (booking.status === 'pending') return true;

  if (booking.status !== 'confirmed') return false;

  const confirmationDate = booking.confirmedAt || booking.createdAt;

  const hoursSinceConfirmation =
    (new Date() - new Date(confirmationDate)) / (1000 * 60 * 60);

  return hoursSinceConfirmation <= 24;
};

  const filteredBookings = bookings.filter(
    (booking) => filter === 'all' || booking.status === filter
  );

  const upcomingCount = bookings.filter(
    (booking) =>
      ['pending', 'confirmed'].includes(booking.status) &&
      new Date(booking.checkIn) > new Date()
  ).length;

  const formatLocation = (location) => {
    if (!location) return 'Location unavailable';
    if (typeof location === 'string') return location;

    const city = location.city || '';
    const country = location.country || '';

    if (city && country) return `${city}, ${country}`;
    return city || country || 'Location unavailable';
  };

  const getGuestsCount = (guests) => {
    if (!guests) return 0;
    if (typeof guests === 'number') return guests;
    return (guests.adults || 0) + (guests.children || 0);
  };

  const getImageSrc = (image) => {
    if (!image) return 'https://via.placeholder.com/400x250?text=Hotel';
    if (image.startsWith('http')) return image;
    return `http://localhost:5000${image}`;
  };

  const getPaymentMethodLabel = (paymentMethod) => {
    if (paymentMethod === 'online') return 'Online payment';
    if (paymentMethod === 'hotel') return 'Pay at hotel';
    return 'N/A';
  };

  const handleReceipt = async (bookingId) => {
    try {
      const response = await api.get(`/bookings/${bookingId}/receipt`);
      const receipt = response.data.data.receipt;

      const guestsCount =
        (receipt.guests?.adults || 0) + (receipt.guests?.children || 0);

      const receiptWindow = window.open('', '_blank');

      receiptWindow.document.write(`
        <html>
          <head>
            <title>Booking Receipt</title>
            <style>
              body {
                font-family: Arial, sans-serif;
                padding: 40px;
                color: #1e293b;
              }
              .container {
                max-width: 800px;
                margin: 0 auto;
              }
              .header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                border-bottom: 2px solid #e2e8f0;
                padding-bottom: 16px;
                margin-bottom: 24px;
              }
              .title {
                font-size: 28px;
                font-weight: bold;
              }
              .section {
                margin-bottom: 24px;
              }
              .section h2 {
                font-size: 18px;
                margin-bottom: 10px;
                border-bottom: 1px solid #e2e8f0;
                padding-bottom: 6px;
              }
              .row {
                margin: 6px 0;
              }
              .total {
                font-size: 24px;
                font-weight: bold;
                color: #0f766e;
              }
              .print-btn {
                margin-top: 30px;
                padding: 10px 18px;
                border: none;
                background: #0f766e;
                color: white;
                border-radius: 8px;
                cursor: pointer;
              }
              @media print {
                .print-btn {
                  display: none;
                }
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <div>
                  <div class="title">Booking Receipt</div>
                  <div>Receipt for reservation #${receipt.bookingId}</div>
                </div>
                <div>${new Date(receipt.createdAt).toLocaleDateString()}</div>
              </div>

              <div class="section">
                <h2>Guest Information</h2>
                <div class="row"><strong>Name:</strong> ${receipt.guest.name}</div>
                <div class="row"><strong>Email:</strong> ${receipt.guest.email}</div>
                <div class="row"><strong>Phone:</strong> ${receipt.guest.phone || '-'}</div>
              </div>

              <div class="section">
                <h2>Hotel Information</h2>
                <div class="row"><strong>Hotel:</strong> ${receipt.hotel.name}</div>
                <div class="row"><strong>Location:</strong> ${
                  typeof receipt.hotel.location === 'string'
                    ? receipt.hotel.location
                    : `${receipt.hotel.location?.city || ''} ${receipt.hotel.location?.country || ''}`
                }</div>
                <div class="row"><strong>Room:</strong> ${receipt.room.name}</div>
                <div class="row"><strong>Room Type:</strong> ${receipt.room.type}</div>
              </div>

              <div class="section">
                <h2>Stay Details</h2>
                <div class="row"><strong>Check-in:</strong> ${new Date(receipt.dates.checkIn).toLocaleDateString()}</div>
                <div class="row"><strong>Check-out:</strong> ${new Date(receipt.dates.checkOut).toLocaleDateString()}</div>
                <div class="row"><strong>Nights:</strong> ${receipt.dates.nights}</div>
                <div class="row"><strong>Guests:</strong> ${guestsCount}</div>
                <div class="row"><strong>Status:</strong> ${receipt.status}</div>
              </div>

              <div class="section">
                <h2>Payment Details</h2>
                <div class="row"><strong>Subtotal:</strong> $${receipt.payment.subtotal}</div>
                <div class="row"><strong>Service Fee:</strong> $${receipt.payment.serviceFee}</div>
                <div class="row"><strong>Taxes:</strong> $${receipt.payment.taxes}</div>
                <div class="row total"><strong>Total:</strong> $${receipt.payment.total}</div>
                <div class="row"><strong>Payment Method:</strong> ${receipt.payment.paymentMethod}</div>
                <div class="row"><strong>Payment Status:</strong> ${receipt.payment.paymentStatus}</div>
                <div class="row"><strong>Transaction ID:</strong> ${receipt.payment.transactionId || '-'}</div>
              </div>

              <button class="print-btn" onclick="window.print()">Print Receipt</button>
            </div>
          </body>
        </html>
      `);

      receiptWindow.document.close();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to open receipt');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
          <p className="text-slate-500">
            {upcomingCount} upcoming reservation{upcomingCount !== 1 ? 's' : ''}
          </p>
        </div>

        <div className="flex bg-slate-100 rounded-lg p-1 flex-wrap">
          {['all', 'confirmed', 'pending', 'completed', 'cancelled'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors capitalize ${
                filter === status
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mb-4 p-4 rounded-lg bg-red-50 text-red-700 border border-red-200">
          {error}
        </div>
      )}

      {filteredBookings.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Calendar className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No bookings found</h3>
          <p className="text-slate-500 mb-4">
            {filter === 'all'
              ? "You haven't made any bookings yet."
              : `You don't have any ${filter} bookings.`}
          </p>
          <Link
            to="/search"
            className="inline-flex px-6 py-2 bg-teal-600 text-white font-medium rounded-lg hover:bg-teal-700 transition-colors"
          >
            Browse Hotels
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => {
            const guestsCount = getGuestsCount(booking.guests);
            const canEdit = canModifyOrCancel(booking);

            return (
              <div
                key={booking._id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-lg transition-shadow"
              >
                <div className="flex flex-col md:flex-row">
                  <div className="md:w-48 h-48 md:h-auto">
                    <img
                      src={getImageSrc(booking.hotel?.images?.[0])}
                      alt={booking.hotel?.name || 'Hotel'}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 p-5">
                    <div className="flex items-start justify-between mb-3 gap-4">
                      <div>
                        <Link
                          to={`/hotels/${booking.hotel?._id}`}
                          className="text-lg font-semibold text-slate-900 hover:text-teal-600 transition-colors"
                        >
                          {booking.hotel?.name || 'Hotel'}
                        </Link>
                        <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
                          <MapPin className="h-4 w-4" />
                          {formatLocation(booking.hotel?.location)}
                        </p>
                      </div>

                      <span
                        className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${
                          statusColors[booking.status] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {booking.status}
                      </span>
                    </div>

                    <p className="text-slate-600 mb-3">{booking.room?.name || 'Room'}</p>

                    <div className="flex flex-wrap gap-4 text-sm text-slate-600 mb-3">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        <span>
                          {new Date(booking.checkIn).toLocaleDateString()} -{' '}
                          {new Date(booking.checkOut).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <Users className="h-4 w-4 text-slate-400" />
                        <span>
                          {guestsCount} guest{guestsCount > 1 ? 's' : ''}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4 text-slate-400" />
                        <span>Booked {new Date(booking.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 text-sm text-slate-600 mb-4">
                      <div>
                        <span className="font-medium text-slate-700">Payment:</span>{' '}
                        {getPaymentMethodLabel(booking.paymentMethod)}
                      </div>

                      <div>
                        <span className="font-medium text-slate-700">Payment status:</span>{' '}
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium capitalize ${
                            paymentStatusColors[booking.paymentStatus] ||
                            'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {booking.paymentStatus || 'pending'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-slate-200 flex-wrap gap-3">
                      <div>
                        <span className="text-sm text-slate-500">Total</span>
                        <p className="text-xl font-bold text-slate-900">
                          ${booking.totalPrice || 0}
                        </p>
                      </div>

                      <div className="flex gap-2 flex-wrap">
                        <Link
                          to={`/hotels/${booking.hotel?._id}`}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors text-sm"
                        >
                          <Eye className="h-4 w-4" />
                          View Hotel
                        </Link>

                        <button
                          type="button"
                          onClick={() => handleReceipt(booking._id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors text-sm"
                        >
                          <Download className="h-4 w-4" />
                          Receipt
                        </button>

                        {canEdit && (
                          <button
                            onClick={() => setEditingBooking(booking)}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors text-sm"
                          >
                            <Pencil className="h-4 w-4" />
                            Modify
                          </button>
                        )}

                        {canEdit && (
                          <button
                            onClick={() => setCancelModalId(booking._id)}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors text-sm"
                          >
                            <X className="h-4 w-4" />
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>

                    {!canEdit && ['pending', 'confirmed'].includes(booking.status) && (
                      <p className="text-sm text-amber-700 mt-3">
                        This booking can no longer be modified or cancelled because 24 hours have passed since confirmation.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {cancelModalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                <AlertCircle className="h-5 w-5 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900">Cancel Booking</h3>
            </div>

            <p className="text-slate-600 mb-6">
              Are you sure you want to cancel this booking? This action cannot be undone.
            </p>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setCancelModalId(null)}
                className="px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Keep Booking
              </button>

              <button
                onClick={() => handleCancel(cancelModalId)}
                className="px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors"
              >
                Yes, Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {editingBooking && (
        <EditBookingModal
          booking={editingBooking}
          onClose={() => setEditingBooking(null)}
          onUpdated={handleBookingUpdated}
        />
      )}
    </div>
  );
}