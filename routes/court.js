import express from 'express';
import { query, validationResult } from 'express-validator';
import Court from '../models/Court.js';
import Booking from '../models/Booking.js';
import TimeSlot from '../models/TimeSlot.js';
import { optionalAuth } from '../middleware/auth.js';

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
 * @route   GET /api/courts/:id
 * @desc    Get court details
 * @access  Public
 */
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const court = await Court.findOne({
      _id: req.params.id,
      isActive: true
    })
      .populate('facilityId', 'name location contact operatingHours amenities images')
      .select('-__v');

    if (!court) {
      return res.status(404).json({
        success: false,
        message: 'Court not found'
      });
    }

    // Get court statistics
    const stats = await Promise.all([
      Booking.countDocuments({
        courtId: court._id,
        status: { $in: ['confirmed', 'completed'] }
      }),
      Booking.aggregate([
        {
          $match: {
            courtId: court._id,
            status: { $in: ['confirmed', 'completed'] }
          }
        },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$pricing.totalPrice' },
            averageBookingValue: { $avg: '$pricing.totalPrice' }
          }
        }
      ])
    ]);

    const courtStats = {
      totalBookings: stats[0],
      revenue: stats[1][0] || { totalRevenue: 0, averageBookingValue: 0 }
    };

    res.status(200).json({
      success: true,
      data: {
        court,
        stats: courtStats
      }
    });

  } catch (error) {
    console.error('Get court error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching court details'
    });
  }
});

/**
 * @route   GET /api/courts/:id/availability
 * @desc    Get court availability for date range
 * @access  Public
 */
router.get('/:id/availability', optionalAuth, [
  query('startDate')
    .isISO8601()
    .withMessage('Start date must be in ISO format'),
  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be in ISO format'),
  query('days')
    .optional()
    .isInt({ min: 1, max: 30 })
    .withMessage('Days must be between 1 and 30')
], handleValidationErrors, async (req, res) => {
  try {
    const { startDate, endDate, days = 7 } = req.query;
    
    const court = await Court.findOne({
      _id: req.params.id,
      isActive: true
    });

    if (!court) {
      return res.status(404).json({
        success: false,
        message: 'Court not found'
      });
    }

    // Calculate end date if not provided
    const start = new Date(startDate);
    const end = endDate ? new Date(endDate) : new Date(start.getTime() + (days * 24 * 60 * 60 * 1000));

    // Validate date range
    if (end <= start) {
      return res.status(400).json({
        success: false,
        message: 'End date must be after start date'
      });
    }

    const maxDays = 30;
    const daysDiff = Math.ceil((end - start) / (24 * 60 * 60 * 1000));
    if (daysDiff > maxDays) {
      return res.status(400).json({
        success: false,
        message: `Date range cannot exceed ${maxDays} days`
      });
    }

    // Get availability for each day
    const availability = [];
    const currentDate = new Date(start);

    while (currentDate <= end) {
      const dateString = currentDate.toISOString().split('T')[0];
      const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][currentDate.getDay()];
      
      // Check if court is open on this day
      const operatingHours = court.operatingHours[dayOfWeek];
      
      if (operatingHours.closed) {
        availability.push({
          date: dateString,
          dayOfWeek,
          available: false,
          reason: 'Closed',
          slots: []
        });
      } else {
        // Get available slots for this date
        const slots = await court.getAvailableSlots(dateString);
        const availableSlots = slots.filter(slot => slot.available);
        
        availability.push({
          date: dateString,
          dayOfWeek,
          available: availableSlots.length > 0,
          totalSlots: slots.length,
          availableSlots: availableSlots.length,
          operatingHours: {
            open: operatingHours.open,
            close: operatingHours.close
          },
          slots: slots
        });
      }

      currentDate.setDate(currentDate.getDate() + 1);
    }

    res.status(200).json({
      success: true,
      data: {
        court: {
          id: court._id,
          name: court.name,
          sport: court.sport,
          pricePerHour: court.pricePerHour
        },
        dateRange: {
          startDate: start.toISOString().split('T')[0],
          endDate: end.toISOString().split('T')[0],
          totalDays: availability.length
        },
        availability
      }
    });

  } catch (error) {
    console.error('Get court availability error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching court availability'
    });
  }
});

/**
 * @route   GET /api/courts/:id/timeslots
 * @desc    Get available time slots for specific date
 * @access  Public
 */
router.get('/:id/timeslots', optionalAuth, [
  query('date')
    .isISO8601()
    .withMessage('Date must be in ISO format'),
  query('duration')
    .optional()
    .isFloat({ min: 0.5, max: 8 })
    .withMessage('Duration must be between 0.5 and 8 hours')
], handleValidationErrors, async (req, res) => {
  try {
    const { date, duration = 1 } = req.query;

    const court = await Court.findOne({
      _id: req.params.id,
      isActive: true
    });

    if (!court) {
      return res.status(404).json({
        success: false,
        message: 'Court not found'
      });
    }

    // Validate date is not in the past
    const selectedDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
      return res.status(400).json({
        success: false,
        message: 'Cannot book for past dates'
      });
    }

    // Check if date is within advance booking limit
    const maxAdvanceDays = court.bookingRules?.advanceBookingDays || 30;
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + maxAdvanceDays);

    if (selectedDate > maxDate) {
      return res.status(400).json({
        success: false,
        message: `Cannot book more than ${maxAdvanceDays} days in advance`
      });
    }

    // Get day of week and operating hours
    const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][selectedDate.getDay()];
    const operatingHours = court.operatingHours[dayOfWeek];

    if (operatingHours.closed) {
      return res.status(200).json({
        success: true,
        data: {
          court: {
            id: court._id,
            name: court.name,
            sport: court.sport,
            pricePerHour: court.pricePerHour
          },
          date,
          dayOfWeek,
          available: false,
          reason: 'Court is closed on this day',
          timeSlots: []
        }
      });
    }

    // Generate time slots based on duration
    const slots = [];
    const startHour = parseInt(operatingHours.open.split(':')[0]);
    const endHour = parseInt(operatingHours.close.split(':')[0]);
    const slotDuration = parseFloat(duration);

    for (let hour = startHour; hour + slotDuration <= endHour; hour += slotDuration) {
      const startTime = `${hour.toString().padStart(2, '0')}:00`;
      const endTime = `${(hour + slotDuration).toString().padStart(2, '0')}:00`;
      
      // Check if this time slot is available
      const isAvailable = await court.isAvailableAt(date, startTime, endTime);
      
      // Calculate price (considering peak hours, etc.)
      let price = court.pricePerHour * slotDuration;
      
      // Peak hour pricing (6 PM - 10 PM)
      if (hour >= 18 && hour < 22) {
        price *= 1.2; // 20% markup for peak hours
      }

      slots.push({
        startTime,
        endTime,
        duration: slotDuration,
        available: isAvailable,
        price: Math.round(price * 100) / 100,
        isPeakHour: hour >= 18 && hour < 22
      });
    }

    // Get existing bookings for this date to show context
    const existingBookings = await Booking.find({
      courtId: court._id,
      date: selectedDate,
      status: { $in: ['confirmed', 'ongoing'] }
    }).select('startTime endTime userId');

    res.status(200).json({
      success: true,
      data: {
        court: {
          id: court._id,
          name: court.name,
          sport: court.sport,
          pricePerHour: court.pricePerHour,
          bookingRules: court.bookingRules
        },
        date,
        dayOfWeek,
        operatingHours,
        requestedDuration: slotDuration,
        available: slots.some(slot => slot.available),
        totalSlots: slots.length,
        availableSlots: slots.filter(slot => slot.available).length,
        timeSlots: slots,
        existingBookings: existingBookings.length
      }
    });

  } catch (error) {
    console.error('Get court timeslots error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching court time slots'
    });
  }
});

/**
 * @route   GET /api/courts/:id/pricing
 * @desc    Get court pricing information
 * @access  Public
 */
router.get('/:id/pricing', optionalAuth, [
  query('date')
    .optional()
    .isISO8601()
    .withMessage('Date must be in ISO format'),
  query('duration')
    .optional()
    .isFloat({ min: 0.5, max: 8 })
    .withMessage('Duration must be between 0.5 and 8 hours')
], handleValidationErrors, async (req, res) => {
  try {
    const { date, duration = 1 } = req.query;

    const court = await Court.findOne({
      _id: req.params.id,
      isActive: true
    }).select('name sport pricePerHour pricePerDay bookingRules equipment');

    if (!court) {
      return res.status(404).json({
        success: false,
        message: 'Court not found'
      });
    }

    // Base pricing
    const basePrice = court.pricePerHour * parseFloat(duration);
    let finalPrice = basePrice;

    // Date-specific pricing adjustments
    if (date) {
      const selectedDate = new Date(date);
      const hour = selectedDate.getHours();
      
      // Peak hour pricing
      if (hour >= 18 && hour < 22) {
        finalPrice *= 1.2; // 20% markup for peak hours
      }
      
      // Weekend pricing
      const dayOfWeek = selectedDate.getDay();
      if (dayOfWeek === 0 || dayOfWeek === 6) { // Sunday or Saturday
        finalPrice *= 1.15; // 15% markup for weekends
      }
    }

    // Equipment rental options
    const equipment = court.equipment?.filter(item => item.rentable) || [];

    // Pricing tiers
    const pricingTiers = [
      {
        duration: 1,
        price: court.pricePerHour,
        label: 'Hourly Rate'
      },
      {
        duration: 2,
        price: court.pricePerHour * 2 * 0.95, // 5% discount for 2+ hours
        label: '2+ Hours (5% off)'
      },
      {
        duration: 4,
        price: court.pricePerHour * 4 * 0.9, // 10% discount for 4+ hours
        label: '4+ Hours (10% off)'
      }
    ];

    if (court.pricePerDay) {
      pricingTiers.push({
        duration: 8,
        price: court.pricePerDay,
        label: 'Full Day Rate'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        court: {
          id: court._id,
          name: court.name,
          sport: court.sport
        },
        basePrice: Math.round(basePrice * 100) / 100,
        finalPrice: Math.round(finalPrice * 100) / 100,
        duration: parseFloat(duration),
        pricingTiers,
        equipment,
        bookingRules: court.bookingRules,
        taxes: {
          rate: 0.1, // 10% tax
          amount: Math.round(finalPrice * 0.1 * 100) / 100
        },
        total: Math.round((finalPrice * 1.1) * 100) / 100 // Including 10% tax
      }
    });

  } catch (error) {
    console.error('Get court pricing error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching court pricing'
    });
  }
});

export default router;
