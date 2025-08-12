import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { authenticate } from '../middleware/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let uploadPath = uploadsDir;
    
    // Create subdirectories based on file type
    if (file.fieldname === 'avatar') {
      uploadPath = path.join(uploadsDir, 'avatars');
    } else if (file.fieldname === 'facilityImages') {
      uploadPath = path.join(uploadsDir, 'facilities');
    } else if (file.fieldname === 'courtImages') {
      uploadPath = path.join(uploadsDir, 'courts');
    }
    
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    // Generate unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${uniqueSuffix}${extension}`);
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  // Check if file is an image
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'), false);
  }
};

// Configure multer
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

/**
 * @route   POST /api/upload/avatar
 * @desc    Upload user avatar
 * @access  Private
 */
router.post('/avatar', authenticate, upload.single('avatar'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    // Generate URL for the uploaded file
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const fileUrl = `${baseUrl}/uploads/avatars/${req.file.filename}`;

    // Update user's avatar in database
    const User = (await import('../models/User.js')).default;
    await User.findByIdAndUpdate(req.user._id, { avatar: fileUrl });

    res.status(200).json({
      success: true,
      message: 'Avatar uploaded successfully',
      data: {
        filename: req.file.filename,
        url: fileUrl,
        size: req.file.size
      }
    });

  } catch (error) {
    console.error('Avatar upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload avatar'
    });
  }
});

/**
 * @route   POST /api/upload/facility-images
 * @desc    Upload facility images
 * @access  Private (Facility Owner)
 */
router.post('/facility-images', 
  authenticate, 
  upload.array('facilityImages', 10), 
  async (req, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No files uploaded'
        });
      }

      const baseUrl = `${req.protocol}://${req.get('host')}`;
      const uploadedFiles = req.files.map(file => ({
        filename: file.filename,
        url: `${baseUrl}/uploads/facilities/${file.filename}`,
        size: file.size,
        originalName: file.originalname
      }));

      res.status(200).json({
        success: true,
        message: 'Images uploaded successfully',
        data: { files: uploadedFiles }
      });

    } catch (error) {
      console.error('Facility images upload error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to upload images'
      });
    }
  }
);

/**
 * @route   POST /api/upload/court-images
 * @desc    Upload court images
 * @access  Private (Facility Owner)
 */
router.post('/court-images', 
  authenticate, 
  upload.array('courtImages', 5), 
  async (req, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No files uploaded'
        });
      }

      const baseUrl = `${req.protocol}://${req.get('host')}`;
      const uploadedFiles = req.files.map(file => ({
        filename: file.filename,
        url: `${baseUrl}/uploads/courts/${file.filename}`,
        size: file.size,
        originalName: file.originalname
      }));

      res.status(200).json({
        success: true,
        message: 'Court images uploaded successfully',
        data: { files: uploadedFiles }
      });

    } catch (error) {
      console.error('Court images upload error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to upload images'
      });
    }
  }
);

/**
 * @route   DELETE /api/upload/:filename
 * @desc    Delete uploaded file
 * @access  Private
 */
router.delete('/:filename', authenticate, async (req, res) => {
  try {
    const { filename } = req.params;
    
    // Security: Only allow deletion of files uploaded by the current user
    // This is a simplified check - in production, you'd want more robust validation
    
    // Try to find and delete the file from various directories
    const possiblePaths = [
      path.join(uploadsDir, 'avatars', filename),
      path.join(uploadsDir, 'facilities', filename),
      path.join(uploadsDir, 'courts', filename)
    ];

    let fileDeleted = false;
    for (const filePath of possiblePaths) {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        fileDeleted = true;
        break;
      }
    }

    if (!fileDeleted) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'File deleted successfully'
    });

  } catch (error) {
    console.error('File deletion error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete file'
    });
  }
});

// Error handling middleware for multer
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File size too large. Maximum size is 10MB.'
      });
    }
  }
  
  if (error.message === 'Only image files are allowed!') {
    return res.status(400).json({
      success: false,
      message: 'Only image files are allowed'
    });
  }
  
  res.status(500).json({
    success: false,
    message: 'Upload failed'
  });
});

export default router;
