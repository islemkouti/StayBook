import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    hotel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hotel',
      required: true,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
    },
    title: {
      type: String,
      trim: true,
      maxlength: [150, 'Title cannot be more than 150 characters'],
      default: '',
    },
    rating: {
      type: Number,
      required: [true, 'Please add a rating'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot be more than 5'],
    },
    comment: {
      type: String,
      required: [true, 'Please add a comment'],
      trim: true,
      maxlength: [1000, 'Comment cannot be more than 1000 characters'],
    },
    status: {
      type: String,
      enum: ['approved', 'pending', 'flagged', 'rejected'],
      default: 'approved',
    },
    images: [
      {
        type: String,
      },
    ],
    helpfulBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    response: {
      text: {
        type: String,
        default: '',
      },
      respondedAt: Date,
      respondedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    },
  },
  {
    timestamps: true,
  }
);

// Un seul avis par utilisateur et par hôtel
reviewSchema.index({ user: 1, hotel: 1 }, { unique: true });

// Recalcul rating hôtel: seulement les avis publics approuvés
reviewSchema.statics.getAverageRating = async function (hotelId) {
  const stats = await this.aggregate([
    {
      $match: {
        hotel: new mongoose.Types.ObjectId(hotelId),
        status: 'approved',
      },
    },
    {
      $group: {
        _id: '$hotel',
        averageRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  await this.model('Hotel').findByIdAndUpdate(hotelId, {
    rating: stats[0]?.averageRating || 0,
    totalReviews: stats[0]?.totalReviews || 0,
  });
};

reviewSchema.post('save', async function () {
  await this.constructor.getAverageRating(this.hotel);
});

reviewSchema.post('deleteOne', { document: true }, async function () {
  await this.constructor.getAverageRating(this.hotel);
});

export default mongoose.model('Review', reviewSchema);