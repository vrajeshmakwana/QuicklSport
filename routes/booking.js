import express from 'express';
import { body, validationResult } from 'express-validator';
import Booking from '../models/Booking.js';
import Court from '../models/Court.js';
import Facility from '../models/Facility.js';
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
 * @route   POST /api/bookings
 * @desc    Create a new booking
 * @access  Private
 */
router.post('/', authenticate, requireVerification, [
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
    .withMessage('Equipment rented must be an array'),
  body('specialRequests')
    .optional()
    .isString()
    .isLength({ max: 500 })
    .withMessage('Special requests cannot exceed 500 characters')
], handleValidationErrors, async (req, res) => {
  try {
    const {
      courtId,
      date,
      startTime,
      endTime,
      duration,
      playerDetails = {},
      equipmentRented = [],
      specialRequests,
      paymentMethod = 'online'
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

    // Validate facility is approved
    if (court.facilityId.status !== 'approved' || !court.facilityId.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Facility is not available for booking'
      });
    }

    // Validate booking date
    const bookingDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (bookingDate < today) {
      return res.status(400).json({
        success: false,
        message: 'Cannot book for past dates'
      });
    }

    // Check advance booking limit
    const maxAdvanceDays = court.bookingRules?.advanceBookingDays || 30;
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + maxAdvanceDays);

    if (bookingDate > maxDate) {
      return res.status(400).json({
        success: false,
        message: `Cannot book more than ${maxAdvanceDays} days in advance`
      });
    }

    // Validate duration limits
    const minDuration = court.bookingRules?.minBookingHours || 0.5;
    const maxDuration = court.bookingRules?.maxBookingHours || 8;

    if (duration < minDuration || duration > maxDuration) {
      return res.status(400).json({
        success: false,
        message: `Booking duration must be between ${minDuration} and ${maxDuration} hours`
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

    // Validate player capacity
    if (playerDetails.numberOfPlayers > court.capacity.players) {
      return res.status(400).json({
        success: false,
        message: `Court capacity is ${court.capacity.players} players`
      });
    }

    // Calculate pricing
    let basePrice = court.pricePerHour * duration;

    // Apply peak hour pricing
    const hour = parseInt(startTime.split(':')[0]);
    if (hour >= 18 && hour < 22) {
      basePrice *= 1.2; // 20% markup for peak hours
    }

    // Apply weekend pricing
    const dayOfWeek = bookingDate.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) { // Sunday or Saturday
      basePrice *= 1.15; // 15% markup for weekends
    }

    // Apply duration discounts
    if (duration >= 4) {
      basePrice *= 0.9; // 10% discount for 4+ hours
    } else if (duration >= 2) {
      basePrice *= 0.95; // 5% discount for 2+ hours
    }

    // Calculate equipment rental
    let equipmentTotal = 0;
    const equipmentDetails = equipmentRented.map(item => {
      // Validate equipment exists and is available
      const courtEquipment = court.equipment?.find(eq => 
        eq.name === item.name && eq.rentable && eq.available
      );
      
      if (!courtEquipment) {
        throw new Error(`Equipment "${item.name}" is not available`);
      }

      const total = item.quantity * (courtEquipment.price || item.pricePerUnit);
      equipmentTotal += total;
      
      return {
        name: item.name,
        quantity: item.quantity,
        pricePerUnit: courtEquipment.price || item.pricePerUnit,
        totalPrice: total
      };
    });

    // Calculate taxes and total
    const taxes = (basePrice + equipmentTotal) * 0.1; // 10% tax
    const totalPrice = basePrice + equipmentTotal + taxes;

    // Create booking
    const booking = new Booking({
      userId: req.user._id,
      facilityId: court.facilityId._id,
      courtId: court._id,
      date: bookingDate,
      startTime,
      endTime,
      duration,
      pricing: {
        basePrice: Math.round(basePrice * 100) / 100,
        equipmentRental: Math.round(equipmentTotal * 100) / 100,
        taxes: Math.round(taxes * 100) / 100,
        discount: 0,
        totalPrice: Math.round(totalPrice * 100) / 100
      },
      equipmentRented: equipmentDetails,
      playerDetails: {
        ...playerDetails,
        primaryContact: {
          name: req.user.name,
          phone: req.user.phone || playerDetails.phone,
          email: req.user.email
        },
        specialRequests
      },
      paymentDetails: {
        method: paymentMethod,
        transactionId: `TXN_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        paidAt: new Date()
      },
      status: 'confirmed',
      paymentStatus: 'paid'
    });

    await booking.save();

    // Populate the booking for response
    await booking.populate([
      { 
        path: 'facilityId', 
        select: 'name location contact images operatingHours policies' 
      },
      { 
        path: 'courtId', 
        select: 'name sport surface features pricePerHour' 
      },
      { 
        path: 'userId', 
        select: 'name email phone' 
      }
    ]);

    // Send confirmation email
    try {
      await sendBookingConfirmation(req.user.email, req.user.name, {
        id: booking._id,
        facilityName: court.facilityId.name,
        courtName: court.name,
        date: bookingDate.toLocaleDateString(),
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
    
    if (error.message.includes('Equipment')) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error creating booking'
    });
  }
});

/**
 * @route   GET /api/bookings/:id
 * @desc    Get booking details
 * @access  Private
 */
router.get('/:id', authenticate, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate([
        { 
          path: 'facilityId', 
          select: 'name images location contact operatingHours policies amenities' 
        },
        { 
          path: 'courtId', 
          select: 'name sport surface features pricePerHour dimensions capacity' 
        },
        { 
          path: 'userId', 
          select: 'name email phone avatar' 
        }
      ]);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check if user can access this booking
    const canAccess = (
      booking.userId._id.toString() === req.user._id.toString() ||
      req.user.role === 'admin' ||
      (req.user.role === 'facility_owner' && 
       booking.facilityId.ownerId?.toString() === req.user._id.toString())
    );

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
      message: 'Error fetching booking details'
    });
  }
});

/**
 * @route   PUT /api/bookings/:id/cancel
 * @desc    Cancel a booking
 * @access  Private
 */
router.put('/:id/cancel', authenticate, [
  body('reason')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Cancellation reason cannot exceed 500 characters')
], handleValidationErrors, async (req, res) => {
  try {
    const { reason } = req.body;

    const booking = await Booking.findById(req.params.id)
      .populate('facilityId', 'name policies')
      .populate('courtId', 'name');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check if user can cancel this booking
    const canCancel = (
      booking.userId.toString() === req.user._id.toString() ||
      req.user.role === 'admin' ||
      (req.user.role === 'facility_owner' && 
       booking.facilityId.ownerId?.toString() === req.user._id.toString())
    );

    if (!canCancel) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Check if booking can be cancelled
    if (!booking.canBeCancelled()) {
      return res.status(400).json({
        success: false,
        message: 'Booking cannot be cancelled (too close to booking time or already completed/cancelled)'
      });
    }

    // Calculate refund amount
    const refundAmount = booking.calculateRefund();

    // Update booking status
    booking.status = 'cancelled';
    booking.cancellation = {
      cancelledAt: new Date(),
      cancelledBy: req.user._id,
      reason: reason || 'Cancelled by user',
      refundAmount
    };

    // Update payment status based on refund
    if (refundAmount > 0) {
      if (refundAmount >= booking.pricing.totalPrice) {
        booking.paymentStatus = 'refunded';
      } else {
        booking.paymentStatus = 'partial_refund';
      }
    }

    await booking.save();

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: {
        booking,
        refund: {
          amount: refundAmount,
          percentage: Math.round((refundAmount / booking.pricing.totalPrice) * 100),
          processingTime: '3-5 business days'
        }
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
 * @route   PUT /api/bookings/:id/checkin
 * @desc    Check in to a booking
 * @access  Private
 */
router.put('/:id/checkin', authenticate, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check if user can check in
    const canCheckIn = (
      booking.userId.toString() === req.user._id.toString() ||
      req.user.role === 'admin' ||
      (req.user.role === 'facility_owner' && 
       booking.facilityId.ownerId?.toString() === req.user._id.toString())
    );

    if (!canCheckIn) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Validate booking status
    if (booking.status !== 'confirmed') {
      return res.status(400).json({
        success: false,
        message: 'Booking must be confirmed to check in'
      });
    }

    // Check if already checked in
    if (booking.checkIn.checkedInAt) {
      return res.status(400).json({
        success: false,
        message: 'Already checked in'
      });
    }

    // Validate check-in time (can check in up to 15 minutes before booking time)
    const now = new Date();
    const bookingDateTime = new Date(booking.date);
    const [hours, minutes] = booking.startTime.split(':');
    bookingDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    
    const checkInWindow = new Date(bookingDateTime.getTime() - 15 * 60 * 1000); // 15 minutes before
    const checkInDeadline = new Date(bookingDateTime.getTime() + 30 * 60 * 1000); // 30 minutes after

    if (now < checkInWindow) {
      return res.status(400).json({
        success: false,
        message: 'Check-in is not available yet (available 15 minutes before booking time)'
      });
    }

    if (now > checkInDeadline) {
      // Mark as no-show
      booking.status = 'no_show';
      await booking.save();
      
      return res.status(400).json({
        success: false,
        message: 'Check-in time has expired. Booking marked as no-show.'
      });
    }

    // Perform check-in
    booking.checkIn = {
      checkedInAt: now,
      checkedInBy: req.user._id
    };
    booking.status = 'ongoing';

    await booking.save();

    res.status(200).json({
      success: true,
      message: 'Checked in successfully',
      data: { 
        booking,
        checkInTime: now
      }
    });

  } catch (error) {
    console.error('Check-in error:', error);
    res.status(500).json({
      success: false,
      message: 'Error during check-in'
    });
  }
});

/**
 * @route   PUT /api/bookings/:id/checkout
 * @desc    Check out from a booking
 * @access  Private
 */
router.put('/:id/checkout', authenticate, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check if user can check out
    const canCheckOut = (
      booking.userId.toString() === req.user._id.toString() ||
      req.user.role === 'admin' ||
      (req.user.role === 'facility_owner' && 
       booking.facilityId.ownerId?.toString() === req.user._id.toString())
    );

    if (!canCheckOut) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Validate booking status
    if (booking.status !== 'ongoing') {
      return res.status(400).json({
        success: false,
        message: 'Must be checked in to check out'
      });
    }

    // Check if already checked out
    if (booking.checkOut.checkedOutAt) {
      return res.status(400).json({
        success: false,
        message: 'Already checked out'
      });
    }

    // Perform check-out
    const now = new Date();
    booking.checkOut = {
      checkedOutAt: now,
      checkedOutBy: req.user._id
    };
    booking.status = 'completed';

    await booking.save();

    res.status(200).json({
      success: true,
      message: 'Checked out successfully',
      data: { 
        booking,
        checkOutTime: now,
        duration: booking.checkIn.checkedInAt ? 
          Math.round((now - booking.checkIn.checkedInAt) / (1000 * 60)) : null // Duration in minutes
      }
    });

  } catch (error) {
    console.error('Check-out error:', error);
    res.status(500).json({
      success: false,
      message: 'Error during check-out'
    });
  }
});

export default router;
