import { Router } from 'express';
import {
  getDashboardStats,
  getAllUsers,
  getUserById,
  updateUserStatus,
  updateUserRole,
  getAllBookings,
  updateBookingStatus,
  getGlobalCalendar,
  getReviewStats,
  getAllReviews,
  updateReviewStatus, 
} from '../controllers/admin.controller.js';
import { protect, adminOnly } from '../middleware/auth.middleware.js';

const router = Router();

// All routes require admin access
router.use(protect, adminOnly);

// Dashboard
router.get('/stats', getDashboardStats);

// Users management
router.get('/users', getAllUsers);
router.get('/users/:id', getUserById);
router.put('/users/:id/status', updateUserStatus);
router.put('/users/:id/role', updateUserRole);

// Bookings management
router.get('/bookings', getAllBookings);
router.put('/bookings/:id/status', updateBookingStatus);

// Calendar
router.get('/calendar', getGlobalCalendar);

// Reviews
router.get('/reviews/stats', getReviewStats);
router.get('/reviews', getAllReviews);
router.put('/reviews/:id/status', updateReviewStatus);

export default router;
