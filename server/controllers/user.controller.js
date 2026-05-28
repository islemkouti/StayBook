import User from '../models/User.model.js';
import Booking from '../models/Booking.model.js';
import Review from '../models/Review.model.js';
import mongoose from 'mongoose';

export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('favorites')
      .populate('recentlyViewed.hotel');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching user',
      error: error.message,
    });
  }
};

export const getFavorites = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('favorites');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.json({
      success: true,
      data: {
        favorites: user.favorites || [],
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching favorites',
      error: error.message,
    });
  }
};

export const addFavorite = async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admins cannot add favorites',
      });
    }
    const { hotelId } = req.params;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $addToSet: { favorites: hotelId } },
      { new: true }
    ).populate('favorites');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.json({
      success: true,
      message: 'Added to favorites',
      data: {
        favorites: user.favorites,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error adding to favorites',
      error: error.message,
    });
  }
};

export const removeFavorite = async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admins cannot remove favorites',
      });
    }
    const { hotelId } = req.params;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $pull: { favorites: hotelId } },
      { new: true }
    ).populate('favorites');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.json({
      success: true,
      message: 'Removed from favorites',
      data: {
        favorites: user.favorites,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error removing from favorites',
      error: error.message,
    });
  }
};

export const getRecentlyViewed = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('recentlyViewed.hotel');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const recentlyViewed = [...(user.recentlyViewed || [])]
      .sort((a, b) => new Date(b.viewedAt) - new Date(a.viewedAt))
      .slice(0, 10);

    res.json({
      success: true,
      data: { recentlyViewed },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching recently viewed',
      error: error.message,
    });
  }
};

export const addRecentlyViewed = async (req, res) => {
  try {
    const { hotelId } = req.params;

    await User.findByIdAndUpdate(req.user.id, {
      $pull: { recentlyViewed: { hotel: hotelId } },
    });

    await User.findByIdAndUpdate(req.user.id, {
      $push: {
        recentlyViewed: {
          $each: [{ hotel: hotelId, viewedAt: new Date() }],
          $position: 0,
          $slice: 10,
        },
      },
    });

    res.json({
      success: true,
      message: 'Added to recently viewed',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error adding to recently viewed',
      error: error.message,
    });
  }
};

export const getDashboardStats = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);

    const bookingStats = await Booking.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: null,
          totalBookings: { $sum: 1 },
          totalSpent: { $sum: '$totalPrice' },
          completedStays: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
        },
      },
    ]);

    const upcomingBookings = await Booking.countDocuments({
      user: req.user.id,
      checkIn: { $gte: new Date() },
      status: { $in: ['pending', 'confirmed'] },
    });

    const reviewCount = await Review.countDocuments({ user: req.user.id });
    const user = await User.findById(req.user.id);

    res.json({
      success: true,
      data: {
        stats: {
          totalBookings: bookingStats[0]?.totalBookings || 0,
          totalSpent: bookingStats[0]?.totalSpent || 0,
          totalNights: bookingStats[0]?.totalNights || 0,
          completedStays: bookingStats[0]?.completedStays || 0,
          upcomingBookings,
          reviewsCount: reviewCount,
          favoritesCount: user?.favorites?.length || 0,
          memberSince: user?.createdAt || null,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard stats',
      error: error.message,
    });
  }
};