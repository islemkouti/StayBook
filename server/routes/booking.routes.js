import { Router } from 'express';
import {
  createBooking,
  createPaymentIntent,
  getMyBookings,
  getBooking,
  updateBooking,
  cancelBooking,
  getBookingStats,
  getBookingReceipt,
} from '../controllers/booking.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { bookingValidation, idValidation } from '../middleware/validation.middleware.js';

const router = Router();

router.use(protect);

router.post('/create-payment-intent', createPaymentIntent);
router.post('/', bookingValidation, createBooking);
router.get('/', getMyBookings);
router.get('/stats', getBookingStats);
router.get('/:id/receipt', idValidation, getBookingReceipt);
router.get('/:id', idValidation, getBooking);
router.put('/:id', idValidation, updateBooking);
router.put('/:id/cancel', idValidation, cancelBooking);

export default router;