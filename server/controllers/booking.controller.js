import Booking from '../models/Booking.model.js';
import Room from '../models/Room.model.js';
import mongoose from 'mongoose';
import { stripe } from '../config/stripe.js';

const calculatePricing = (roomPrice, checkIn, checkOut) => {
  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);
  const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24));

  if (nights <= 0) {
    throw new Error('Check-out date must be after check-in date');
  }

  const subtotal = nights * roomPrice;
  const serviceFee = Math.round(subtotal * 0.1);
  const taxes = Math.round(subtotal * 0.08);
  const total = subtotal + serviceFee + taxes;

  return {
    checkInDate,
    checkOutDate,
    nights,
    subtotal,
    serviceFee,
    taxes,
    total,
  };
};

const validateRoomAvailability = async (roomId, checkIn, checkOut, excludeBookingId = null) => {
  const query = {
    room: roomId,
    status: { $ne: 'cancelled' },
    checkIn: { $lt: new Date(checkOut) },
    checkOut: { $gt: new Date(checkIn) },
  };

  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }

  const existingBooking = await Booking.findOne(query);
  return !existingBooking;
};

const syncBookingStatus = async (booking) => {
  if (!booking) return booking;

  const now = new Date();

  if (
    booking.status !== 'cancelled' &&
    booking.status !== 'completed' &&
    new Date(booking.checkOut) < now
  ) {
    booking.status = 'completed';
    await booking.save();
  }

  return booking;
};

const syncExpiredBookingsForUser = async (userId) => {
  await Booking.updateMany(
    {
      user: userId,
      status: { $nin: ['cancelled', 'completed'] },
      checkOut: { $lt: new Date() },
    },
    {
      $set: {
        status: 'completed',
        paymentStatus: 'paid',
      },
    }
  );
};

const canModifyOrCancel = (booking) => {
  if (booking.status === 'pending') return true;

  if (booking.status !== 'confirmed') return false;

  const now = new Date();
  const confirmationDate = booking.confirmedAt || booking.createdAt;

  const hoursSinceConfirmation =
    (now - new Date(confirmationDate)) / (1000 * 60 * 60);

  return hoursSinceConfirmation <= 24;
};

export const createPaymentIntent = async (req, res) => {
  try {
    const { roomId, hotelId, checkIn, checkOut, guests } = req.body;

    const room = await Room.findById(roomId).populate('hotel');

    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found',
      });
    }

    if (room.hotel._id.toString() !== hotelId) {
      return res.status(400).json({
        success: false,
        message: 'Room does not belong to this hotel',
      });
    }

    if ((guests?.adults || 1) > room.capacity) {
      return res.status(400).json({
        success: false,
        message: `This room allows up to ${room.capacity} guests`,
      });
    }

    const isAvailable = await validateRoomAvailability(roomId, checkIn, checkOut);
    if (!isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Room is not available for these dates',
      });
    }

    const pricing = calculatePricing(room.price, checkIn, checkOut);

    const paymentIntent = await stripe.paymentIntents.create({
      amount: pricing.total * 100,
      currency: 'usd',
      automatic_payment_methods: { enabled: true },
      metadata: {
        userId: req.user.id.toString(),
        hotelId,
        roomId,
        checkIn,
        checkOut,
      },
    });

    res.json({
      success: true,
      data: {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
        pricing,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating payment intent',
      error: error.message,
    });
  }
};

// Create booking
export const createBooking = async (req, res) => {
  try {
    const {
      roomId,
      hotelId,
      checkIn,
      checkOut,
      guests,
      specialRequests,
      paymentIntentId,
      paymentMethod,
    } = req.body;

    const selectedPaymentMethod = paymentMethod || 'hotel';

    const room = await Room.findById(roomId).populate('hotel');

    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found',
      });
    }

    if (!room.hotel) {
      return res.status(400).json({
        success: false,
        message: 'Room has no linked hotel',
      });
    }

    if (room.hotel._id.toString() !== hotelId) {
      return res.status(400).json({
        success: false,
        message: 'Room does not belong to this hotel',
      });
    }

    if ((guests?.adults || 1) > room.capacity) {
      return res.status(400).json({
        success: false,
        message: `This room allows up to ${room.capacity} guests`,
      });
    }

    const isAvailable = await validateRoomAvailability(roomId, checkIn, checkOut);
    if (!isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Room is not available for these dates',
      });
    }

    const pricing = calculatePricing(room.price, checkIn, checkOut);

    let bookingStatus = 'pending';
    let bookingPaymentStatus = 'pending';
    let bookingTransactionId = '';
    let bookingPaymentIntentId = '';

    if (selectedPaymentMethod === 'online') {
      if (!paymentIntentId) {
        return res.status(400).json({
          success: false,
          message: 'Payment is required for online payment method',
        });
      }

      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

      if (paymentIntent.status !== 'succeeded') {
        return res.status(400).json({
          success: false,
          message: 'Payment has not been completed',
        });
      }

      const existingBooking = await Booking.findOne({
        user: req.user.id,
        room: roomId,
        paymentIntentId,
      });

      if (existingBooking) {
        return res.status(200).json({
          success: true,
          message: 'Booking already created',
          data: { booking: existingBooking },
        });
      }

      bookingStatus = 'confirmed';
      bookingPaymentStatus = 'paid';
      bookingTransactionId = paymentIntent.id;
      bookingPaymentIntentId = paymentIntent.id;
    }

    const booking = await Booking.create({
      user: req.user.id,
      room: roomId,
      hotel: hotelId,
      checkIn: pricing.checkInDate,
      checkOut: pricing.checkOutDate,
      guests,
      totalPrice: pricing.total,
      specialRequests,
      status: bookingStatus,
      paymentStatus: bookingPaymentStatus,
      paymentMethod: selectedPaymentMethod,
      transactionId: bookingTransactionId,
      paymentIntentId: bookingPaymentIntentId,
    });

    res.status(201).json({
      success: true,
      message:
        selectedPaymentMethod === 'online'
          ? 'Booking created and confirmed successfully'
          : 'Booking created successfully and is pending confirmation',
      data: { booking },
    });
    } catch (error) {
    console.error('=== CREATE BOOKING ERROR ===');
    console.error(error);
    console.error('MESSAGE:', error.message);
    console.error('BODY:', req.body);

    if (error.errors) {
      console.error('MONGOOSE ERRORS:', error.errors);
    }

    res.status(500).json({
      success: false,
      message: 'Error creating booking',
      error: error.message,
      details: error.errors || null,
    });
  }
};
// Get my bookings
export const getMyBookings = async (req, res) => {
  try {
    const { status, upcoming } = req.query;

    await syncExpiredBookingsForUser(req.user.id);

    let query = Booking.find({ user: req.user.id })
      .populate('room')
      .populate('hotel')
      .sort('-createdAt');

    if (status) {
      query = query.where('status').equals(status);
    }

    if (upcoming === 'true') {
      query = query.where('checkIn').gte(new Date());
    }

    const bookings = await query;

    res.json({
      success: true,
      data: { bookings },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching bookings',
      error: error.message,
    });
  }
};

// Get single booking
export const getBooking = async (req, res) => {
  try {
    const { id } = req.params;

    const booking = await Booking.findById(id)
      .populate('room')
      .populate('hotel')
      .populate('user', 'name email');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found',
      });
    }

    if (booking.user._id.toString() !== req.user.id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this booking',
      });
    }

    await syncBookingStatus(booking);

    res.json({
      success: true,
      data: { booking },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching booking',
      error: error.message,
    });
  }
};

// Update booking
export const updateBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const { checkIn, checkOut, guests, specialRequests } = req.body;

    const booking = await Booking.findById(id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found',
      });
    }

    if (booking.user.toString() !== req.user.id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this booking',
      });
    }

    await syncBookingStatus(booking);

    if (booking.status === 'completed' || booking.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot modify a completed or cancelled booking',
      });
    }

    if (!canModifyOrCancel(booking) && req.user.role !== 'admin') {
      return res.status(400).json({
        success: false,
        message: 'You can modify only within 24 hours after booking confirmation',
      });
    }

    const newCheckIn = checkIn ? new Date(checkIn) : new Date(booking.checkIn);
    const newCheckOut = checkOut ? new Date(checkOut) : new Date(booking.checkOut);

    if (isNaN(newCheckIn.getTime()) || isNaN(newCheckOut.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking dates',
      });
    }

    if (newCheckOut <= newCheckIn) {
      return res.status(400).json({
        success: false,
        message: 'Check-out date must be after check-in date',
      });
    }

    const roomId = booking.room?._id || booking.room;
    const room = await Room.findById(roomId);

    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found',
      });
    }

    const safeGuests = guests && typeof guests === 'object'
      ? {
          adults: Number(guests.adults || 1),
          children: Number(guests.children || 0),
        }
      : {
          adults: Number(booking.guests?.adults || 1),
          children: Number(booking.guests?.children || 0),
        };

    const totalGuests = safeGuests.adults + safeGuests.children;

    if (safeGuests.adults < 1) {
      return res.status(400).json({
        success: false,
        message: 'At least 1 adult is required',
      });
    }

    if (totalGuests > Number(room.capacity || 1)) {
      return res.status(400).json({
        success: false,
        message: `This room allows up to ${room.capacity} guests`,
      });
    }

    const isAvailable = await validateRoomAvailability(
      roomId,
      newCheckIn,
      newCheckOut,
      id
    );

    if (!isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Room not available for the new dates',
      });
    }

    const pricing = calculatePricing(room.price, newCheckIn, newCheckOut);

    booking.checkIn = newCheckIn;
    booking.checkOut = newCheckOut;
    booking.guests = safeGuests;
    booking.specialRequests = specialRequests ?? booking.specialRequests;
    booking.totalPrice = pricing.total;

    await booking.save();

    const updatedBooking = await Booking.findById(id)
      .populate('room')
      .populate('hotel')
      .populate('user', 'name email');

    return res.json({
      success: true,
      message: 'Booking updated successfully',
      data: { booking: updatedBooking },
    });
  } catch (error) {
    console.error('=== UPDATE BOOKING ERROR ===');
    console.error(error);
    console.error(error.message);
    if (error.errors) {
      console.error(error.errors);
    }

    return res.status(500).json({
      success: false,
      message: 'Error updating booking',
      error: error.message,
    });
  }
};

// Cancel booking
export const cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const booking = await Booking.findById(id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found',
      });
    }

    if (booking.user.toString() !== req.user.id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this booking',
      });
    }

    await syncBookingStatus(booking);

    if (booking.status === 'completed' || booking.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel this booking',
      });
    }

    if (!canModifyOrCancel(booking) && req.user.role !== 'admin') {
      return res.status(400).json({
        success: false,
        message: 'You can cancel only within 24 hours after booking confirmation',
      });
    }

    booking.status = 'cancelled';
    booking.paymentStatus = 'cancelled';
    booking.cancellationReason = reason || '';
    booking.cancelledAt = new Date();

await booking.save();

const updatedBooking = await Booking.findById(id)
  .populate('room')
  .populate('hotel')
  .populate('user', 'name email');

    res.json({
      success: true,
      message: 'Booking cancelled successfully',
      data: { booking: updatedBooking },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error cancelling booking',
      error: error.message,
    });
  }
};

// Stats
export const getBookingStats = async (req, res) => {
  try {
    await syncExpiredBookingsForUser(req.user.id);

    const stats = await Booking.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(req.user.id) } },
      {
        $group: {
          _id: null,
          totalBookings: { $sum: 1 },
          totalSpent: { $sum: '$totalPrice' },
          totalNights: {
            $sum: {
              $divide: [{ $subtract: ['$checkOut', '$checkIn'] }, 1000 * 60 * 60 * 24],
            },
          },
          completedStays: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
          upcomingBookings: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $in: ['$status', ['pending', 'confirmed']] },
                    { $gte: ['$checkIn', new Date()] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]);

    res.json({
      success: true,
      data: { stats: stats[0] || {} },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching statistics',
      error: error.message,
    });
  }
};



export const getBookingReceipt = async (req, res) => {
  try {
    const { id } = req.params;

    const booking = await Booking.findById(id)
      .populate('room')
      .populate('hotel')
      .populate('user', 'name email phone');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found',
      });
    }

    if (booking.user._id.toString() !== req.user.id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this receipt',
      });
    }

    const checkInDate = new Date(booking.checkIn);
    const checkOutDate = new Date(booking.checkOut);
    const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24));

    const total = booking.totalPrice || 0;
    const subtotal = Math.round(total / 1.18 / 1.1); // approximation inverse
    const serviceFee = Math.round(subtotal * 0.1);
    const taxes = total - subtotal - serviceFee;

    return res.json({
      success: true,
      data: {
        receipt: {
          bookingId: booking._id,
          guest: {
            name: booking.user?.name || '',
            email: booking.user?.email || '',
            phone: booking.user?.phone || '',
          },
          hotel: {
            name: booking.hotel?.name || '',
            location: booking.hotel?.location || '',
            image: booking.hotel?.images?.[0] || '',
          },
          room: {
            name: booking.room?.name || '',
            type: booking.room?.type || '',
          },
          dates: {
            checkIn: booking.checkIn,
            checkOut: booking.checkOut,
            nights,
          },
          guests: booking.guests || {},
          payment: {
            total,
            subtotal,
            serviceFee,
            taxes,
            paymentMethod:
  booking.paymentMethod === 'online'
    ? 'Online payment'
    : booking.paymentMethod === 'hotel'
    ? 'Pay at hotel'
    : 'N/A',
            paymentStatus: booking.paymentStatus || 'N/A',
            transactionId: booking.transactionId || '',
          },
          status: booking.status,
          createdAt: booking.createdAt,
        },
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error fetching receipt',
      error: error.message,
    });
  }
};