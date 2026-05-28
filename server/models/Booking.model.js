import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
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
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
    },
    checkIn: {
      type: Date,
      required: [true, 'Please add check-in date'],
    },
    checkOut: {
      type: Date,
      required: [true, 'Please add check-out date'],
    },
    guests: {
      adults: {
        type: Number,
        required: true,
        min: 1,
      },
      children: {
        type: Number,
        default: 0,
      },
    },
    totalPrice: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'completed', 'cancelled'],
      default: 'pending',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'cancelled', 'refunded', 'failed'],
      default: 'pending',
    },
    confirmedAt: {
      type: Date,
    },
    paymentMethod: {
      type: String,
      enum: ['online', 'hotel'],
      default: 'hotel',
    },
    transactionId: {
      type: String,
      default: '',
    },
    paymentIntentId: {
      type: String,
      default: '',
    },
    specialRequests: {
      type: String,
      default: '',
    },
    cancellationReason: {
      type: String,
      default: '',
    },
    cancelledAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

bookingSchema.index({ user: 1, status: 1 });
bookingSchema.index({ hotel: 1, checkIn: 1, checkOut: 1 });
bookingSchema.index({ room: 1, checkIn: 1, checkOut: 1 });

bookingSchema.pre('save', function () {
  if (this.checkOut <= this.checkIn) {
    throw new Error('Check-out date must be after check-in date');
  }

  if (this.status === 'confirmed' || this.status === 'completed') {
    this.paymentStatus = 'paid';

  if (!this.confirmedAt) {
    this.confirmedAt = new Date();
  }
}

  if (this.status === 'cancelled') {
    this.paymentStatus = 'cancelled';
  }
});

export default mongoose.model('Booking', bookingSchema);