import express from 'express';
import { body, query, validationResult } from 'express-validator';
import User from '../models/User.js';
import Facility from '../models/Facility.js';
import Court from '../models/Court.js';
import Booking from '../models/Booking.js';
import Review from '../models/Review.js';
import { authenticate, adminOnly } from '../middleware/auth.js';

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
 * @route   GET /api/admin/dashboard
 * @desc    Get admin dashboard statistics
 * @access  Private (Admin only)
 */
router.get('/dashboard', authenticate, adminOnly, async (req, res) => {
  try {
    // Get basic counts
    const [
      totalUsers,
      totalFacilityOwners,
      totalFacilities,
      totalCourts,
      totalBookings,
      totalRevenue
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      User.countDocuments({ role: 'facility_owner' }),
      Facility.countDocuments(),
      Court.countDocuments(),
      Booking.countDocuments(),
      Booking.aggregate([
        { $match: { paymentStatus: 'paid' } },
        { $group: { _id: null, total: { $sum: '$pricing.totalPrice' } } }
      ])
    ]);

    // Get pending approvals
    const pendingFacilities = await Facility.countDocuments({ status: 'pending' });
    const flaggedReviews = await Review.countDocuments({ status: 'flagged' });

    // User registration trends (last 30 days)
    const userTrends = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);
      
      const count = await User.countDocuments({
        createdAt: { $gte: date, $lt: nextDate }
      });
      
      userTrends.push({
        date: date.toISOString().split('T')[0],
        users: count
      });
    }

    // Booking trends (last 30 days)
    const bookingTrends = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);
      
      const [count, revenue] = await Promise.all([
        Booking.countDocuments({
          createdAt: { $gte: date, $lt: nextDate }
        }),
        Booking.aggregate([
          { 
            $match: { 
              createdAt: { $gte: date, $lt: nextDate },
              paymentStatus: 'paid'
            }
          },
          { $group: { _id: null, total: { $sum: '$pricing.totalPrice' } } }
        ])
      ]);
      
      bookingTrends.push({
        date: date.toISOString().split('T')[0],
        bookings: count,
        revenue: revenue[0]?.total || 0
      });
    }

    // Most active sports
    const sportStats = await Booking.aggregate([
      {
        $lookup: {
          from: 'courts',
          localField: 'courtId',
          foreignField: '_id',
          as: 'court'
        }
      },
      { $unwind: '$court' },
      {
        $group: {
          _id: '$court.sport',
          bookings: { $sum: 1 },
          revenue: { $sum: '$pricing.totalPrice' }
        }
      },
      { $sort: { bookings: -1 } },
      { $limit: 10 }
    ]);

    // Recent activities
    const recentUsers = await User.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('name email role createdAt');

    const recentBookings = await Booking.find()
      .populate('facilityId', 'name')
      .populate('userId', 'name')
      .sort({ createdAt: -1 })
      .limit(5)
      .select('facilityId userId status pricing.totalPrice createdAt');

    // Facility approval trends (last 30 days)
    const facilityTrends = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);
      
      const [approved, pending, rejected] = await Promise.all([
        Facility.countDocuments({
          approvedAt: { $gte: date, $lt: nextDate }
        }),
        Facility.countDocuments({
          createdAt: { $gte: date, $lt: nextDate },
          status: 'pending'
        }),
        Facility.countDocuments({
          createdAt: { $gte: date, $lt: nextDate },
          status: 'rejected'
        })
      ]);
      
      facilityTrends.push({
        date: date.toISOString().split('T')[0],
        approved,
        pending,
        rejected
      });
    }

    res.status(200).json({
      success: true,
      data: {
        overview: {
          totalUsers,
          totalFacilityOwners,
          totalFacilities,
          totalCourts,
          totalBookings,
          totalRevenue: totalRevenue[0]?.total || 0,
          pendingApprovals: pendingFacilities,
          flaggedReviews
        },
        charts: {
          userTrends,
          bookingTrends,
          facilityTrends,
          sportStats: sportStats.map(stat => ({
            sport: stat._id,
            bookings: stat.bookings,
            revenue: stat.revenue
          }))
        },
        recentActivity: {
          newUsers: recentUsers,
          recentBookings
        }
      }
    });

  } catch (error) {
    console.error('Get admin dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching admin dashboard data'
    });
  }
});

/**
 * @route   GET /api/admin/facilities/pending
 * @desc    Get pending facility approvals
 * @access  Private (Admin only)
 */
router.get('/facilities/pending', authenticate, adminOnly, [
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

    const facilities = await Facility.find({ status: 'pending' })
      .populate('ownerId', 'name email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Facility.countDocuments({ status: 'pending' });

    // Add additional data for each facility
    const facilitiesWithData = await Promise.all(
      facilities.map(async (facility) => {
        const courtCount = await Court.countDocuments({ facilityId: facility._id });
        return {
          ...facility.toObject(),
          courtCount
        };
      })
    );

    res.status(200).json({
      success: true,
      data: {
        facilities: facilitiesWithData,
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
    console.error('Get pending facilities error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching pending facilities'
    });
  }
});

/**
 * @route   PUT /api/admin/facilities/:id/approve
 * @desc    Approve a facility
 * @access  Private (Admin only)
 */
router.put('/facilities/:id/approve', authenticate, adminOnly, [
  body('comments')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Comments cannot exceed 500 characters')
], handleValidationErrors, async (req, res) => {
  try {
    const { comments } = req.body;

    const facility = await Facility.findById(req.params.id);
    if (!facility) {
      return res.status(404).json({
        success: false,
        message: 'Facility not found'
      });
    }

    if (facility.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Facility is not pending approval'
      });
    }

    facility.status = 'approved';
    facility.approvedAt = new Date();
    facility.approvedBy = req.user._id;
    if (comments) {
      facility.adminComments = comments;
    }

    await facility.save();

    // Populate for response
    await facility.populate('ownerId', 'name email');

    res.status(200).json({
      success: true,
      message: 'Facility approved successfully',
      data: { facility }
    });

  } catch (error) {
    console.error('Approve facility error:', error);
    res.status(500).json({
      success: false,
      message: 'Error approving facility'
    });
  }
});

/**
 * @route   PUT /api/admin/facilities/:id/reject
 * @desc    Reject a facility
 * @access  Private (Admin only)
 */
router.put('/facilities/:id/reject', authenticate, adminOnly, [
  body('reason')
    .trim()
    .notEmpty()
    .isLength({ min: 10, max: 500 })
    .withMessage('Rejection reason must be between 10 and 500 characters')
], handleValidationErrors, async (req, res) => {
  try {
    const { reason } = req.body;

    const facility = await Facility.findById(req.params.id);
    if (!facility) {
      return res.status(404).json({
        success: false,
        message: 'Facility not found'
      });
    }

    if (facility.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Facility is not pending approval'
      });
    }

    facility.status = 'rejected';
    facility.rejectionReason = reason;
    facility.approvedBy = req.user._id;

    await facility.save();

    // Populate for response
    await facility.populate('ownerId', 'name email');

    res.status(200).json({
      success: true,
      message: 'Facility rejected',
      data: { facility }
    });

  } catch (error) {
    console.error('Reject facility error:', error);
    res.status(500).json({
      success: false,
      message: 'Error rejecting facility'
    });
  }
});

/**
 * @route   GET /api/admin/users
 * @desc    Get all users with filters
 * @access  Private (Admin only)
 */
router.get('/users', authenticate, adminOnly, [
  query('role')
    .optional()
    .isIn(['user', 'facility_owner', 'admin'])
    .withMessage('Invalid role'),
  query('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be boolean'),
  query('search')
    .optional()
    .trim()
    .isLength({ min: 1 })
    .withMessage('Search term must not be empty'),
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
    const { role, isActive, search, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = {};
    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === 'true';
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(filter)
      .select('-password -refreshTokens -verificationToken -passwordResetToken')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await User.countDocuments(filter);

    // Add statistics for each user
    const usersWithStats = await Promise.all(
      users.map(async (user) => {
        const [bookingCount, facilityCount] = await Promise.all([
          Booking.countDocuments({ userId: user._id }),
          user.role === 'facility_owner' 
            ? Facility.countDocuments({ ownerId: user._id })
            : 0
        ]);

        return {
          ...user.toObject(),
          stats: {
            bookings: bookingCount,
            facilities: facilityCount
          }
        };
      })
    );

    res.status(200).json({
      success: true,
      data: {
        users: usersWithStats,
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
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching users'
    });
  }
});

/**
 * @route   PUT /api/admin/users/:id/toggle-status
 * @desc    Toggle user active status
 * @access  Private (Admin only)
 */
router.put('/users/:id/toggle-status', authenticate, adminOnly, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (user.role === 'admin') {
      return res.status(400).json({
        success: false,
        message: 'Cannot modify admin users'
      });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.status(200).json({
      success: true,
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          isActive: user.isActive
        }
      }
    });

  } catch (error) {
    console.error('Toggle user status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating user status'
    });
  }
});

/**
 * @route   GET /api/admin/reviews/flagged
 * @desc    Get flagged reviews
 * @access  Private (Admin only)
 */
router.get('/reviews/flagged', authenticate, adminOnly, [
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

    const reviews = await Review.find({ status: 'flagged' })
      .populate('userId', 'name email')
      .populate('facilityId', 'name')
      .populate('courtId', 'name sport')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Review.countDocuments({ status: 'flagged' });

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
    console.error('Get flagged reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching flagged reviews'
    });
  }
});

/**
 * @route   PUT /api/admin/reviews/:id/moderate
 * @desc    Moderate a review (approve/hide/delete)
 * @access  Private (Admin only)
 */
router.put('/reviews/:id/moderate', authenticate, adminOnly, [
  body('action')
    .isIn(['approve', 'hide', 'delete'])
    .withMessage('Action must be approve, hide, or delete'),
  body('moderatorNotes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Moderator notes cannot exceed 500 characters')
], handleValidationErrors, async (req, res) => {
  try {
    const { action, moderatorNotes } = req.body;

    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    // Update review based on action
    if (action === 'approve') {
      review.status = 'active';
    } else if (action === 'hide') {
      review.status = 'hidden';
    } else if (action === 'delete') {
      review.status = 'deleted';
    }

    if (moderatorNotes) {
      review.moderatorNotes = moderatorNotes;
    }

    await review.save();

    res.status(200).json({
      success: true,
      message: `Review ${action}d successfully`,
      data: { review }
    });

  } catch (error) {
    console.error('Moderate review error:', error);
    res.status(500).json({
      success: false,
      message: 'Error moderating review'
    });
  }
});

/**
 * @route   GET /api/admin/analytics
 * @desc    Get detailed analytics
 * @access  Private (Admin only)
 */
router.get('/analytics', authenticate, adminOnly, [
  query('period')
    .optional()
    .isIn(['7d', '30d', '90d', '1y'])
    .withMessage('Period must be 7d, 30d, 90d, or 1y')
], handleValidationErrors, async (req, res) => {
  try {
    const { period = '30d' } = req.query;
    
    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    
    switch (period) {
      case '7d':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(startDate.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(startDate.getDate() - 90);
        break;
      case '1y':
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
    }

    // Revenue analytics
    const revenueAnalytics = await Booking.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate },
          paymentStatus: 'paid'
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          revenue: { $sum: '$pricing.totalPrice' },
          bookings: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
    ]);

    // Top performing facilities
    const topFacilities = await Booking.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate },
          paymentStatus: 'paid'
        }
      },
      {
        $group: {
          _id: '$facilityId',
          revenue: { $sum: '$pricing.totalPrice' },
          bookings: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'facilities',
          localField: '_id',
          foreignField: '_id',
          as: 'facility'
        }
      },
      { $unwind: '$facility' },
      { $sort: { revenue: -1 } },
      { $limit: 10 },
      {
        $project: {
          facilityName: '$facility.name',
          revenue: 1,
          bookings: 1
        }
      }
    ]);

    // User growth
    const userGrowth = await User.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          newUsers: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
    ]);

    res.status(200).json({
      success: true,
      data: {
        period,
        dateRange: {
          start: startDate.toISOString(),
          end: endDate.toISOString()
        },
        analytics: {
          revenue: revenueAnalytics,
          topFacilities,
          userGrowth
        }
      }
    });

  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching analytics data'
    });
  }
});

export default router;
