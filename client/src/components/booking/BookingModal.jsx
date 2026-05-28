import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Calendar, Users, Check, AlertCircle } from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useElements, useStripe } from '@stripe/react-stripe-js';
import api from '../../services/api';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

const cardElementOptions = {
  style: {
    base: {
      fontSize: '16px',
      color: '#0f172a',
      '::placeholder': { color: '#94a3b8' },
    },
    invalid: {
      color: '#dc2626',
    },
  },
};

export default function BookingModal(props) {
  return (
    <Elements stripe={stripePromise}>
      <BookingModalContent {...props} />
    </Elements>
  );
}

function BookingModalContent({
  hotel,
  room,
  checkIn: initialCheckIn,
  checkOut: initialCheckOut,
  guests: initialGuests,
  onClose,
}) {
  const navigate = useNavigate();
  const stripe = useStripe();
  const elements = useElements();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    checkIn: initialCheckIn || new Date().toISOString().split('T')[0],
    checkOut:
      initialCheckOut || new Date(Date.now() + 86400000).toISOString().split('T')[0],
    guests: initialGuests || 2,
    specialRequests: '',
    paymentMethod: 'online',
  });

  const nights = useMemo(() => {
    const diff =
      (new Date(formData.checkOut) - new Date(formData.checkIn)) /
      (1000 * 60 * 60 * 24);
    return diff > 0 ? diff : 1;
  }, [formData.checkIn, formData.checkOut]);

  const subtotal = room.price * nights;
  const serviceFee = Math.round(subtotal * 0.1);
  const taxes = Math.round(subtotal * 0.08);
  const total = subtotal + serviceFee + taxes;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const validateStep1 = () => {
    if (!formData.checkIn || !formData.checkOut) {
      setError('Please select check-in and check-out dates.');
      return false;
    }

    if (new Date(formData.checkOut) <= new Date(formData.checkIn)) {
      setError('Check-out date must be after check-in date.');
      return false;
    }

    if (Number(formData.guests) > Number(room.capacity)) {
      setError(`This room allows up to ${room.capacity} guests.`);
      return false;
    }

    return true;
  };

  const handleNext = () => {
    setError(null);

    if (step === 1 && !validateStep1()) return;

    setStep((prev) => prev + 1);
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);

    try {
      if (formData.paymentMethod === 'online') {
        if (!stripe || !elements) {
          setError('Stripe is not loaded yet. Please wait a moment and try again.');
          setLoading(false);
          return;
        }

        const cardElement = elements.getElement(CardElement);

        if (!cardElement) {
          throw new Error('Card form not loaded. Go back to payment step and try again.');
        }

        const paymentIntentRes = await api.post('/bookings/create-payment-intent', {
          roomId: room._id,
          hotelId: hotel._id,
          checkIn: formData.checkIn,
          checkOut: formData.checkOut,
          guests: {
            adults: Number(formData.guests),
            children: 0,
          },
        });

        const clientSecret = paymentIntentRes.data.data.clientSecret;

        const paymentResult = await stripe.confirmCardPayment(clientSecret, {
          payment_method: {
            card: cardElement,
          },
        });

        if (paymentResult.error) {
          throw new Error(paymentResult.error.message);
        }

        if (paymentResult.paymentIntent?.status !== 'succeeded') {
          throw new Error('Payment was not successful.');
        }

        await api.post('/bookings', {
          roomId: room._id,
          hotelId: hotel._id,
          checkIn: formData.checkIn,
          checkOut: formData.checkOut,
          guests: {
            adults: Number(formData.guests),
            children: 0,
          },
          specialRequests: formData.specialRequests,
          paymentMethod: 'online',
          paymentIntentId: paymentResult.paymentIntent.id,
        });
      } else {
        await api.post('/bookings', {
          roomId: room._id,
          hotelId: hotel._id,
          checkIn: formData.checkIn,
          checkOut: formData.checkOut,
          guests: {
            adults: Number(formData.guests),
            children: 0,
          },
          specialRequests: formData.specialRequests,
          paymentMethod: 'hotel',
        });
      }

      setSuccess(true);
      setTimeout(() => {
        onClose();
        navigate('/dashboard/bookings');
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Booking failed');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="bg-white rounded-2xl max-w-md w-full p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="h-8 w-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">
            {formData.paymentMethod === 'online'
              ? 'Booking Confirmed!'
              : 'Booking Created!'}
          </h2>
          <p className="text-slate-600 mb-4">
            {formData.paymentMethod === 'online'
              ? `Your reservation at ${hotel.name} has been confirmed.`
              : `Your reservation at ${hotel.name} is pending confirmation by the hotel/admin.`}
          </p>
          <p className="text-sm text-slate-500">Redirecting to your bookings...</p>
        </div>
      </div>
    );
  }

  const roomImage =
    room.images?.[0] && room.images[0].startsWith('http')
      ? room.images[0]
      : room.images?.[0]
      ? `http://localhost:5000${room.images[0]}`
      : 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=200';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">Complete your booking</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors"
          >
            <X className="h-5 w-5 text-slate-500" />
          </button>
        </div>

        <div className="p-6">
          <div className="flex items-center justify-center gap-4 mb-8">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center font-medium text-sm ${
                    step >= s ? 'bg-teal-600 text-white' : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {s}
                </div>
                {s < 3 && (
                  <div className={`w-16 h-1 ${step > s ? 'bg-teal-600' : 'bg-slate-200'}`} />
                )}
              </div>
            ))}
          </div>

          <div className="bg-slate-50 rounded-xl p-4 mb-6">
            <div className="flex gap-4">
              <img
                src={roomImage}
                alt={room.name}
                className="w-24 h-24 object-cover rounded-lg"
              />
              <div>
                <h3 className="font-semibold text-slate-900">{hotel.name}</h3>
                <p className="text-sm text-slate-600">{room.name}</p>
                <div className="flex items-center gap-4 mt-2 text-sm text-slate-500">
                  <span>
                    {formData.checkIn} - {formData.checkOut}
                  </span>
                  <span>{formData.guests} guests</span>
                </div>
              </div>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-red-700">{error}</p>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-slate-900">
                Confirm your stay details
              </h3>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Check-in
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                    <input
                      type="date"
                      name="checkIn"
                      value={formData.checkIn}
                      onChange={handleChange}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Check-out
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                    <input
                      type="date"
                      name="checkOut"
                      value={formData.checkOut}
                      onChange={handleChange}
                      min={formData.checkIn}
                      className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Number of guests
                </label>
                <div className="relative">
                  <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                  <select
                    name="guests"
                    value={formData.guests}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 appearance-none"
                  >
                    {Array.from({ length: room.capacity }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n} guest{n > 1 ? 's' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Payment method
                </label>

                <div className="space-y-3">
                  <label className="flex items-center gap-3 border border-slate-200 rounded-lg p-4 cursor-pointer">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="online"
                      checked={formData.paymentMethod === 'online'}
                      onChange={handleChange}
                    />
                    <div>
                      <p className="font-medium text-slate-900">Pay online</p>
                      <p className="text-sm text-slate-500">
                        Card payment now → booking will be confirmed immediately
                      </p>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 border border-slate-200 rounded-lg p-4 cursor-pointer">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="hotel"
                      checked={formData.paymentMethod === 'hotel'}
                      onChange={handleChange}
                    />
                    <div>
                      <p className="font-medium text-slate-900">Pay at hotel</p>
                      <p className="text-sm text-slate-500">
                        Reservation will be created with pending status
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Special requests (optional)
                </label>
                <textarea
                  name="specialRequests"
                  value={formData.specialRequests}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Any special requests or requirements..."
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 resize-none"
                />
              </div>
            </div>
          )}

          <div
            className={
              step === 2
                ? 'space-y-6'
                : 'opacity-0 h-0 overflow-hidden pointer-events-none'
            }
          >
            <h3 className="text-lg font-semibold text-slate-900">Payment details</h3>

            {formData.paymentMethod === 'online' ? (
              <>
                <div className="p-4 border border-slate-200 rounded-lg">
                  <CardElement options={cardElementOptions} />
                </div>

                <p className="text-sm text-slate-500">
                  Test card: 4242 4242 4242 4242 — Exp: 12/34 — CVC: 123
                </p>
              </>
            ) : (
              <div className="p-4 rounded-lg bg-amber-50 border border-amber-200">
                <p className="text-amber-800 text-sm">
                  You chose to pay at the hotel. Your reservation will be saved as pending
                  until the admin/hotel confirms it.
                </p>
              </div>
            )}
          </div>

          {step === 3 && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-slate-900">Review your booking</h3>

              <div className="space-y-4">
                <div className="flex justify-between py-3 border-b border-slate-200">
                  <span className="text-slate-600">
                    ${room.price} x {nights} night{nights > 1 ? 's' : ''}
                  </span>
                  <span className="font-medium">${subtotal}</span>
                </div>
                <div className="flex justify-between py-3 border-b border-slate-200">
                  <span className="text-slate-600">Service fee</span>
                  <span className="font-medium">${serviceFee}</span>
                </div>
                <div className="flex justify-between py-3 border-b border-slate-200">
                  <span className="text-slate-600">Taxes</span>
                  <span className="font-medium">${taxes}</span>
                </div>
                <div className="flex justify-between py-3 border-b border-slate-200">
                  <span className="text-slate-600">Payment method</span>
                  <span className="font-medium">
                    {formData.paymentMethod === 'online' ? 'Online payment' : 'Pay at hotel'}
                  </span>
                </div>
                <div className="flex justify-between py-3 text-lg">
                  <span className="font-semibold">Total</span>
                  <span className="font-bold text-teal-600">${total}</span>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <p className="text-sm text-amber-800">
                  <strong>Free cancellation</strong> until 24 hours before check-in.
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between mt-8 pt-6 border-t border-slate-200">
            {step > 1 ? (
              <button
                onClick={() => setStep(step - 1)}
                className="px-6 py-2.5 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Back
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                onClick={handleNext}
                className="px-6 py-2.5 bg-teal-600 text-white font-medium rounded-lg hover:bg-teal-700 transition-colors"
              >
                Continue
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading || (formData.paymentMethod === 'online' && (!stripe || !elements))}
                className="px-8 py-2.5 bg-teal-600 text-white font-medium rounded-lg hover:bg-teal-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Processing...
                  </>
                ) : formData.paymentMethod === 'online' ? (
                  <>Confirm & Pay ${total}</>
                ) : (
                  <>Create Booking</>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}