import express from 'express';
import { body, validationResult, query } from 'express-validator';
import Facility from '../models/Facility.js';
import Court from '../models/Court.js';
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
 * @route   GET /api/facilities
 * @desc    Get all approved facilities with optional filtering
 * @access  Public
 */
router.get('/', [
  query('search').optional().trim(),
  query('sport').optional().trim(),
  query('city').optional().trim(),
  query('minRating').optional().isFloat({ min: 0, max: 5 }),
  query('priceRange').optional().trim(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 })
], handleValidationErrors, async (req, res) => {
  try {
    const { search, sport, city, minRating, priceRange, page = 1, limit = 12 } = req.query;
    
    const filters = {};
    if (sport) filters.sport = sport;
    if (city) filters.city = city;
    if (minRating) filters.minRating = parseFloat(minRating);
    if (priceRange) filters.priceRange = priceRange;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const facilities = await Facility.searchFacilities(search, filters)
      .skip(skip)
      .limit(parseInt(limit))
      .populate('courts');
    
    const total = await Facility.countDocuments({ status: 'approved', isActive: true });
    
    res.status(200).json({
      success: true,
      data: {
        facilities,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / parseInt(limit)),
          totalItems: total,
          itemsPerPage: parseInt(limit)
        }
      }
    });
    
  } catch (error) {
    console.error('Get facilities error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch facilities'
    });
  }
});

/**
 * @route   GET /api/facilities/:id
 * @desc    Get facility by ID with courts
 * @access  Public
 */
router.get('/:id', async (req, res) => {
  try {
    const facility = await Facility.findById(req.params.id)
      .populate('courts')
      .populate('ownerId', 'name email');
    
    if (!facility) {
      return res.status(404).json({
        success: false,
        message: 'Facility not found'
      });
    }
    
    // Only show approved facilities to public, or if user is owner/admin
    if (facility.status !== 'approved' && 
        (!req.user || (req.user._id.toString() !== facility.ownerId._id.toString() && req.user.role !== 'admin'))) {
      return res.status(404).json({
        success: false,
        message: 'Facility not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: { facility }
    });
    
  } catch (error) {
    console.error('Get facility error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch facility'
    });
  }
});

/**
 * @route   POST /api/facilities
 * @desc    Create new facility
 * @access  Private (Facility Owner)
 */
router.post('/', 
  authenticate,
  authorize('facility_owner', 'admin'),
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Facility name must be between 2 and 100 characters'),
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
    body('sports')
      .isArray({ min: 1 })
      .withMessage('At least one sport must be selected'),
    body('priceRange.min')
      .isFloat({ min: 0 })
      .withMessage('Minimum price must be a positive number'),
    body('priceRange.max')
      .isFloat({ min: 0 })
      .withMessage('Maximum price must be a positive number'),
    body('images')
      .isArray({ min: 1 })
      .withMessage('At least one image is required')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const facilityData = {
        ...req.body,
        ownerId: req.user._id
      };
      
      // Validate price range
      if (facilityData.priceRange.min > facilityData.priceRange.max) {
        return res.status(400).json({
          success: false,
          message: 'Minimum price cannot be greater than maximum price'
        });
      }
      
      const facility = new Facility(facilityData);
      await facility.save();
      
      res.status(201).json({
        success: true,
        message: 'Facility created successfully. It will be reviewed by administrators.',
        data: { facility }
      });
      
    } catch (error) {
      console.error('Create facility error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create facility'
      });
    }
  }
);

/**
 * @route   PUT /api/facilities/:id
 * @desc    Update facility
 * @access  Private (Owner or Admin)
 */
router.put('/:id',
  authenticate,
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Facility name must be between 2 and 100 characters'),
    body('description')
      .optional()
      .trim()
      .isLength({ min: 10, max: 1000 })
      .withMessage('Description must be between 10 and 1000 characters'),
    body('priceRange.min')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Minimum price must be a positive number'),
    body('priceRange.max')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Maximum price must be a positive number')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const facility = await Facility.findById(req.params.id);
      
      if (!facility) {
        return res.status(404).json({
          success: false,
          message: 'Facility not found'
        });
      }
      
      // Check ownership or admin role
      if (facility.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only update your own facilities.'
        });
      }
      
      // Validate price range if both values are provided
      if (req.body.priceRange?.min && req.body.priceRange?.max && 
          req.body.priceRange.min > req.body.priceRange.max) {
        return res.status(400).json({
          success: false,
          message: 'Minimum price cannot be greater than maximum price'
        });
      }
      
      // Update facility
      Object.assign(facility, req.body);
      
      // If significant changes are made, mark as pending review (except for admins)
      if (req.user.role !== 'admin' && 
          (req.body.name || req.body.description || req.body.sports || req.body.priceRange)) {
        facility.status = 'pending';
      }
      
      await facility.save();
      
      res.status(200).json({
        success: true,
        message: 'Facility updated successfully',
        data: { facility }
      });
      
    } catch (error) {
      console.error('Update facility error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update facility'
      });
    }
  }
);

/**
 * @route   DELETE /api/facilities/:id
 * @desc    Delete facility
 * @access  Private (Owner or Admin)
 */
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const facility = await Facility.findById(req.params.id);
    
    if (!facility) {
      return res.status(404).json({
        success: false,
        message: 'Facility not found'
      });
    }
    
    // Check ownership or admin role
    if (facility.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only delete your own facilities.'
      });
    }
    
    // Soft delete by marking as inactive
    facility.isActive = false;
    await facility.save();
    
    res.status(200).json({
      success: true,
      message: 'Facility deleted successfully'
    });
    
  } catch (error) {
    console.error('Delete facility error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete facility'
    });
  }
});

/**
 * @route   GET /api/facilities/owner/my-facilities
 * @desc    Get facilities owned by current user
 * @access  Private (Facility Owner)
 */
router.get('/owner/my-facilities', 
  authenticate, 
  authorize('facility_owner', 'admin'), 
  async (req, res) => {
    try {
      const facilities = await Facility.findByOwner(req.user._id);
      
      res.status(200).json({
        success: true,
        data: { facilities }
      });
      
    } catch (error) {
      console.error('Get owner facilities error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch your facilities'
      });
    }
  }
);

/**
 * @route   PUT /api/facilities/:id/status
 * @desc    Update facility status (admin only)
 * @access  Private (Admin)
 */
router.put('/:id/status',
  authenticate,
  authorize('admin'),
  [
    body('status')
      .isIn(['pending', 'approved', 'rejected', 'suspended'])
      .withMessage('Invalid status')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const facility = await Facility.findById(req.params.id);
      
      if (!facility) {
        return res.status(404).json({
          success: false,
          message: 'Facility not found'
        });
      }
      
      facility.status = req.body.status;
      await facility.save();
      
      res.status(200).json({
        success: true,
        message: `Facility status updated to ${req.body.status}`,
        data: { facility }
      });
      
    } catch (error) {
      console.error('Update facility status error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update facility status'
      });
    }
  }
);

export default router;
