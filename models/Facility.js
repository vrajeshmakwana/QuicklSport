import mongoose from 'mongoose';

const facilitySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Facility name is required'],
    trim: true,
    minlength: [2, 'Facility name must be at least 2 characters'],
    maxlength: [100, 'Facility name cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    minlength: [10, 'Description must be at least 10 characters'],
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  location: {
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true
    },
    state: {
      type: String,
      trim: true
    },
    zipCode: {
      type: String,
      trim: true
    },
    coordinates: {
      latitude: {
        type: Number,
        min: -90,
        max: 90
      },
      longitude: {
        type: Number,
        min: -180,
        max: 180
      }
    }
  },
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Owner ID is required']
  },
  sports: [{
    type: String,
    enum: ['Basketball', 'Tennis', 'Badminton', 'Volleyball', 'Futsal', 'Squash', 'Table Tennis', 'Swimming', 'Gym'],
    required: true
  }],
  amenities: [{
    type: String,
    enum: ['Parking', 'Locker Rooms', 'Cafeteria', 'Pro Shop', 'WiFi', 'Equipment Rental', 'Shower', 'Air Conditioning', 'Lighting']
  }],
  images: [{
    url: {
      type: String,
      required: true
    },
    description: {
      type: String,
      trim: true
    },
    isPrimary: {
      type: Boolean,
      default: false
    }
  }],
  priceRange: {
    min: {
      type: Number,
      required: [true, 'Minimum price is required'],
      min: [0, 'Price cannot be negative']
    },
    max: {
      type: Number,
      required: [true, 'Maximum price is required'],
      min: [0, 'Price cannot be negative']
    },
    currency: {
      type: String,
      default: 'USD'
    }
  },
  operatingHours: {
    monday: { start: String, end: String, closed: { type: Boolean, default: false } },
    tuesday: { start: String, end: String, closed: { type: Boolean, default: false } },
    wednesday: { start: String, end: String, closed: { type: Boolean, default: false } },
    thursday: { start: String, end: String, closed: { type: Boolean, default: false } },
    friday: { start: String, end: String, closed: { type: Boolean, default: false } },
    saturday: { start: String, end: String, closed: { type: Boolean, default: false } },
    sunday: { start: String, end: String, closed: { type: Boolean, default: false } }
  },
  rating: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0
    }
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'suspended'],
    default: 'pending'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  contactInfo: {
    phone: {
      type: String,
      trim: true
    },
    email: {
      type: String,
      trim: true,
      lowercase: true
    },
    website: {
      type: String,
      trim: true
    }
  },
  policies: {
    cancellationPolicy: {
      type: String,
      default: 'Free cancellation up to 24 hours before booking'
    },
    rules: [{
      type: String,
      trim: true
    }]
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better performance
facilitySchema.index({ ownerId: 1 });
facilitySchema.index({ status: 1 });
facilitySchema.index({ sports: 1 });
facilitySchema.index({ 'location.city': 1 });
facilitySchema.index({ 'rating.average': -1 });
facilitySchema.index({ name: 'text', description: 'text' });

// Virtual for full address
facilitySchema.virtual('fullAddress').get(function() {
  let address = this.location.address;
  if (this.location.city) address += `, ${this.location.city}`;
  if (this.location.state) address += `, ${this.location.state}`;
  if (this.location.zipCode) address += ` ${this.location.zipCode}`;
  return address;
});

// Virtual for primary image
facilitySchema.virtual('primaryImage').get(function() {
  const primary = this.images.find(img => img.isPrimary);
  return primary ? primary.url : (this.images.length > 0 ? this.images[0].url : null);
});

// Virtual for price range string
facilitySchema.virtual('priceRangeString').get(function() {
  return `$${this.priceRange.min}-${this.priceRange.max}/hour`;
});

// Virtual populate courts
facilitySchema.virtual('courts', {
  ref: 'Court',
  localField: '_id',
  foreignField: 'facilityId'
});

// Pre-save middleware
facilitySchema.pre('save', function(next) {
  // Ensure only one primary image
  if (this.images && this.images.length > 0) {
    let primaryCount = 0;
    this.images.forEach((img, index) => {
      if (img.isPrimary) {
        primaryCount++;
        if (primaryCount > 1) {
          img.isPrimary = false;
        }
      }
    });
    
    // If no primary image, make the first one primary
    if (primaryCount === 0) {
      this.images[0].isPrimary = true;
    }
  }
  
  next();
});

// Instance methods
facilitySchema.methods.updateRating = async function(newRating) {
  const totalRating = (this.rating.average * this.rating.count) + newRating;
  this.rating.count += 1;
  this.rating.average = totalRating / this.rating.count;
  await this.save();
};

facilitySchema.methods.isOperatingNow = function() {
  const now = new Date();
  const day = now.toLocaleDateString('en-US', { weekday: 'lowercase' });
  const currentTime = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
  
  const hours = this.operatingHours[day];
  if (!hours || hours.closed) return false;
  
  return currentTime >= hours.start && currentTime <= hours.end;
};

// Static methods
facilitySchema.statics.findByOwner = function(ownerId) {
  return this.find({ ownerId, isActive: true }).populate('courts');
};

facilitySchema.statics.findApproved = function() {
  return this.find({ status: 'approved', isActive: true });
};

facilitySchema.statics.searchFacilities = function(searchTerm, filters = {}) {
  const query = { status: 'approved', isActive: true };
  
  if (searchTerm) {
    query.$text = { $search: searchTerm };
  }
  
  if (filters.sport) {
    query.sports = { $in: [filters.sport] };
  }
  
  if (filters.city) {
    query['location.city'] = new RegExp(filters.city, 'i');
  }
  
  if (filters.minRating) {
    query['rating.average'] = { $gte: filters.minRating };
  }
  
  if (filters.priceRange) {
    const [min, max] = filters.priceRange.split('-').map(p => parseInt(p));
    query['priceRange.min'] = { $gte: min };
    query['priceRange.max'] = { $lte: max };
  }
  
  return this.find(query).populate('courts');
};

const Facility = mongoose.model('Facility', facilitySchema);

export default Facility;
