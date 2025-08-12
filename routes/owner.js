import express from 'express';
import { body, query, validationResult } from 'express-validator';
import Facility from '../models/Facility.js';
import Court from '../models/Court.js';
import Booking from '../models/Booking.js';
import Review from '../models/Review.js';
import { authenticate, ownerOrAdmin, ownerAccess } from '../middleware/auth.js';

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
 * @route   GET /api/owner/dashboard
 * @desc    Get owner dashboard statistics
 * @access  Private (Owner/Admin)
 */
router.get('/dashboard', authenticate, ownerOrAdmin, [
  query('period')
    .optional()
    .isIn(['week', 'month', 'quarter', 'year'])
    .withMessage('Invalid period specified')
],
  try {
    const { user } = req;
    const isAdmin = user.role === 'admin';
    
    // Build filter based on user role
    const facilityFilter = isAdmin ? {} : { ownerId: user._id };
    
    // Get basic statistics
    const [facilities, courts, bookings, reviews] = await Promise.all([
      Facility.find(facilityFilter),
      Court.find({ 
        facilityId: { $in: isAdmin ? 
          await Facility.distinct('_id') : 
          await Facility.distinct('_id', facilityFilter) 
        } 
      }),
      Booking.find({ 
        facilityId: { $in: isAdmin ? 
          await Facility.distinct('_id') : 
          await Facility.distinct('_id', facilityFilter) 
        } 
      }),
      Review.find({ 
        facilityId: { $in: isAdmin ? 
          await Facility.distinct('_id') : 
          await Facility.distinct('_id', facilityFilter) 
        } 
      })
    ]);

    // Calculate revenue
    const totalRevenue = bookings
      .filter(booking => booking.paymentStatus === 'paid')
      .reduce((sum, booking) => sum + booking.pricing.totalPrice, 0);

    // Calculate this month's revenue
    const thisMonth = new Date();
    thisMonth.setDate(1);
    thisMonth.setHours(0, 0, 0, 0);
    
    const thisMonthRevenue = bookings
      .filter(booking => 
        booking.paymentStatus === 'paid' && 
        new Date(booking.createdAt) >= thisMonth
      )
      .reduce((sum, booking) => sum + booking.pricing.totalPrice, 0);

    // Get booking trends (last 7 days)
    const bookingTrends = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);
      
      const dayBookings = bookings.filter(booking => {
        const bookingDate = new Date(booking.createdAt);
        return bookingDate >= date && bookingDate < nextDate;
      });
      
      bookingTrends.push({
        date: date.toISOString().split('T')[0],
        bookings: dayBookings.length,
        revenue: dayBookings
          .filter(b => b.paymentStatus === 'paid')
          .reduce((sum, b) => sum + b.pricing.totalPrice, 0)
      });
    }

    // Calculate occupancy rate
    const today = new Date();
    const totalSlots = courts.length * 12; // Assuming 12 hours per day
    const bookedSlots = bookings.filter(booking => {
      const bookingDate = new Date(booking.date);
      return bookingDate.toDateString() === today.toDateString() &&
             booking.status === 'confirmed';
    }).length;
    
    const occupancyRate = totalSlots > 0 ? (bookedSlots / totalSlots) * 100 : 0;

    // Get upcoming bookings
    const upcomingBookings = await Booking.find({
      facilityId: { $in: facilities.map(f => f._id) },
      date: { $gte: today },
      status: { $in: ['confirmed', 'ongoing'] }
    })
      .populate('facilityId', 'name')
      .populate('courtId', 'name sport')
      .populate('userId', 'name email phone')
      .sort({ date: 1, startTime: 1 })
      .limit(10);

    // Calculate average rating
    const averageRating = reviews.length > 0 ? 
      reviews.reduce((sum, review) => sum + review.rating.overall, 0) / reviews.length : 0;

    // Get popular sports
    const sportBookings = {};
    bookings.forEach(booking => {
      const court = courts.find(c => c._id.toString() === booking.courtId.toString());
      if (court) {
        sportBookings[court.sport] = (sportBookings[court.sport] || 0) + 1;
      }
    });

    const popularSports = Object.entries(sportBookings)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([sport, count]) => ({ sport, bookings: count }));

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalFacilities: facilities.length,
          totalCourts: courts.length,
          totalBookings: bookings.length,
          totalRevenue: Math.round(totalRevenue * 100) / 100,
          thisMonthRevenue: Math.round(thisMonthRevenue * 100) / 100,
          averageRating: Math.round(averageRating * 10) / 10,
          occupancyRate: Math.round(occupancyRate * 10) / 10,
          activeBookings: bookings.filter(b => b.status === 'confirmed').length
        },
        charts: {
          bookingTrends,
          popularSports,
          facilityStatus: {
            approved: facilities.filter(f => f.status === 'approved').length,
            pending: facilities.filter(f => f.status === 'pending').length,
            rejected: facilities.filter(f => f.status === 'rejected').length
          }
        },
        recentActivity: {
          upcomingBookings: upcomingBookings.slice(0, 5),
          recentReviews: reviews
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 3)
        }
      }
    });

  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard data'
    });
  }
});

/**
 * @route   GET /api/owner/facilities
 * @desc    Get owner's facilities
 * @access  Private (Owner/Admin)
 */
router.get('/facilities', authenticate, ownerOrAdmin, [
  query('status')
    .optional()
    .isIn(['pending', 'approved', 'rejected', 'suspended'])
    .withMessage('Invalid status'),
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
    const { status, page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = req.user.role === 'admin' ? {} : { ownerId: req.user._id };
    if (status) filter.status = status;

    const facilities = await Facility.find(filter)
      .populate('courts')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Facility.countDocuments(filter);

    // Get additional stats for each facility
    const facilitiesWithStats = await Promise.all(
      facilities.map(async (facility) => {
        const [courtCount, bookingCount, reviewCount, revenue] = await Promise.all([
          Court.countDocuments({ facilityId: facility._id }),
          Booking.countDocuments({ facilityId: facility._id }),
          Review.countDocuments({ facilityId: facility._id }),
          Booking.aggregate([
            { $match: { facilityId: facility._id, paymentStatus: 'paid' } },
            { $group: { _id: null, total: { $sum: '$pricing.totalPrice' } } }
          ])
        ]);

        return {
          ...facility.toObject(),
          stats: {
            courts: courtCount,
            bookings: bookingCount,
            reviews: reviewCount,
            revenue: revenue[0]?.total || 0
          }
        };
      })
    );

    res.status(200).json({
      success: true,
      data: {
        facilities: facilitiesWithStats,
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
    console.error('Get facilities error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching facilities'
    });
  }
});

/**
 * @route   POST /api/owner/facilities
 * @desc    Create a new facility
 * @access  Private (Owner/Admin)
 */
router.post('/facilities', authenticate, ownerOrAdmin, [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('description')
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Description must be between 10 and 1000 characters'),
  body('location.address')
    .trim()
    .notEmpty()
    .withMessage('Address is required'),
  body('location.city')
    .trim()
    .notEmpty()
    .withMessage('City is required'),
  body('location.state')
    .trim()
    .notEmpty()
    .withMessage('State is required'),
  body('location.zipCode')
    .trim()
    .notEmpty()
    .withMessage('Zip code is required'),
  body('sports')
    .isArray({ min: 1 })
    .withMessage('At least one sport is required'),
  body('sports.*')
    .isIn(['Basketball', 'Tennis', 'Badminton', 'Volleyball', 'Futsal', 'Squash', 'Cricket', 'Soccer', 'Table Tennis', 'Swimming'])
    .withMessage('Invalid sport type'),
  body('contact.phone')
    .matches(/^\+?[\d\s-()]+$/)
    .withMessage('Valid phone number is required'),
  body('contact.email')
    .isEmail()
    .withMessage('Valid email is required')
], handleValidationErrors, async (req, res) => {
  try {
    const {
      name,
      description,
      images = [],
      location,
      sports,
      amenities = [],
      priceRange,
      contact,
      operatingHours,
      features = {},
      policies = {}
    } = req.body;

    // Create facility
    const facility = new Facility({
      name,
      description,
      images,
      location,
      ownerId: req.user._id,
      sports,
      amenities,
      priceRange,
      contact,
      operatingHours: operatingHours || {
        monday: { open: '08:00', close: '22:00', closed: false },
        tuesday: { open: '08:00', close: '22:00', closed: false },
        wednesday: { open: '08:00', close: '22:00', closed: false },
        thursday: { open: '08:00', close: '22:00', closed: false },
        friday: { open: '08:00', close: '22:00', closed: false },
        saturday: { open: '08:00', close: '22:00', closed: false },
        sunday: { open: '08:00', close: '22:00', closed: false }
      },
      features,
      policies: {
        cancellationPolicy: policies.cancellationPolicy || 'Cancellation allowed up to 24 hours before booking time',
        rules: policies.rules || [],
        advanceBookingDays: policies.advanceBookingDays || 30
      },
      status: req.user.role === 'admin' ? 'approved' : 'pending'
    });

    await facility.save();

    res.status(201).json({
      success: true,
      message: 'Facility created successfully',
      data: { facility }
    });

  } catch (error) {
    console.error('Create facility error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating facility'
    });
  }
});

/**
 * @route   PUT /api/owner/facilities/:id
 * @desc    Update facility
 * @access  Private (Owner/Admin)
 */
router.put('/facilities/:id', authenticate, ownerOrAdmin, ownerAccess, [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Description must be between 10 and 1000 characters')
], handleValidationErrors, async (req, res) => {
  try {
    const updates = req.body;
    
    // Remove fields that shouldn't be updated directly
    delete updates.ownerId;
    delete updates.status;
    delete updates.rating;
    delete updates.approvedAt;
    delete updates.approvedBy;

    const facility = await Facility.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    if (!facility) {
      return res.status(404).json({
        success: false,
        message: 'Facility not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Facility updated successfully',
      data: { facility }
    });

  } catch (error) {
    console.error('Update facility error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating facility'
    });
  }
});

/**
 * @route   GET /api/owner/facilities/:id/courts
 * @desc    Get facility courts
 * @access  Private (Owner/Admin)
 */
router.get('/facilities/:id/courts', authenticate, ownerOrAdmin, ownerAccess, async (req, res) => {
  try {
    const courts = await Court.find({ facilityId: req.params.id })
      .sort({ createdAt: -1 });

    // Get statistics for each court
    const courtsWithStats = await Promise.all(
      courts.map(async (court) => {
        const [bookingCount, revenue, todayBookings] = await Promise.all([
          Booking.countDocuments({ courtId: court._id }),
          Booking.aggregate([
            { $match: { courtId: court._id, paymentStatus: 'paid' } },
            { $group: { _id: null, total: { $sum: '$pricing.totalPrice' } } }
          ]),
          Booking.countDocuments({
            courtId: court._id,
            date: {
              $gte: new Date(new Date().setHours(0, 0, 0, 0)),
              $lt: new Date(new Date().setHours(23, 59, 59, 999))
            },
            status: { $in: ['confirmed', 'ongoing'] }
          })
        ]);

        return {
          ...court.toObject(),
          stats: {
            totalBookings: bookingCount,
            revenue: revenue[0]?.total || 0,
            todayBookings
          }
        };
      })
    );

    res.status(200).json({
      success: true,
      data: { courts: courtsWithStats }
    });

  } catch (error) {
    console.error('Get facility courts error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching facility courts'
    });
  }
});

/**
 * @route   POST /api/owner/facilities/:id/courts
 * @desc    Add court to facility
 * @access  Private (Owner/Admin)
 */
router.post('/facilities/:id/courts', authenticate, ownerOrAdmin, ownerAccess, [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('sport')
    .isIn(['Basketball', 'Tennis', 'Badminton', 'Volleyball', 'Futsal', 'Squash', 'Cricket', 'Soccer', 'Table Tennis', 'Swimming'])
    .withMessage('Invalid sport type'),
  body('surface')
    .isIn(['Hardcourt', 'Clay', 'Grass', 'Synthetic', 'Wooden', 'Concrete', 'Rubber', 'Turf'])
    .withMessage('Invalid surface type'),
  body('pricePerHour')
    .isFloat({ min: 0 })
    .withMessage('Price per hour must be positive'),
  body('capacity.players')
    .isInt({ min: 1 })
    .withMessage('Player capacity must be at least 1')
], handleValidationErrors, async (req, res) => {
  try {
    const {
      name,
      sport,
      description,
      images = [],
      dimensions,
      surface,
      pricePerHour,
      pricePerDay,
      capacity,
      equipment = [],
      features = {},
      operatingHours,
      bookingRules = {}
    } = req.body;

    // Verify facility exists and user owns it
    const facility = await Facility.findById(req.params.id);
    if (!facility) {
      return res.status(404).json({
        success: false,
        message: 'Facility not found'
      });
    }

    // Create court
    const court = new Court({
      facilityId: req.params.id,
      name,
      sport,
      description,
      images,
      dimensions,
      surface,
      pricePerHour,
      pricePerDay,
      capacity,
      equipment,
      features,
      operatingHours: operatingHours || facility.operatingHours,
      bookingRules: {
        minBookingHours: bookingRules.minBookingHours || 1,
        maxBookingHours: bookingRules.maxBookingHours || 8,
        advanceBookingDays: bookingRules.advanceBookingDays || 30,
        cancellationHours: bookingRules.cancellationHours || 24
      }
    });

    await court.save();

    res.status(201).json({
      success: true,
      message: 'Court created successfully',
      data: { court }
    });

  } catch (error) {
    console.error('Create court error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating court'
    });
  }
});

/**
 * @route   PUT /api/owner/courts/:id
 * @desc    Update court
 * @access  Private (Owner/Admin)
 */
router.put('/courts/:id', authenticate, ownerOrAdmin, async (req, res) => {
  try {
    const court = await Court.findById(req.params.id).populate('facilityId');
    
    if (!court) {
      return res.status(404).json({
        success: false,
        message: 'Court not found'
      });
    }

    // Check ownership
    if (req.user.role !== 'admin' && 
        court.facilityId.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const updates = req.body;
    
    // Remove fields that shouldn't be updated
    delete updates.facilityId;
    delete updates.rating;

    Object.assign(court, updates);
    await court.save();

    res.status(200).json({
      success: true,
      message: 'Court updated successfully',
      data: { court }
    });

  } catch (error) {
    console.error('Update court error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating court'
    });
  }
});

/**
 * @route   GET /api/owner/bookings
 * @desc    Get facility bookings
 * @access  Private (Owner/Admin)
 */
router.get('/bookings', authenticate, ownerOrAdmin, [
  query('status')
    .optional()
    .isIn(['pending', 'confirmed', 'ongoing', 'completed', 'cancelled', 'no_show'])
    .withMessage('Invalid status'),
  query('facilityId')
    .optional()
    .isMongoId()
    .withMessage('Invalid facility ID'),
  query('date')
    .optional()
    .isISO8601()
    .withMessage('Invalid date format'),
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
    const { status, facilityId, date, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    // Build facility filter based on user role
    let facilityFilter = {};
    if (req.user.role !== 'admin') {
      facilityFilter = { ownerId: req.user._id };
    }
    if (facilityId) {
      facilityFilter._id = facilityId;
    }

    // Get facilities the user can access
    const userFacilities = await Facility.find(facilityFilter).select('_id');
    const facilityIds = userFacilities.map(f => f._id);

    // Build booking filter
    const bookingFilter = { facilityId: { $in: facilityIds } };
    if (status) bookingFilter.status = status;
    if (date) {
      const searchDate = new Date(date);
      bookingFilter.date = {
        $gte: new Date(searchDate.setHours(0, 0, 0, 0)),
        $lt: new Date(searchDate.setHours(23, 59, 59, 999))
      };
    }

    const bookings = await Booking.find(bookingFilter)
      .populate('facilityId', 'name location')
      .populate('courtId', 'name sport')
      .populate('userId', 'name email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Booking.countDocuments(bookingFilter);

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

export default router;
