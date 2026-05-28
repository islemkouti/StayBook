import User from '../models/User.model.js';
import Hotel from '../models/Hotel.model.js';
import Room from '../models/Room.model.js';
import Booking from '../models/Booking.model.js';
import Review from '../models/Review.model.js';
import mongoose from 'mongoose';

// @desc    Get admin dashboard statistics
// @route   GET /api/admin/stats
// @access  Private/Admin
export const getDashboardStats = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    // TODO: Build date filter for bookings
    const dateFilter = {};

    if (startDate || endDate) {
      dateFilter.createdAt = {};

      if (startDate) {
        dateFilter.createdAt.$gte = new Date(`${startDate}T00:00:00.000Z`);
      }

      if (endDate) {
        dateFilter.createdAt.$lte = new Date(`${endDate}T23:59:59.999Z`);
      }
    }

    // TODO: Fetch statistics from database
    const totalHotels = await Hotel.countDocuments();
    const totalRooms = await Room.countDocuments();
    const totalUsers = await User.countDocuments();
    const totalBookings = await Booking.countDocuments(dateFilter);

    const bookingStats = await Booking.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalPrice' },
          avgBookingValue: { $avg: '$totalPrice' },
        },
      },
    ]);

    // BOOKINGS PAR MOIS
    const bookingsByMonth = await Booking.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: { $month: '$createdAt' },
          bookings: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // REVENUS PAR MOIS
    const revenueByMonth = await Booking.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: { $month: '$createdAt' },
          revenue: { $sum: '$totalPrice' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // BOOKINGS PAR STATUS
    const bookingsByStatus = await Booking.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    // BOOKINGS PAR HOTEL
    const bookingsByHotel = await Booking.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$hotel',
          count: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'hotels',
          localField: '_id',
          foreignField: '_id',
          as: 'hotel',
        },
      },
      { $unwind: '$hotel' },
      {
        $project: {
          _id: 0,
          hotelName: '$hotel.name',
          count: 1,
        },
      },
      { $sort: { count: -1 } },
    ]);

    const monthNames = [
      'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun',
      'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'
    ];

    const bookingsPerMonthFormatted = monthNames.map((month, index) => {
      const found = bookingsByMonth.find(
        (item) => item._id === index + 1
      );

      return {
        month,
        bookings: found ? found.bookings : 0,
      };
    });

    const revenuePerMonthFormatted = monthNames.map((month, index) => {
      const found = revenueByMonth.find(
        (item) => item._id === index + 1
      );

      return {
        month,
        revenue: found ? found.revenue : 0,
      };
    });

    const bookingStatusFormatted = bookingsByStatus.map((item) => ({
      name: item._id,
      value: item.count,
    }));

    res.json({
      success: true,
      data: {
        stats: {
          totalHotels,
          totalRooms,
          totalUsers,
          totalBookings,
          totalRevenue: bookingStats[0]?.totalRevenue || 0,
          avgBookingValue: bookingStats[0]?.avgBookingValue || 0,
        },
        charts: {
          bookingsPerMonth: bookingsPerMonthFormatted,
          revenuePerMonth: revenuePerMonthFormatted,
          bookingStatus: bookingStatusFormatted,
          bookingsByHotel,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching admin stats',
      error: error.message,
    });
  }
};
// @desc    Get all users (Admin)
// @route   GET /api/admin/users
// @access  Private/Admin
export const getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, role } = req.query;

    let filter = {};

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    if (role) {
      filter.role = role;
    }

    const users = await User.find(filter)
      .select('-password')
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort('-createdAt');

    const total = await User.countDocuments(filter);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching users',
      error: error.message,
    });
  }
};

// @desc    Get user by ID (Admin)
// @route   GET /api/admin/users/:id
// @access  Private/Admin
export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    // TODO: Fetch user from database
     const user = await User.findById(id)
       .select('-password')
       //.populate('bookings')
       .populate({
                path: 'recentlyViewed.hotel',
      });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.json({
      success: true,
      data: { user },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching user',
      error: error.message,
    });
  }
};

// @desc    Update user status (Admin)
// @route   PUT /api/admin/users/:id/status
// @access  Private/Admin
export const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const user = await User.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.json({
      success: true,
      message: 'User status updated successfully',
      data: { user },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating user status',
      error: error.message,
    });
  }
};

// @desc    Get all bookings (Admin)
// @route   GET /api/admin/bookings
// @access  Private/Admin
export const getAllBookings = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, hotel, startDate, endDate } = req.query;

    let filter = {};

    if (status) filter.status = status;
    if (hotel) filter.hotel = hotel;
    if (startDate) filter.checkIn = { $gte: new Date(startDate) };
    if (endDate) filter.checkOut = { $lte: new Date(endDate) };

    const bookings = await Booking.find(filter)
      .populate('user', 'name email')
      .populate('hotel', 'name')
      .populate('room', 'name')
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort('-createdAt');

    const total = await Booking.countDocuments(filter);

    res.json({
      success: true,
      data: {
        bookings,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching bookings',
      error: error.message,
    });
  }
};
// @desc    Update booking status (Admin)
// @route   PUT /api/admin/bookings/:id/status
// @access  Private/Admin
export const updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['pending', 'confirmed', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking status',
      });
    }

    const booking = await Booking.findById(id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found',
      });
    }

    booking.status = status;
    
    if (status === 'confirmed' || status === 'completed') {
      booking.paymentStatus = 'paid';
    }
    
    if (status === 'cancelled') {
      booking.paymentStatus = 'cancelled';
      booking.cancelledAt = new Date();
    }

    await booking.save();

    const updatedBooking = await Booking.findById(id)
      .populate('user', 'name email')
      .populate('hotel', 'name')
      .populate('room', 'name');

    res.json({
      success: true,
      message: 'Booking status updated successfully',
      data: { booking: updatedBooking },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating booking status',
      error: error.message,
    });
  }
};

// @desc    Get global calendar (all bookings)
// @route   GET /api/admin/calendar
// @access  Private/Admin
export const getGlobalCalendar = async (req, res) => {
  try {
    const { month, year, hotelId } = req.query;

    // TODO: Fetch bookings for calendar view
     const startDate = new Date(year, month - 1, 1);
     const endDate = new Date(year, month, 0, 23, 59, 59, 999);
    
     let query = Booking.find({
       $or: [
         { checkIn: { $gte: startDate, $lte: endDate } },
         { checkOut: { $gte: startDate, $lte: endDate } },
         { checkIn: { $lte: startDate }, checkOut: { $gte: endDate } },
       ],
     })
       .populate('hotel', 'name')
       .populate('room', 'name')
       .populate('user', 'name');
    
     if (hotelId) {
       query = query.where('hotel').equals(hotelId);
     }
    
     const bookings = await query;

    res.json({
      success: true,
      data: { calendar: bookings },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching calendar',
      error: error.message,
    });
  }
};

// @desc    Get review statistics (Admin)
// @route   GET /api/admin/reviews/stats
// @access  Private/Admin
export const getReviewStats = async (req, res) => {
  try {
    const stats = await Review.aggregate([
      {
        $group: {
          _id: null,
          totalReviews: { $sum: 1 },
          avgRating: { $avg: '$rating' },
          approved: {
            $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] },
          },
          pending: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
          },
          flagged: {
            $sum: { $cond: [{ $eq: ['$status', 'flagged'] }, 1, 0] },
          },
          rejected: {
            $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] },
          },
          fiveStars: { $sum: { $cond: [{ $eq: ['$rating', 5] }, 1, 0] } },
          fourStars: { $sum: { $cond: [{ $eq: ['$rating', 4] }, 1, 0] } },
          threeStars: { $sum: { $cond: [{ $eq: ['$rating', 3] }, 1, 0] } },
          twoStars: { $sum: { $cond: [{ $eq: ['$rating', 2] }, 1, 0] } },
          oneStar: { $sum: { $cond: [{ $eq: ['$rating', 1] }, 1, 0] } },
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
      message: 'Error fetching review stats',
      error: error.message,
    });
  }
};
// @desc    Update user role (Admin)
// @route   PUT /api/admin/users/:id/role
// @access  Private/Admin
export const updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role',
      });
    }

    // empêcher l'admin connecté de changer son propre rôle
    if (req.user.id.toString() === id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot change your own role',
      });
    }

    const user = await User.findByIdAndUpdate(
      id,
      { role },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.json({
      success: true,
      message: 'User role updated successfully',
      data: { user },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating user role',
      error: error.message,
    });
  }
};

// @desc    Get all reviews (Admin)
// @route   GET /api/admin/reviews
// @access  Private/Admin
// @desc    Get all reviews (Admin)
// @route   GET /api/admin/reviews
// @access  Private/Admin
export const getAllReviews = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, rating, hotel, search } = req.query;

    const filter = {};

    if (status && status !== 'all') filter.status = status;
    if (rating) filter.rating = Number(rating);
    if (hotel) filter.hotel = hotel;

    if (search?.trim()) {
      filter.$or = [
        { comment: { $regex: search.trim(), $options: 'i' } },
        { title: { $regex: search.trim(), $options: 'i' } },
      ];
    }

    const pageNum = Number(page) || 1;
    const limitNum = Number(limit) || 10;

    const reviews = await Review.find(filter)
      .populate('user', 'name')
      .populate('hotel', 'name')
      .populate('booking', 'status checkIn checkOut')
      .sort('-createdAt')
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);

    const total = await Review.countDocuments(filter);

    res.json({
      success: true,
      data: {
        reviews,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching reviews',
      error: error.message,
    });
  }
};
// @desc    Update review moderation status (Admin)
// @route   PUT /api/admin/reviews/:id/status
// @access  Private/Admin
export const updateReviewStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['approved', 'pending', 'flagged', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid review status',
      });
    }

    const review = await Review.findById(id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found',
      });
    }

    review.status = status;
    await review.save();

    const updatedReview = await Review.findById(id)
      .populate('user', 'name')
      .populate('hotel', 'name')
      .populate('booking', 'status checkIn checkOut');

    res.json({
      success: true,
      message: 'Review status updated successfully',
      data: { review: updatedReview },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating review status',
      error: error.message,
    });
  }
};
