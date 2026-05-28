import { Router } from 'express';
import {
  getHotels,
  getFeaturedHotels,
  getPopularDestinations,
  getHotel,
  createHotel,
  updateHotel,
  deleteHotel,
  getHotelAvailability,
} from '../controllers/hotel.controller.js';
import { protect, adminOnly, optionalAuth } from '../middleware/auth.middleware.js';
import { hotelValidation, searchValidation, idValidation } from '../middleware/validation.middleware.js';
import { uploadImage } from '../middleware/upload.middleware.js';

const router = Router();

// Public routes
router.get('/', searchValidation, getHotels);
router.get('/featured', getFeaturedHotels);
router.get('/destinations', getPopularDestinations);
router.get('/:id', idValidation, getHotel);
router.get('/:id/availability', idValidation, getHotelAvailability);

// Admin routes
router.post('/', protect, adminOnly, uploadImage.array('images', 10), createHotel);
router.put('/:id', protect, adminOnly, idValidation, uploadImage.array('images', 10), updateHotel);
router.delete('/:id', protect, adminOnly, idValidation, deleteHotel);

export default router;
