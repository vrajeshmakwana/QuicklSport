import express from 'express';
import { body, query, validationResult } from 'express-validator';
import User from '../models/User.js';
import Booking from '../models/Booking.js';
import Review from '../models/Review.js';
import Facility from '../models/Facility.js';
import Court from '../models/Court.js';
import { authenticate, requireVerification } from '../middleware/auth.js';
import { sendBookingConfirmation } from '../utils/email.js';

const router = express.Router();

// Validation middleware helper
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

/**
 * @route   GET /api/users/profile
 * @desc    Get user profile
 * @access  Private
 */
router.get('/profile', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('bookings')
      .populate('reviews');

    const userData = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      phone: user.phone,
      isVerified: user.isVerified,
      createdAt: user.createdAt,
      lastLogin: user.lastLogin,
      stats: {
        totalBookings: user.bookings?.length || 0,
        totalReviews: user.reviews?.length || 0
      }
    };

    res.status(200).json({
      success: true,
      data: { user: userData }
    });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user profile'
    });
  }
});

/**
 * @route   PUT /api/users/profile
 * @desc    Update user profile
 * @access  Private
 */
router.put('/profile', authenticate, [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('phone')
    .optional()
    .matches(/^\+?[\d\s-()]+$/)
    .withMessage('Please provide a valid phone number'),
  body('avatar')
    .optional()
    .isURL()
    .withMessage('Please provide a valid avatar URL')
], handleValidationErrors, async (req, res) => {
  try {
    const { name, phone, avatar } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update fields if provided
    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (avatar !== undefined) user.avatar = avatar;

    await user.save();

    const userData = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      phone: user.phone,
      isVerified: user.isVerified,
      createdAt: user.createdAt
    };

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: { user: userData }
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating profile'
    });
  }
});

/**
 * @route   GET /api/users/bookings
 * @desc    Get user's bookings
 * @access  Private
 */
router.get('/bookings', authenticate, [
  query('status')
    .optional()
    .isIn(['pending', 'confirmed', 'ongoing', 'completed', 'cancelled', 'no_show'])
    .withMessage('Invalid status'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
], handleValidationErrors, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const filter = { userId: req.user._id };
    if (status) filter.status = status;

    const bookings = await Booking.find(filter)
      .populate('facilityId', 'name images location')
      .populate('courtId', 'name sport pricePerHour')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Booking.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: {
        bookings,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalItems: total,
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching bookings'
    });
  }
});

/**
 * @route   POST /api/users/bookings
 * @desc    Create a new booking
 * @access  Private
 */
router.post('/bookings', authenticate, requireVerification, [
  body('courtId')
    .isMongoId()
    .withMessage('Valid court ID is required'),
  body('date')
    .isISO8601()
    .withMessage('Valid date is required'),
  body('startTime')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Valid start time is required (HH:MM)'),
  body('endTime')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Valid end time is required (HH:MM)'),
  body('duration')
    .isFloat({ min: 0.5, max: 12 })
    .withMessage('Duration must be between 0.5 and 12 hours'),
  body('playerDetails.numberOfPlayers')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Number of players must be positive'),
  body('equipmentRented')
    .optional()
    .isArray()
    .withMessage('Equipment rented must be an array')
], handleValidationErrors, async (req, res) => {
  try {
    const {
      courtId,
      date,
      startTime,
      endTime,
      duration,
      playerDetails,
      equipmentRented = []
    } = req.body;

    // Validate court exists and is available
    const court = await Court.findById(courtId).populate('facilityId');
    if (!court) {
      return res.status(404).json({
        success: false,
        message: 'Court not found'
      });
    }

    if (!court.isActive || court.availability !== 'available') {
      return res.status(400).json({
        success: false,
        message: 'Court is not available for booking'
      });
    }

    // Check if court is available at the requested time
    const isAvailable = await court.isAvailableAt(date, startTime, endTime);
    if (!isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Court is not available at the requested time'
      });
    }

    // Calculate pricing
    const basePrice = court.pricePerHour * duration;
    let equipmentTotal = 0;

    const equipmentDetails = equipmentRented.map(item => {
      const total = item.quantity * item.pricePerUnit;
      equipmentTotal += total;
      return {
        name: item.name,
        quantity: item.quantity,
        pricePerUnit: item.pricePerUnit,
        totalPrice: total
      };
    });

    const taxes = (basePrice + equipmentTotal) * 0.1; // 10% tax
    const totalPrice = basePrice + equipmentTotal + taxes;

    // Create booking
    const booking = new Booking({
      userId: req.user._id,
      facilityId: court.facilityId._id,
      courtId: court._id,
      date: new Date(date),
      startTime,
      endTime,
      duration,
      pricing: {
        basePrice,
        equipmentRental: equipmentTotal,
        taxes,
        discount: 0,
        totalPrice
      },
      equipmentRented: equipmentDetails,
      playerDetails: {
        ...playerDetails,
        primaryContact: {
          name: req.user.name,
          phone: req.user.phone,
          email: req.user.email
        }
      },
      status: 'confirmed',
      paymentStatus: 'paid'
    });

    await booking.save();

    // Populate the booking for response
    await booking.populate([
      { path: 'facilityId', select: 'name location images' },
      { path: 'courtId', select: 'name sport' }
    ]);

    // Send confirmation email
    try {
      await sendBookingConfirmation(req.user.email, req.user.name, {
        id: booking._id,
        facilityName: court.facilityId.name,
        courtName: court.name,
        date: new Date(date).toLocaleDateString(),
        timeSlot: `${startTime}-${endTime}`,
        totalPrice: totalPrice.toFixed(2)
      });
    } catch (emailError) {
      console.error('Booking confirmation email failed:', emailError);
    }

    res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      data: { booking }
    });

  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating booking'
    });
  }
});

/**
 * @route   GET /api/users/bookings/:id
 * @desc    Get booking details
 * @access  Private
 */
router.get('/bookings/:id', authenticate, async (req, res) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      userId: req.user._id
    })
      .populate('facilityId', 'name images location contact')
      .populate('courtId', 'name sport surface features')
      .populate('userId', 'name email phone');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    res.status(200).json({
      success: true,
      data: { booking }
    });

  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching booking details'
    });
  }
});

/**
 * @route   PUT /api/users/bookings/:id/cancel
 * @desc    Cancel a booking
 * @access  Private
 */
router.put('/bookings/:id/cancel', authenticate, [
  body('reason')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Cancellation reason cannot exceed 500 characters')
], handleValidationErrors, async (req, res) => {
  try {
    const { reason } = req.body;

    const booking = await Booking.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    if (!booking.canBeCancelled()) {
      return res.status(400).json({
        success: false,
        message: 'Booking cannot be cancelled (too close to booking time or already completed/cancelled)'
      });
    }

    // Calculate refund
    const refundAmount = booking.calculateRefund();

    // Update booking
    booking.status = 'cancelled';
    booking.cancellation = {
      cancelledAt: new Date(),
      cancelledBy: req.user._id,
      reason: reason || 'Cancelled by user',
      refundAmount
    };

    if (refundAmount > 0) {
      booking.paymentStatus = 'refunded';
    }

    await booking.save();

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: {
        booking,
        refundAmount
      }
    });

  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error cancelling booking'
    });
  }
});

/**
 * @route   POST /api/users/reviews
 * @desc    Create a review
 * @access  Private
 */
router.post('/reviews', authenticate, requireVerification, [
  body('bookingId')
    .isMongoId()
    .withMessage('Valid booking ID is required'),
  body('rating.overall')
    .isInt({ min: 1, max: 5 })
    .withMessage('Overall rating must be between 1 and 5'),
  body('comment')
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Comment must be between 10 and 1000 characters'),
  body('title')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Title cannot exceed 100 characters')
], handleValidationErrors, async (req, res) => {
  try {
    const {
      bookingId,
      rating,
      title,
      comment,
      pros = [],
      cons = [],
      recommendToFriends = true,
      visitedWith = 'solo'
    } = req.body;

    // Validate booking exists and belongs to user
    const booking = await Booking.findOne({
      _id: bookingId,
      userId: req.user._id,
      status: 'completed'
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Completed booking not found'
      });
    }

    // Check if review already exists
    const existingReview = await Review.findOne({ bookingId });
    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: 'Review already exists for this booking'
      });
    }

    // Create review
    const review = new Review({
      userId: req.user._id,
      facilityId: booking.facilityId,
      courtId: booking.courtId,
      bookingId,
      rating: {
        overall: rating.overall,
        facility: rating.facility,
        court: rating.court,
        cleanliness: rating.cleanliness,
        staff: rating.staff,
        amenities: rating.amenities
      },
      title,
      comment,
      pros,
      cons,
      recommendToFriends,
      visitedWith,
      isVerified: true
    });

    await review.save();

    // Populate the review for response
    await review.populate([
      { path: 'userId', select: 'name avatar' },
      { path: 'facilityId', select: 'name' },
      { path: 'courtId', select: 'name sport' }
    ]);

    res.status(201).json({
      success: true,
      message: 'Review created successfully',
      data: { review }
    });

  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating review'
    });
  }
});

/**
 * @route   GET /api/users/reviews
 * @desc    Get user's reviews
 * @access  Private
 */
router.get('/reviews', authenticate, [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50')
], handleValidationErrors, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const reviews = await Review.find({ userId: req.user._id })
      .populate('facilityId', 'name images location')
      .populate('courtId', 'name sport')
      .populate('bookingId', 'date timeSlot')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Review.countDocuments({ userId: req.user._id });

    res.status(200).json({
      success: true,
      data: {
        reviews,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalItems: total,
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Get reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching reviews'
    });
  }
});

export default router;
