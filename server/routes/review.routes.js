import { Router } from 'express';
import {
  getHotelReviews,
  getMyReviews,
  createReview,
  updateReview,
  deleteReview,
  markHelpful,
  canReviewHotel,
} from '../controllers/review.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import {
  reviewValidation,
  updateReviewValidation,
  idValidation,
} from '../middleware/validation.middleware.js';

const router = Router();

// Public
router.get('/hotel/:hotelId', getHotelReviews);

// Protected
router.get('/my-reviews', protect, getMyReviews);
router.get('/can-review/:hotelId', protect, canReviewHotel);
router.post('/', protect, reviewValidation, createReview);
router.put('/:id', protect, idValidation, updateReviewValidation, updateReview);
router.delete('/:id', protect, idValidation, deleteReview);
router.post('/:id/helpful', protect, idValidation, markHelpful);

export default router;