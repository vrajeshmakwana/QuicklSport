import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  facilityId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Facility',
    required: [true, 'Facility ID is required']
  },
  courtId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Court',
    required: [true, 'Court ID is required']
  },
  bookingDetails: {
    date: {
      type: Date,
      required: [true, 'Booking date is required']
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)']
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)']
    },
    duration: {
      type: Number,
      required: true,
      min: [0.5, 'Minimum booking duration is 30 minutes']
    },
    sport: {
      type: String,
      required: [true, 'Sport is required']
    }
  },
  pricing: {
    basePrice: {
      type: Number,
      required: [true, 'Base price is required'],
      min: [0, 'Price cannot be negative']
    },
    peakHourCharges: {
      type: Number,
      default: 0,
      min: [0, 'Peak hour charges cannot be negative']
    },
    taxes: {
      type: Number,
      default: 0,
      min: [0, 'Taxes cannot be negative']
    },
    discounts: {
      type: Number,
      default: 0,
      min: [0, 'Discounts cannot be negative']
    },
    totalAmount: {
      type: Number,
      required: [true, 'Total amount is required'],
      min: [0, 'Total amount cannot be negative']
    },
    currency: {
      type: String,
      default: 'USD'
    }
  },
  customerInfo: {
    name: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true
    },
    email: {
      type: String,
      required: [true, 'Customer email is required'],
      trim: true,
      lowercase: true
    },
    phone: {
      type: String,
      required: [true, 'Customer phone is required'],
      trim: true
    },
    additionalPlayers: [{
      name: {
        type: String,
        trim: true
      },
      email: {
        type: String,
        trim: true,
        lowercase: true
      }
    }]
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled', 'completed', 'no-show'],
    default: 'pending'
  },
  payment: {
    method: {
      type: String,
      enum: ['cash', 'card', 'online', 'wallet'],
      default: 'pending'
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded', 'partial'],
      default: 'pending'
    },
    transactionId: {
      type: String,
      trim: true
    },
    paidAmount: {
      type: Number,
      default: 0,
      min: [0, 'Paid amount cannot be negative']
    },
    paymentDate: {
      type: Date
    }
  },
  cancellation: {
    reason: {
      type: String,
      trim: true
    },
    cancelledBy: {
      type: String,
      enum: ['user', 'facility', 'admin'],
    },
    cancelledAt: {
      type: Date
    },
    refundAmount: {
      type: Number,
      min: [0, 'Refund amount cannot be negative']
    },
    refundStatus: {
      type: String,
      enum: ['pending', 'processed', 'failed'],
    }
  },
  specialRequests: {
    type: String,
    trim: true,
    maxlength: [500, 'Special requests cannot exceed 500 characters']
  },
  checkIn: {
    time: Date,
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  checkOut: {
    time: Date,
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  rating: {
    score: {
      type: Number,
      min: 1,
      max: 5
    },
    review: {
      type: String,
      trim: true,
      maxlength: [1000, 'Review cannot exceed 1000 characters']
    },
    reviewDate: Date
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better performance
bookingSchema.index({ userId: 1 });
bookingSchema.index({ facilityId: 1 });
bookingSchema.index({ courtId: 1 });
bookingSchema.index({ 'bookingDetails.date': 1 });
bookingSchema.index({ status: 1 });
bookingSchema.index({ 'payment.status': 1 });
bookingSchema.index({ createdAt: -1 });

// Compound indexes
bookingSchema.index({ 
  courtId: 1, 
  'bookingDetails.date': 1, 
  'bookingDetails.startTime': 1,
  status: 1 
});

// Virtual for booking reference number
bookingSchema.virtual('referenceNumber').get(function() {
  return `QC${this._id.toString().substr(-8).toUpperCase()}`;
});

// Virtual for formatted date
bookingSchema.virtual('formattedDate').get(function() {
  return this.bookingDetails.date.toLocaleDateString();
});

// Virtual for time slot
bookingSchema.virtual('timeSlot').get(function() {
  return `${this.bookingDetails.startTime} - ${this.bookingDetails.endTime}`;
});

// Virtual for duration in hours
bookingSchema.virtual('durationHours').get(function() {
  return this.bookingDetails.duration;
});

// Virtual for booking window (past/current/future)
bookingSchema.virtual('bookingWindow').get(function() {
  const now = new Date();
  const bookingDateTime = new Date(this.bookingDetails.date);
  const [startHour, startMinute] = this.bookingDetails.startTime.split(':');
  const [endHour, endMinute] = this.bookingDetails.endTime.split(':');
  
  const startDateTime = new Date(bookingDateTime);
  startDateTime.setHours(parseInt(startHour), parseInt(startMinute), 0, 0);
  
  const endDateTime = new Date(bookingDateTime);
  endDateTime.setHours(parseInt(endHour), parseInt(endMinute), 0, 0);
  
  if (now < startDateTime) return 'future';
  if (now >= startDateTime && now <= endDateTime) return 'current';
  return 'past';
});

// Pre-save middleware
bookingSchema.pre('save', function(next) {
  // Calculate duration if not provided
  if (!this.bookingDetails.duration) {
    const [startHour, startMinute] = this.bookingDetails.startTime.split(':');
    const [endHour, endMinute] = this.bookingDetails.endTime.split(':');
    
    const startMinutes = parseInt(startHour) * 60 + parseInt(startMinute);
    const endMinutes = parseInt(endHour) * 60 + parseInt(endMinute);
    
    this.bookingDetails.duration = (endMinutes - startMinutes) / 60;
  }
  
  // Calculate total amount if not provided
  if (!this.pricing.totalAmount) {
    this.pricing.totalAmount = this.pricing.basePrice + 
                              this.pricing.peakHourCharges + 
                              this.pricing.taxes - 
                              this.pricing.discounts;
  }
  
  next();
});

// Instance methods
bookingSchema.methods.canBeCancelled = function() {
  const now = new Date();
  const bookingDateTime = new Date(this.bookingDetails.date);
  const [startHour, startMinute] = this.bookingDetails.startTime.split(':');
  
  const startDateTime = new Date(bookingDateTime);
  startDateTime.setHours(parseInt(startHour), parseInt(startMinute), 0, 0);
  
  // Can cancel if booking is not started and status allows cancellation
  return now < startDateTime && 
         ['pending', 'confirmed'].includes(this.status) &&
         this.payment.status !== 'refunded';
};

bookingSchema.methods.calculateRefund = function() {
  const now = new Date();
  const bookingDateTime = new Date(this.bookingDetails.date);
  const [startHour, startMinute] = this.bookingDetails.startTime.split(':');
  
  const startDateTime = new Date(bookingDateTime);
  startDateTime.setHours(parseInt(startHour), parseInt(startMinute), 0, 0);
  
  const hoursUntilBooking = (startDateTime - now) / (1000 * 60 * 60);
  
  // Refund policy: 100% if cancelled 24+ hours before, 50% if 2-24 hours, 0% if less than 2 hours
  if (hoursUntilBooking >= 24) {
    return this.pricing.totalAmount;
  } else if (hoursUntilBooking >= 2) {
    return this.pricing.totalAmount * 0.5;
  } else {
    return 0;
  }
};

bookingSchema.methods.checkIn = function(verifiedBy) {
  this.checkIn = {
    time: new Date(),
    verifiedBy: verifiedBy
  };
  this.status = 'confirmed';
  return this.save();
};

bookingSchema.methods.checkOut = function(verifiedBy) {
  this.checkOut = {
    time: new Date(),
    verifiedBy: verifiedBy
  };
  this.status = 'completed';
  return this.save();
};

bookingSchema.methods.addRating = function(score, review) {
  this.rating = {
    score: score,
    review: review,
    reviewDate: new Date()
  };
  return this.save();
};

// Static methods
bookingSchema.statics.findByUser = function(userId) {
  return this.find({ userId })
    .populate('facilityId', 'name location images')
    .populate('courtId', 'name sport')
    .sort({ createdAt: -1 });
};

bookingSchema.statics.findByFacility = function(facilityId) {
  return this.find({ facilityId })
    .populate('userId', 'name email phone')
    .populate('courtId', 'name sport')
    .sort({ 'bookingDetails.date': -1 });
};

bookingSchema.statics.findUpcoming = function(userId) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  return this.find({
    userId,
    'bookingDetails.date': { $gte: today },
    status: { $in: ['pending', 'confirmed'] }
  })
    .populate('facilityId', 'name location')
    .populate('courtId', 'name sport')
    .sort({ 'bookingDetails.date': 1 });
};

bookingSchema.statics.checkConflicts = function(courtId, date, startTime, endTime, excludeBookingId = null) {
  const query = {
    courtId,
    'bookingDetails.date': date,
    status: { $in: ['pending', 'confirmed'] },
    $or: [
      {
        'bookingDetails.startTime': { $lt: endTime },
        'bookingDetails.endTime': { $gt: startTime }
      }
    ]
  };
  
  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }
  
  return this.find(query);
};

bookingSchema.statics.getBookingStatistics = function(facilityId, startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        facilityId: mongoose.Types.ObjectId(facilityId),
        'bookingDetails.date': {
          $gte: startDate,
          $lte: endDate
        }
      }
    },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalRevenue: { $sum: '$pricing.totalAmount' }
      }
    }
  ]);
};

const Booking = mongoose.model('Booking', bookingSchema);

export default Booking;
