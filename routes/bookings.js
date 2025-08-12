import express from 'express';
import { body, validationResult, query } from 'express-validator';
import Booking from '../models/Booking.js';
import Court from '../models/Court.js';
import Facility from '../models/Facility.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

// Validation error handler
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(error => ({
        field: error.path,
        message: error.msg,
        value: error.value
      }))
    });
  }
  next();
};

/**
 * @route   POST /api/bookings
 * @desc    Create a new booking
 * @access  Private
 */
router.post('/',
  authenticate,
  [
    body('facilityId')
      .isMongoId()
      .withMessage('Valid facility ID is required'),
    body('courtId')
      .isMongoId()
      .withMessage('Valid court ID is required'),
    body('bookingDetails.date')
      .isISO8601()
      .withMessage('Valid date is required'),
    body('bookingDetails.startTime')
      .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
      .withMessage('Valid start time is required (HH:MM format)'),
    body('bookingDetails.endTime')
      .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
      .withMessage('Valid end time is required (HH:MM format)'),
    body('customerInfo.name')
      .trim()
      .notEmpty()
      .withMessage('Customer name is required'),
    body('customerInfo.email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Valid email is required'),
    body('customerInfo.phone')
      .trim()
      .notEmpty()
      .withMessage('Phone number is required')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const {
        facilityId,
        courtId,
        bookingDetails,
        customerInfo,
        specialRequests
      } = req.body;

      // Validate booking date is not in the past
      const bookingDate = new Date(bookingDetails.date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (bookingDate < today) {
        return res.status(400).json({
          success: false,
          message: 'Cannot book for past dates'
        });
      }

      // Validate start time is before end time
      const [startHour, startMinute] = bookingDetails.startTime.split(':');
      const [endHour, endMinute] = bookingDetails.endTime.split(':');
      const startMinutes = parseInt(startHour) * 60 + parseInt(startMinute);
      const endMinutes = parseInt(endHour) * 60 + parseInt(endMinute);
      
      if (startMinutes >= endMinutes) {
        return res.status(400).json({
          success: false,
          message: 'End time must be after start time'
        });
      }

      // Check if court exists and belongs to facility
      const court = await Court.findById(courtId);
      if (!court || court.facilityId.toString() !== facilityId) {
        return res.status(400).json({
          success: false,
          message: 'Invalid court selection'
        });
      }

      // Check if court is available for the requested time
      const isAvailable = court.isAvailableAt(
        bookingDetails.date,
        bookingDetails.startTime,
        bookingDetails.endTime
      );

      if (!isAvailable) {
        return res.status(400).json({
          success: false,
          message: 'Court is not available for the selected time slot'
        });
      }

      // Check for booking conflicts
      const conflicts = await Booking.checkConflicts(
        courtId,
        bookingDate,
        bookingDetails.startTime,
        bookingDetails.endTime
      );

      if (conflicts.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Time slot is already booked'
        });
      }

      // Calculate pricing
      const totalPrice = court.getPriceForTimeSlot(
        bookingDetails.date,
        bookingDetails.startTime,
        bookingDetails.endTime
      );

      const duration = (endMinutes - startMinutes) / 60;

      // Create booking
      const booking = new Booking({
        userId: req.user._id,
        facilityId,
        courtId,
        bookingDetails: {
          ...bookingDetails,
          duration,
          sport: court.sport
        },
        pricing: {
          basePrice: totalPrice,
          totalAmount: totalPrice
        },
        customerInfo,
        specialRequests
      });

      await booking.save();

      // Populate the booking with related data
      await booking.populate([
        { path: 'facilityId', select: 'name location images' },
        { path: 'courtId', select: 'name sport specifications' }
      ]);

      res.status(201).json({
        success: true,
        message: 'Booking created successfully',
        data: { booking }
      });

    } catch (error) {
      console.error('Create booking error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create booking'
      });
    }
  }
);

/**
 * @route   GET /api/bookings/my-bookings
 * @desc    Get user's bookings
 * @access  Private
 */
router.get('/my-bookings', authenticate, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    
    const query = { userId: req.user._id };
    if (status) {
      query.status = status;
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const bookings = await Booking.find(query)
      .populate('facilityId', 'name location images')
      .populate('courtId', 'name sport')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Booking.countDocuments(query);
    
    res.status(200).json({
      success: true,
      data: {
        bookings,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / parseInt(limit)),
          totalItems: total,
          itemsPerPage: parseInt(limit)
        }
      }
    });
    
  } catch (error) {
    console.error('Get user bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch bookings'
    });
  }
});

/**
 * @route   GET /api/bookings/upcoming
 * @desc    Get user's upcoming bookings
 * @access  Private
 */
router.get('/upcoming', authenticate, async (req, res) => {
  try {
    const bookings = await Booking.findUpcoming(req.user._id);
    
    res.status(200).json({
      success: true,
      data: { bookings }
    });
    
  } catch (error) {
    console.error('Get upcoming bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch upcoming bookings'
    });
  }
});

/**
 * @route   GET /api/bookings/:id
 * @desc    Get booking by ID
 * @access  Private
 */
router.get('/:id', authenticate, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('facilityId', 'name location images contactInfo')
      .populate('courtId', 'name sport specifications')
      .populate('userId', 'name email phone');
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }
    
    // Check if user owns the booking or is facility owner/admin
    const facility = await Facility.findById(booking.facilityId._id);
    const canAccess = booking.userId._id.toString() === req.user._id.toString() ||
                     facility.ownerId.toString() === req.user._id.toString() ||
                     req.user.role === 'admin';
    
    if (!canAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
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
      message: 'Failed to fetch booking'
    });
  }
});

/**
 * @route   PUT /api/bookings/:id/cancel
 * @desc    Cancel a booking
 * @access  Private
 */
router.put('/:id/cancel',
  authenticate,
  [
    body('reason')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Cancellation reason cannot exceed 500 characters')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const booking = await Booking.findById(req.params.id);
      
      if (!booking) {
        return res.status(404).json({
          success: false,
          message: 'Booking not found'
        });
      }
      
      // Check if user owns the booking
      if (booking.userId.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only cancel your own bookings.'
        });
      }
      
      // Check if booking can be cancelled
      if (!booking.canBeCancelled()) {
        return res.status(400).json({
          success: false,
          message: 'This booking cannot be cancelled'
        });
      }
      
      // Calculate refund amount
      const refundAmount = booking.calculateRefund();
      
      // Update booking
      booking.status = 'cancelled';
      booking.cancellation = {
        reason: req.body.reason || 'Cancelled by user',
        cancelledBy: 'user',
        cancelledAt: new Date(),
        refundAmount,
        refundStatus: refundAmount > 0 ? 'pending' : 'processed'
      };
      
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
        message: 'Failed to cancel booking'
      });
    }
  }
);

/**
 * @route   GET /api/bookings/facility/:facilityId
 * @desc    Get bookings for a facility (facility owner)
 * @access  Private (Facility Owner or Admin)
 */
router.get('/facility/:facilityId',
  authenticate,
  async (req, res) => {
    try {
      const facility = await Facility.findById(req.params.facilityId);
      
      if (!facility) {
        return res.status(404).json({
          success: false,
          message: 'Facility not found'
        });
      }
      
      // Check if user owns the facility or is admin
      if (facility.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }
      
      const { status, date, page = 1, limit = 20 } = req.query;
      
      const query = { facilityId: req.params.facilityId };
      if (status) query.status = status;
      if (date) {
        const searchDate = new Date(date);
        query['bookingDetails.date'] = {
          $gte: searchDate,
          $lt: new Date(searchDate.getTime() + 24 * 60 * 60 * 1000)
        };
      }
      
      const skip = (parseInt(page) - 1) * parseInt(limit);
      
      const bookings = await Booking.find(query)
        .populate('userId', 'name email phone')
        .populate('courtId', 'name sport')
        .sort({ 'bookingDetails.date': -1, 'bookingDetails.startTime': 1 })
        .skip(skip)
        .limit(parseInt(limit));
      
      const total = await Booking.countDocuments(query);
      
      res.status(200).json({
        success: true,
        data: {
          bookings,
          pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(total / parseInt(limit)),
            totalItems: total,
            itemsPerPage: parseInt(limit)
          }
        }
      });
      
    } catch (error) {
      console.error('Get facility bookings error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch facility bookings'
      });
    }
  }
);

/**
 * @route   PUT /api/bookings/:id/check-in
 * @desc    Check in a booking
 * @access  Private (Facility Owner or Admin)
 */
router.put('/:id/check-in', authenticate, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('facilityId');
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }
    
    // Check if user can check in (facility owner or admin)
    if (booking.facilityId.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    await booking.checkIn(req.user._id);
    
    res.status(200).json({
      success: true,
      message: 'Customer checked in successfully',
      data: { booking }
    });
    
  } catch (error) {
    console.error('Check in error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check in'
    });
  }
});

/**
 * @route   PUT /api/bookings/:id/rating
 * @desc    Add rating and review to booking
 * @access  Private
 */
router.put('/:id/rating',
  authenticate,
  [
    body('score')
      .isInt({ min: 1, max: 5 })
      .withMessage('Rating score must be between 1 and 5'),
    body('review')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Review cannot exceed 1000 characters')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const booking = await Booking.findById(req.params.id);
      
      if (!booking) {
        return res.status(404).json({
          success: false,
          message: 'Booking not found'
        });
      }
      
      // Check if user owns the booking
      if (booking.userId.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }
      
      // Check if booking is completed
      if (booking.status !== 'completed') {
        return res.status(400).json({
          success: false,
          message: 'Can only rate completed bookings'
        });
      }
      
      await booking.addRating(req.body.score, req.body.review);
      
      // Update facility rating
      const facility = await Facility.findById(booking.facilityId);
      if (facility) {
        await facility.updateRating(req.body.score);
      }
      
      res.status(200).json({
        success: true,
        message: 'Rating added successfully',
        data: { booking }
      });
      
    } catch (error) {
      console.error('Add rating error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to add rating'
      });
    }
  }
);

export default router;
