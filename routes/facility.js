import express from 'express';
import { query, validationResult } from 'express-validator';
import Facility from '../models/Facility.js';
import Court from '../models/Court.js';
import Review from '../models/Review.js';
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
 * @route   GET /api/facilities
 * @desc    Get list of facilities with search and filters
 * @access  Public
 */
router.get('/', optionalAuth, [
  query('search')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 1 })
    .withMessage('Search term must not be empty'),
  query('sport')
    .optional()
    .isIn(['Basketball', 'Tennis', 'Badminton', 'Volleyball', 'Futsal', 'Squash', 'Cricket', 'Soccer', 'Table Tennis', 'Swimming'])
    .withMessage('Invalid sport type'),
  query('city')
    .optional()
    .trim()
    .isString()
    .withMessage('City must be a string'),
  query('minPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Minimum price must be a positive number'),
  query('maxPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Maximum price must be a positive number'),
  query('rating')
    .optional()
    .isFloat({ min: 0, max: 5 })
    .withMessage('Rating must be between 0 and 5'),
  query('amenities')
    .optional()
    .custom((value) => {
      if (typeof value === 'string') {
        return true;
      }
      if (Array.isArray(value)) {
        return value.every(amenity => typeof amenity === 'string');
      }
      throw new Error('Amenities must be string or array of strings');
    }),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),
  query('sortBy')
    .optional()
    .isIn(['rating', 'price', 'name', 'createdAt'])
    .withMessage('Invalid sort field'),
  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc')
], handleValidationErrors, async (req, res) => {
  try {
    const {
      search,
      sport,
      city,
      minPrice,
      maxPrice,
      rating,
      amenities,
      page = 1,
      limit = 12,
      sortBy = 'rating.average',
      sortOrder = 'desc'
    } = req.query;

    // Build filter object
    const filter = { 
      status: 'approved',
      isActive: true
    };

    // Text search
    if (search) {
      filter.$text = { $search: search };
    }

    // Sport filter
    if (sport) {
      filter.sports = { $in: [sport] };
    }

    // City filter
    if (city) {
      filter['location.city'] = new RegExp(city, 'i');
    }

    // Price range filter
    if (minPrice || maxPrice) {
      filter['priceRange.min'] = {};
      if (minPrice) filter['priceRange.min'].$gte = parseFloat(minPrice);
      if (maxPrice) filter['priceRange.max'] = { $lte: parseFloat(maxPrice) };
    }

    // Rating filter
    if (rating) {
      filter['rating.average'] = { $gte: parseFloat(rating) };
    }

    // Amenities filter
    if (amenities) {
      const amenityList = Array.isArray(amenities) ? amenities : [amenities];
      filter.amenities = { $in: amenityList };
    }

    // Build sort object
    const sort = {};
    if (sortBy === 'price') {
      sort['priceRange.min'] = sortOrder === 'desc' ? -1 : 1;
    } else if (sortBy === 'rating') {
      sort['rating.average'] = sortOrder === 'desc' ? -1 : 1;
    } else {
      sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
    }

    // Add text score to sort if text search is used
    if (search) {
      sort.score = { $meta: 'textScore' };
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Execute query
    const facilities = await Facility.find(filter)
      .populate('ownerId', 'name')
      .select('-__v')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count for pagination
    const total = await Facility.countDocuments(filter);

    // Get popular sports and cities for frontend filters
    const aggregationData = await Facility.aggregate([
      { $match: { status: 'approved', isActive: true } },
      {
        $facet: {
          popularSports: [
            { $unwind: '$sports' },
            { $group: { _id: '$sports', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 }
          ],
          popularCities: [
            { $group: { _id: '$location.city', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 }
          ],
          priceRange: [
            {
              $group: {
                _id: null,
                minPrice: { $min: '$priceRange.min' },
                maxPrice: { $max: '$priceRange.max' }
              }
            }
          ]
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: {
        facilities,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalItems: total,
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        },
        filters: {
          popularSports: aggregationData[0].popularSports,
          popularCities: aggregationData[0].popularCities,
          priceRange: aggregationData[0].priceRange[0] || { minPrice: 0, maxPrice: 100 }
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
 * @route   GET /api/facilities/:id
 * @desc    Get facility details
 * @access  Public
 */
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const facility = await Facility.findOne({
      _id: req.params.id,
      status: 'approved',
      isActive: true
    })
      .populate('ownerId', 'name email phone')
      .populate('courts');

    if (!facility) {
      return res.status(404).json({
        success: false,
        message: 'Facility not found'
      });
    }

    // Get facility statistics
    const stats = await Promise.all([
      Court.countDocuments({ facilityId: facility._id, isActive: true }),
      Review.countDocuments({ facilityId: facility._id, status: 'active' }),
      Review.aggregate([
        { $match: { facilityId: facility._id, status: 'active' } },
        {
          $group: {
            _id: null,
            averageRating: { $avg: '$rating.overall' },
            totalReviews: { $sum: 1 }
          }
        }
      ])
    ]);

    const facilityStats = {
      totalCourts: stats[0],
      totalReviews: stats[1],
      rating: stats[2][0] || { averageRating: 0, totalReviews: 0 }
    };

    res.status(200).json({
      success: true,
      data: {
        facility,
        stats: facilityStats
      }
    });

  } catch (error) {
    console.error('Get facility error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching facility details'
    });
  }
});

/**
 * @route   GET /api/facilities/:id/courts
 * @desc    Get facility courts
 * @access  Public
 */
router.get('/:id/courts', optionalAuth, [
  query('sport')
    .optional()
    .isIn(['Basketball', 'Tennis', 'Badminton', 'Volleyball', 'Futsal', 'Squash', 'Cricket', 'Soccer', 'Table Tennis', 'Swimming'])
    .withMessage('Invalid sport type'),
  query('available')
    .optional()
    .isBoolean()
    .withMessage('Available must be boolean'),
  query('date')
    .optional()
    .isISO8601()
    .withMessage('Date must be in ISO format')
], handleValidationErrors, async (req, res) => {
  try {
    const { sport, available, date } = req.query;

    // Verify facility exists
    const facility = await Facility.findOne({
      _id: req.params.id,
      status: 'approved',
      isActive: true
    });

    if (!facility) {
      return res.status(404).json({
        success: false,
        message: 'Facility not found'
      });
    }

    // Build filter
    const filter = {
      facilityId: req.params.id,
      isActive: true
    };

    if (sport) {
      filter.sport = sport;
    }

    if (available === 'true') {
      filter.availability = 'available';
    }

    const courts = await Court.find(filter).select('-__v');

    // If date is provided, get availability for each court
    if (date && courts.length > 0) {
      const courtsWithAvailability = await Promise.all(
        courts.map(async (court) => {
          const availableSlots = await court.getAvailableSlots(date);
          return {
            ...court.toObject(),
            availableSlots,
            totalSlots: availableSlots.length,
            availableSlots: availableSlots.filter(slot => slot.available).length
          };
        })
      );

      return res.status(200).json({
        success: true,
        data: {
          courts: courtsWithAvailability,
          requestedDate: date
        }
      });
    }

    res.status(200).json({
      success: true,
      data: { courts }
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
 * @route   GET /api/facilities/:id/reviews
 * @desc    Get facility reviews
 * @access  Public
 */
router.get('/:id/reviews', optionalAuth, [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),
  query('rating')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),
  query('sortBy')
    .optional()
    .isIn(['rating', 'createdAt', 'helpful'])
    .withMessage('Invalid sort field')
], handleValidationErrors, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      rating,
      sortBy = 'createdAt'
    } = req.query;

    // Verify facility exists
    const facility = await Facility.findOne({
      _id: req.params.id,
      status: 'approved',
      isActive: true
    });

    if (!facility) {
      return res.status(404).json({
        success: false,
        message: 'Facility not found'
      });
    }

    // Build filter
    const filter = {
      facilityId: req.params.id,
      status: 'active',
      isPublic: true
    };

    if (rating) {
      filter['rating.overall'] = parseInt(rating);
    }

    // Build sort
    const sort = {};
    if (sortBy === 'rating') {
      sort['rating.overall'] = -1;
    } else if (sortBy === 'helpful') {
      sort['helpfulVotes.count'] = -1;
    } else {
      sort.createdAt = -1;
    }

    const skip = (page - 1) * limit;

    const reviews = await Review.find(filter)
      .populate('userId', 'name avatar')
      .populate('courtId', 'name sport')
      .select('-__v')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Review.countDocuments(filter);

    // Get review statistics
    const reviewStats = await Review.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$rating.overall' },
          totalReviews: { $sum: 1 },
          ratingDistribution: {
            $push: '$rating.overall'
          }
        }
      }
    ]);

    let stats = { averageRating: 0, totalReviews: 0, distribution: {} };
    
    if (reviewStats.length > 0) {
      stats.averageRating = Math.round(reviewStats[0].averageRating * 10) / 10;
      stats.totalReviews = reviewStats[0].totalReviews;
      
      // Calculate rating distribution
      const distribution = reviewStats[0].ratingDistribution.reduce((acc, rating) => {
        acc[rating] = (acc[rating] || 0) + 1;
        return acc;
      }, {});
      
      stats.distribution = distribution;
    }

    res.status(200).json({
      success: true,
      data: {
        reviews,
        stats,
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
    console.error('Get facility reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching facility reviews'
    });
  }
});

/**
 * @route   GET /api/facilities/search/suggestions
 * @desc    Get search suggestions for facilities
 * @access  Public
 */
router.get('/search/suggestions', [
  query('q')
    .isString()
    .notEmpty()
    .trim()
    .isLength({ min: 2 })
    .withMessage('Search query must be at least 2 characters')
], handleValidationErrors, async (req, res) => {
  try {
    const { q } = req.query;

    const suggestions = await Facility.aggregate([
      {
        $match: {
          status: 'approved',
          isActive: true,
          $or: [
            { name: { $regex: q, $options: 'i' } },
            { 'location.city': { $regex: q, $options: 'i' } },
            { 'location.address': { $regex: q, $options: 'i' } },
            { sports: { $regex: q, $options: 'i' } }
          ]
        }
      },
      {
        $project: {
          name: 1,
          'location.city': 1,
          sports: 1,
          type: { $literal: 'facility' }
        }
      },
      { $limit: 5 }
    ]);

    // Also get sport suggestions
    const sportSuggestions = ['Basketball', 'Tennis', 'Badminton', 'Volleyball', 'Futsal', 'Squash', 'Cricket', 'Soccer', 'Table Tennis', 'Swimming']
      .filter(sport => sport.toLowerCase().includes(q.toLowerCase()))
      .slice(0, 3)
      .map(sport => ({ name: sport, type: 'sport' }));

    // Get city suggestions
    const citySuggestions = await Facility.aggregate([
      {
        $match: {
          status: 'approved',
          isActive: true,
          'location.city': { $regex: q, $options: 'i' }
        }
      },
      {
        $group: {
          _id: '$location.city',
          count: { $sum: 1 }
        }
      },
      {
        $project: {
          name: '$_id',
          count: 1,
          type: { $literal: 'city' }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 3 }
    ]);

    const allSuggestions = [
      ...suggestions,
      ...sportSuggestions,
      ...citySuggestions
    ].slice(0, 10);

    res.status(200).json({
      success: true,
      data: { suggestions: allSuggestions }
    });

  } catch (error) {
    console.error('Get search suggestions error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching search suggestions'
    });
  }
});

export default router;
