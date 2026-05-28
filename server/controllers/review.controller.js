import mongoose from 'mongoose';
import Review from '../models/Review.model.js';
import Booking from '../models/Booking.model.js';

// @desc    Get reviews for a hotel
// @route   GET /api/reviews/hotel/:hotelId
// @access  Public
export const getHotelReviews = async (req, res) => {
  try {
    const { hotelId } = req.params;
    const {
      page = 1,
      limit = 10,
      sort = '-createdAt',
      search = '',
      rating,
    } = req.query;

    if (!mongoose.Types.ObjectId.isValid(hotelId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid hotel id',
      });
    }

    const query = {
      hotel: hotelId,
      status: 'approved',
    };

    if (search?.trim()) {
      query.$or = [
        { comment: { $regex: search.trim(), $options: 'i' } },
        { title: { $regex: search.trim(), $options: 'i' } },
      ];
    }

    if (rating) {
      query.rating = Number(rating);
    }

    const pageNum = Number(page) || 1;
    const limitNum = Number(limit) || 10;
    const skip = (pageNum - 1) * limitNum;

    const reviews = await Review.find(query)
      .populate('user', 'name avatar')
      .sort(sort)
      .skip(skip)
      .limit(limitNum);

    const total = await Review.countDocuments(query);

    const avgRatingResult = await Review.aggregate([
      {
        $match: {
          hotel: new mongoose.Types.ObjectId(hotelId),
          status: 'approved',
        },
      },
      {
        $group: {
          _id: null,
          average: { $avg: '$rating' },
        },
      },
    ]);

    const averageRating =
      avgRatingResult.length > 0 ? Number(avgRatingResult[0].average.toFixed(1)) : 0;

    res.json({
      success: true,
      data: {
        reviews,
        averageRating,
        totalReviews: total,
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

// @desc    Get user's reviews
// @route   GET /api/reviews/my-reviews
// @access  Private
export const getMyReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ user: req.user.id })
      .populate('hotel', 'name images')
      .populate('booking', 'status checkIn checkOut')
      .sort('-createdAt');

    res.json({
      success: true,
      data: { reviews },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching reviews',
      error: error.message,
    });
  }
};

// @desc    Check if user can review hotel
// @route   GET /api/reviews/can-review/:hotelId
// @access  Private
export const canReviewHotel = async (req, res) => {
  try {
    const { hotelId } = req.params;

    if (req.user.role === 'admin') {
      return res.json({
        success: true,
        data: {
          canReview: false,
          message: 'Administrators cannot add reviews',
        },
      });
    }

    const completedBooking = await Booking.findOne({
      user: req.user.id,
      hotel: hotelId,
      status: 'completed',
    }).sort('-createdAt');

    if (!completedBooking) {
      return res.json({
        success: true,
        data: {
          canReview: false,
          message: 'You can only review hotels where you have a completed booking',
        },
      });
    }

    const existingReview = await Review.findOne({
      user: req.user.id,
      hotel: hotelId,
    });

    if (existingReview) {
      return res.json({
        success: true,
        data: {
          canReview: false,
          message: 'You have already reviewed this hotel',
        },
      });
    }

    res.json({
      success: true,
      data: {
        canReview: true,
        bookingId: completedBooking._id,
        message: 'You can review this hotel',
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error checking review permission',
      error: error.message,
    });
  }
};

// @desc    Create review
// @route   POST /api/reviews
// @access  Private
export const createReview = async (req, res) => {
  try {
    const { hotelId, rating, comment, title = '', images = [] } = req.body;

    if (req.user.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Administrators cannot add reviews',
      });
    }

    const completedBooking = await Booking.findOne({
      user: req.user.id,
      hotel: hotelId,
      status: 'completed',
    }).sort('-createdAt');

    if (!completedBooking) {
      return res.status(400).json({
        success: false,
        message: 'You can only review hotels where you have completed a stay',
      });
    }

    const existingReview = await Review.findOne({
      user: req.user.id,
      hotel: hotelId,
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this hotel',
      });
    }

    const review = await Review.create({
      user: req.user.id,
      hotel: hotelId,
      booking: completedBooking._id,
      rating,
      title,
      comment,
      images,
      status: 'approved',
    });

    const populatedReview = await Review.findById(review._id).populate('user', 'name');

    res.status(201).json({
      success: true,
      message: 'Review created successfully',
      data: { review: populatedReview },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this hotel',
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error creating review',
      error: error.message,
    });
  }
};

// @desc    Update review
// @route   PUT /api/reviews/:id
// @access  Private
export const updateReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, comment, title = '', images = [] } = req.body;

    const review = await Review.findById(id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found',
      });
    }

    if (req.user.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Administrators cannot update client reviews from this route',
      });
    }

    if (review.user.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this review',
      });
    }

    // si l’avis était flaggé/rejeté puis l’utilisateur le modifie,
    // on le remet en approved directement selon ta logique de publication auto
    review.rating = rating ?? review.rating;
    review.title = title ?? review.title;
    review.comment = comment ?? review.comment;
    review.images = images ?? review.images;

    if (['flagged', 'rejected', 'pending'].includes(review.status)) {
      review.status = 'approved';
    }

    await review.save();

    const updatedReview = await Review.findById(id)
      .populate('hotel', 'name images')
      .populate('booking', 'status checkIn checkOut');

    res.json({
      success: true,
      message: 'Review updated successfully',
      data: { review: updatedReview },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating review',
      error: error.message,
    });
  }
};

// @desc    Delete review
// @route   DELETE /api/reviews/:id
// @access  Private
export const deleteReview = async (req, res) => {
  try {
    const { id } = req.params;

    const review = await Review.findById(id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found',
      });
    }

    if (review.user.toString() !== req.user.id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this review',
      });
    }

    await review.deleteOne();

    res.json({
      success: true,
      message: 'Review deleted successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting review',
      error: error.message,
    });
  }
};

// @desc    Mark review as helpful
// @route   POST /api/reviews/:id/helpful
// @access  Private
export const markHelpful = async (req, res) => {
  try {
    const { id } = req.params;

    const review = await Review.findById(id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found',
      });
    }

    if (review.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'You can only interact with approved reviews',
      });
    }

    if (review.user.toString() === req.user.id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot mark your own review as helpful',
      });
    }

    const alreadyMarked = review.helpfulBy.some(
      (userId) => userId.toString() === req.user.id.toString()
    );

    if (alreadyMarked) {
      review.helpfulBy = review.helpfulBy.filter(
        (userId) => userId.toString() !== req.user.id.toString()
      );
    } else {
      review.helpfulBy.push(req.user.id);
    }

    await review.save();

    res.json({
      success: true,
      message: alreadyMarked ? 'Helpful removed' : 'Marked as helpful',
      data: {
        helpfulCount: review.helpfulBy.length,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error marking review as helpful',
      error: error.message,
    });
  }
};