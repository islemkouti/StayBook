import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  MapPin,
  Star,
  Wifi,
  Car,
  Coffee,
  Waves,
  Dumbbell,
  Utensils,
  Wind,
  Tv,
  Users,
} from 'lucide-react';
import api from '../services/api';
import useAuthStore from '../stores/authStore';
import RoomCard from '../components/hotels/RoomCard';
import ReviewSection from '../components/reviews/ReviewSection';
import BookingModal from '../components/booking/BookingModal';
import ImageGallery from '../components/hotels/ImageGallery';

const amenityIcons = {
  wifi: Wifi,
  parking: Car,
  breakfast: Coffee,
  pool: Waves,
  gym: Dumbbell,
  restaurant: Utensils,
  ac: Wind,
  tv: Tv,
};

export default function HotelDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated } = useAuthStore();

  const [hotel, setHotel] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedRoom, setSelectedRoom] = useState(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const [selectedCheckIn, setSelectedCheckIn] = useState(
    searchParams.get('checkIn') || new Date().toISOString().split('T')[0]
  );
  const [selectedCheckOut, setSelectedCheckOut] = useState(
    searchParams.get('checkOut') ||
      new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );
  const [selectedGuests, setSelectedGuests] = useState(
    parseInt(searchParams.get('guests')) || 2
  );

  useEffect(() => {
    fetchHotelDetails();
  }, [id]);

  const fetchHotelDetails = async () => {
    try {
      setLoading(true);
      setError(null);

      const hotelRes = await api.get(`/hotels/${id}`);
      setHotel(hotelRes.data.data?.hotel);

      const roomsRes = await api.get(`/rooms/hotel/${id}`);
      const fetchedRooms = roomsRes.data.data?.rooms || [];
      setRooms(fetchedRooms);

      try {
        const reviewsRes = await api.get(`/reviews/hotel/${id}`);
        setReviews(reviewsRes.data.data?.reviews || []);
      } catch {
        setReviews([]);
      }

      if (fetchedRooms.length > 0) {
        const cheapest = [...fetchedRooms].sort((a, b) => a.price - b.price)[0];
        setSelectedRoom(cheapest);
      } else {
        setSelectedRoom(null);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load hotel details');
    } finally {
      setLoading(false);
    }
  };

  const nights = useMemo(() => {
    const diff =
      (new Date(selectedCheckOut) - new Date(selectedCheckIn)) /
      (1000 * 60 * 60 * 24);
    return diff > 0 ? diff : 1;
  }, [selectedCheckIn, selectedCheckOut]);

  const serviceFee = useMemo(() => {
    if (!selectedRoom) return 0;
    return Math.round(selectedRoom.price * nights * 0.1);
  }, [selectedRoom, nights]);

  const taxes = useMemo(() => {
    if (!selectedRoom) return 0;
    return Math.round(selectedRoom.price * nights * 0.08);
  }, [selectedRoom, nights]);

  const subtotal = selectedRoom ? selectedRoom.price * nights : 0;
  const total = subtotal + serviceFee + taxes;

  const handleSelectRoom = (room) => {
    setSelectedRoom(room);
  };

  const handleBookRoom = (room) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/hotels/${id}` } });
      return;
    }
    setSelectedRoom(room);
    setShowBookingModal(true);
  };

  const handleReserve = () => {
    if (!selectedRoom) {
      alert('Please select a room first');
      return;
    }

    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/hotels/${id}` } });
      return;
    }

    setShowBookingModal(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  if (error || !hotel) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Hotel Not Found</h2>
          <p className="text-slate-600 mb-4">
            {error || 'The hotel you are looking for does not exist.'}
          </p>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const images =
    hotel.images?.length > 0
      ? hotel.images
      : [
          'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800',
          'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=800',
          'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800',
          'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800',
        ];

  const mainImageSrc = images[0]?.startsWith('http')
    ? images[0]
    : `http://localhost:5000${images[0]}`;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="relative h-[400px] md:h-[500px]">
        <div className="grid grid-cols-4 grid-rows-2 gap-2 h-full p-2">
          <div
            className="col-span-2 row-span-2 relative cursor-pointer group"
            onClick={() => {
              setCurrentImageIndex(0);
              setShowGallery(true);
            }}
          >
            <img
              src={mainImageSrc}
              alt={hotel.name}
              className="w-full h-full object-cover rounded-l-xl"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors rounded-l-xl" />
          </div>

          {images.slice(1, 5).map((img, idx) => {
            const src = img.startsWith('http') ? img : `http://localhost:5000${img}`;
            return (
              <div
                key={idx}
                className={`relative cursor-pointer group ${
                  idx === 1 ? 'rounded-tr-xl' : ''
                } ${idx === 3 ? 'rounded-br-xl' : ''}`}
                onClick={() => {
                  setCurrentImageIndex(idx + 1);
                  setShowGallery(true);
                }}
              >
                <img
                  src={src}
                  alt={`${hotel.name} ${idx + 2}`}
                  className={`w-full h-full object-cover ${
                    idx === 1 ? 'rounded-tr-xl' : ''
                  } ${idx === 3 ? 'rounded-br-xl' : ''}`}
                />
                <div
                  className={`absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors ${
                    idx === 1 ? 'rounded-tr-xl' : ''
                  } ${idx === 3 ? 'rounded-br-xl' : ''}`}
                />
                {idx === 3 && images.length > 5 && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-br-xl">
                    <span className="text-white text-lg font-semibold">
                      +{images.length - 5} more
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button
          onClick={() => setShowGallery(true)}
          className="absolute bottom-4 right-4 px-4 py-2 bg-white rounded-lg shadow-lg hover:shadow-xl transition-shadow font-medium"
        >
          View all photos
        </button>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div>
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h1 className="text-3xl font-bold text-slate-900 mb-2">{hotel.name}</h1>
                  <div className="flex items-center gap-4 text-slate-600">
                    <div className="flex items-center gap-1">
                      <MapPin className="h-4 w-4" />
                      <span>{hotel.location}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 bg-teal-50 px-3 py-1.5 rounded-lg">
                  <Star className="h-5 w-5 text-amber-500 fill-amber-500" />
                  <span className="font-semibold text-slate-900">
                    {hotel.rating > 0 ? hotel.rating.toFixed(1) : 'New'}
                  </span>
                  <span className="text-slate-500">
                    ({hotel.reviewCount || reviews.length} reviews)
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mt-4">
                {hotel.propertyType && (
                  <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-sm capitalize">
                    {hotel.propertyType}
                  </span>
                )}
                {hotel.starRating && (
                  <span className="px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-sm flex items-center gap-1">
                    {hotel.starRating}{' '}
                    <Star className="h-3 w-3 fill-amber-500 text-amber-500" /> Star
                  </span>
                )}
              </div>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-slate-900 mb-3">
                About this property
              </h2>
              <p className="text-slate-600 leading-relaxed">
                {hotel.description ||
                  'Experience luxury and comfort at our beautiful property.'}
              </p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-slate-900 mb-4">Amenities</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {(hotel.amenities || []).map((amenity) => {
                  const Icon = amenityIcons[amenity.toLowerCase()] || Wifi;
                  return (
                    <div
                      key={amenity}
                      className="flex items-center gap-3 p-3 bg-white rounded-lg border border-slate-200"
                    >
                      <Icon className="h-5 w-5 text-teal-600" />
                      <span className="text-slate-700 capitalize">{amenity}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-slate-900 mb-4">Available Rooms</h2>
              <div className="space-y-4">
                {rooms.length > 0 ? (
                  rooms.map((room) => (
                    <RoomCard
                      key={room._id}
                      room={room}
                      selected={selectedRoom?._id === room._id}
                      onSelect={() => handleSelectRoom(room)}
                      onBook={() => handleBookRoom(room)}
                      checkIn={selectedCheckIn}
                      checkOut={selectedCheckOut}
                    />
                  ))
                ) : (
                  <div className="bg-white rounded-xl border border-slate-200 p-6 text-slate-500">
                    No rooms available for this hotel.
                  </div>
                )}
              </div>
            </div>

            <ReviewSection reviews={reviews} hotelId={id} onReviewAdded={fetchHotelDetails} />
          </div>

          <div className="lg:col-span-1">
            <div className="sticky top-24">
              <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-6">
                <div className="flex items-baseline justify-between mb-4">
                  <div>
                    <span className="text-2xl font-bold text-slate-900">
                      ${selectedRoom?.price || 0}
                    </span>
                    <span className="text-slate-500"> / night</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                    <span className="font-medium">
                      {hotel.rating > 0 ? hotel.rating.toFixed(1) : 'New'}
                    </span>
                  </div>
                </div>

                {selectedRoom && (
                  <div className="mb-4 p-3 rounded-lg bg-teal-50 border border-teal-100">
                    <p className="text-sm text-slate-600">Selected room</p>
                    <p className="font-semibold text-slate-900">{selectedRoom.name}</p>
                  </div>
                )}

                <div className="border border-slate-200 rounded-lg mb-4">
                  <div className="grid grid-cols-2 divide-x divide-slate-200">
                    <div className="p-3">
                      <label className="block text-xs font-medium text-slate-500 mb-1">
                        CHECK-IN
                      </label>
                      <input
                        type="date"
                        value={selectedCheckIn}
                        min={new Date().toISOString().split('T')[0]}
                        onChange={(e) => {
                          setSelectedCheckIn(e.target.value);
                          if (selectedCheckOut <= e.target.value) {
                            const nextDay = new Date(e.target.value);
                            nextDay.setDate(nextDay.getDate() + 1);
                            setSelectedCheckOut(nextDay.toISOString().split('T')[0]);
                          }
                        }}
                        className="w-full text-sm text-slate-900 bg-transparent focus:outline-none"
                      />
                    </div>

                    <div className="p-3">
                      <label className="block text-xs font-medium text-slate-500 mb-1">
                        CHECK-OUT
                      </label>
                      <input
                        type="date"
                        value={selectedCheckOut}
                        min={selectedCheckIn}
                        onChange={(e) => setSelectedCheckOut(e.target.value)}
                        className="w-full text-sm text-slate-900 bg-transparent focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="border-t border-slate-200 p-3">
                    <label className="block text-xs font-medium text-slate-500 mb-1">
                      GUESTS
                    </label>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-slate-400" />
                      <select
                        value={selectedGuests}
                        onChange={(e) => setSelectedGuests(Number(e.target.value))}
                        className="w-full text-sm text-slate-900 bg-transparent focus:outline-none"
                      >
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                          <option key={n} value={n}>
                            {n} guest{n > 1 ? 's' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleReserve}
                  className="w-full py-3 bg-teal-600 text-white font-semibold rounded-lg hover:bg-teal-700 transition-colors mb-3"
                >
                  Reserve
                </button>

                <p className="text-center text-sm text-slate-500">
                  Payment will be processed securely
                </p>

                <div className="mt-6 pt-6 border-t border-slate-200 space-y-3">
                  <div className="flex justify-between text-slate-600">
                    <span>
                      ${selectedRoom?.price || 0} x {nights} night{nights > 1 ? 's' : ''}
                    </span>
                    <span>${subtotal}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Service fee</span>
                    <span>${serviceFee}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Taxes</span>
                    <span>${taxes}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-slate-900 pt-3 border-t border-slate-200">
                    <span>Total</span>
                    <span>${total}</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 bg-white rounded-xl shadow-lg border border-slate-200 p-6">
                <h3 className="font-semibold text-slate-900 mb-4">Hotel Policies</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Check-in</span>
                    <span className="text-slate-900">{hotel.policies?.checkIn || '3:00 PM'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Check-out</span>
                    <span className="text-slate-900">{hotel.policies?.checkOut || '11:00 AM'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Cancellation</span>
                    <span className="text-slate-900 text-right max-w-[150px]">
                      {hotel.policies?.cancellation || 'Free cancellation up to 24h'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showGallery && (
        <ImageGallery
          images={images}
          currentIndex={currentImageIndex}
          onClose={() => setShowGallery(false)}
          onIndexChange={setCurrentImageIndex}
        />
      )}

      {showBookingModal && selectedRoom && (
        <BookingModal
          hotel={hotel}
          room={selectedRoom}
          checkIn={selectedCheckIn}
          checkOut={selectedCheckOut}
          guests={selectedGuests}
          onClose={() => setShowBookingModal(false)}
        />
      )}
    </div>
  );
}