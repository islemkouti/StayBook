import { useEffect, useMemo, useState } from 'react';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
} from 'date-fns';
import { ChevronLeft, ChevronRight, CalendarDays, X } from 'lucide-react';
import api from '../../services/api';

const statusColors = {
  pending: 'bg-amber-100 text-amber-700 border-amber-200',
  confirmed: 'bg-green-100 text-green-700 border-green-200',
  cancelled: 'bg-red-100 text-red-700 border-red-200',
  completed: 'bg-slate-100 text-slate-700 border-slate-200',
  'checked-in': 'bg-blue-100 text-blue-700 border-blue-200',
  'checked-out': 'bg-purple-100 text-purple-700 border-purple-200',
};

export default function AdminCalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [calendarBookings, setCalendarBookings] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [selectedHotel, setSelectedHotel] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);

  useEffect(() => {
    fetchHotels();
  }, []);

  useEffect(() => {
    fetchCalendar();
  }, [currentMonth, selectedHotel]);

  const fetchHotels = async () => {
    try {
      const response = await api.get('/hotels');
      setHotels(response.data?.data?.hotels || []);
    } catch (error) {
      console.error('Failed to fetch hotels:', error);
      setHotels([]);
    }
  };

  const fetchCalendar = async () => {
    try {
      setLoading(true);

      const params = {
        month: currentMonth.getMonth() + 1,
        year: currentMonth.getFullYear(),
      };

      if (selectedHotel) {
        params.hotelId = selectedHotel;
      }

      const response = await api.get('/admin/calendar', { params });
      setCalendarBookings(response.data?.data?.calendar || []);
    } catch (error) {
      console.error('Failed to fetch calendar:', error);
      setCalendarBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const bookingsByDay = useMemo(() => {
    const map = {};

    days.forEach((day) => {
      const key = format(day, 'yyyy-MM-dd');

      map[key] = calendarBookings.filter((booking) => {
        const checkIn = new Date(booking.checkIn);
        const checkOut = new Date(booking.checkOut);

        return day >= startOfDaySafe(checkIn) && day <= startOfDaySafe(checkOut);
      });
    });

    return map;
  }, [days, calendarBookings]);

  return (
    <div>
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Calendar</h1>
          <p className="text-slate-500">
            View all bookings by month and hotel
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={selectedHotel}
            onChange={(e) => setSelectedHotel(e.target.value)}
            className="px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500"
          >
            <option value="">All Hotels</option>
            {hotels.map((hotel) => (
              <option key={hotel._id} value={hotel._id}>
                {hotel.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2 border border-slate-200 rounded-lg px-2 py-1 bg-white">
            <button
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              className="p-2 hover:bg-slate-100 rounded-lg"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div className="min-w-[160px] text-center font-medium text-slate-900">
              {format(currentMonth, 'MMMM yyyy')}
            </div>

            <button
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              className="p-2 hover:bg-slate-100 rounded-lg"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
          {weekDays.map((day) => (
            <div
              key={day}
              className="px-4 py-3 text-sm font-medium text-slate-600 text-center"
            >
              {day}
            </div>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
          </div>
        ) : (
          <div className="grid grid-cols-7">
            {days.map((day) => {
              const dayKey = format(day, 'yyyy-MM-dd');
              const dayBookings = bookingsByDay[dayKey] || [];

              return (
                <div
                  key={day.toISOString()}
                  className={`min-h-[140px] border-b border-r border-slate-200 p-2 align-top ${
                    isSameMonth(day, currentMonth) ? 'bg-white' : 'bg-slate-50'
                  }`}
                >
                  <div
                    className={`flex items-center justify-between mb-2 text-sm font-medium ${
                      isSameMonth(day, currentMonth)
                        ? 'text-slate-900'
                        : 'text-slate-400'
                    }`}
                  >
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${
                        isSameDay(day, new Date())
                          ? 'bg-teal-600 text-white'
                          : ''
                      }`}
                    >
                      {format(day, 'd')}
                    </span>

                    {dayBookings.length > 0 && (
                      <span className="text-xs text-slate-500">
                        {dayBookings.length}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    {dayBookings.slice(0, 3).map((booking) => (
                      <button
                        key={`${booking._id}-${dayKey}`}
                        onClick={() => setSelectedBooking(booking)}
                        className={`w-full text-left px-2 py-1 rounded-md border text-xs ${
                          statusColors[booking.status] || 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        <div className="font-medium truncate">
                          {booking.hotel?.name || 'Hotel'}
                        </div>
                        <div className="truncate">
                          {booking.room?.name || 'Room'}
                        </div>
                      </button>
                    ))}

                    {dayBookings.length > 3 && (
                      <div className="text-xs text-slate-500 px-1">
                        +{dayBookings.length - 3} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <CalendarDays className="h-5 w-5" />
                Booking Details
              </h3>
              <button
                onClick={() => setSelectedBooking(null)}
                className="p-2 hover:bg-slate-100 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-sm text-slate-500">Guest</p>
                <p className="font-medium text-slate-900">
                  {selectedBooking.user?.name || 'Unknown User'}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Hotel</p>
                <p className="font-medium text-slate-900">
                  {selectedBooking.hotel?.name}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Room</p>
                <p className="font-medium text-slate-900">
                  {selectedBooking.room?.name}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-500">Check-in</p>
                  <p className="font-medium text-slate-900">
                    {format(new Date(selectedBooking.checkIn), 'dd/MM/yyyy')}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Check-out</p>
                  <p className="font-medium text-slate-900">
                    {format(new Date(selectedBooking.checkOut), 'dd/MM/yyyy')}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-sm text-slate-500">Guests</p>
                <p className="font-medium text-slate-900">
                  {(selectedBooking.guests?.adults || 0) +
                    (selectedBooking.guests?.children || 0)}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Total Price</p>
                <p className="font-medium text-teal-600">
                  ${selectedBooking.totalPrice}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500 mb-1">Status</p>
                <span
                  className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${
                    statusColors[selectedBooking.status] ||
                    'bg-slate-100 text-slate-700'
                  }`}
                >
                  {selectedBooking.status}
                </span>
              </div>
            </div>

            <div className="flex justify-end mt-6 pt-4 border-t border-slate-200">
              <button
                onClick={() => setSelectedBooking(null)}
                className="px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function startOfDaySafe(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}