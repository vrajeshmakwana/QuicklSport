import mongoose from 'mongoose';

const courtSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Court name is required'],
    trim: true,
    maxlength: [50, 'Court name cannot exceed 50 characters']
  },
  facilityId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Facility',
    required: [true, 'Facility ID is required']
  },
  sport: {
    type: String,
    required: [true, 'Sport is required'],
    enum: ['Basketball', 'Tennis', 'Badminton', 'Volleyball', 'Futsal', 'Squash', 'Table Tennis', 'Swimming', 'Gym']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  images: [{
    url: {
      type: String,
      required: true
    },
    description: {
      type: String,
      trim: true
    }
  }],
  specifications: {
    surface: {
      type: String,
      trim: true
    },
    dimensions: {
      length: Number,
      width: Number,
      height: Number,
      unit: {
        type: String,
        enum: ['meters', 'feet'],
        default: 'meters'
      }
    },
    capacity: {
      type: Number,
      min: [1, 'Capacity must be at least 1']
    },
    equipment: [{
      type: String,
      trim: true
    }]
  },
  pricing: {
    basePrice: {
      type: Number,
      required: [true, 'Base price is required'],
      min: [0, 'Price cannot be negative']
    },
    currency: {
      type: String,
      default: 'USD'
    },
    peakHourMultiplier: {
      type: Number,
      default: 1,
      min: [1, 'Peak hour multiplier cannot be less than 1']
    },
    peakHours: [{
      start: String,
      end: String,
      days: [{
        type: String,
        enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
      }]
    }]
  },
  availability: {
    isActive: {
      type: Boolean,
      default: true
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
    maintenanceSlots: [{
      date: Date,
      startTime: String,
      endTime: String,
      reason: String
    }]
  },
  rules: [{
    type: String,
    trim: true
  }],
  amenities: [{
    type: String,
    enum: ['Scoreboard', 'Sound System', 'Air Conditioning', 'Lighting', 'Seating', 'Storage', 'Water Fountain']
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
courtSchema.index({ facilityId: 1 });
courtSchema.index({ sport: 1 });
courtSchema.index({ 'availability.isActive': 1 });

// Virtual for primary image
courtSchema.virtual('primaryImage').get(function() {
  return this.images.length > 0 ? this.images[0].url : null;
});

// Virtual for current price (considering peak hours)
courtSchema.virtual('currentPrice').get(function() {
  const now = new Date();
  const currentTime = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
  const currentDay = now.toLocaleDateString('en-US', { weekday: 'lowercase' });
  
  // Check if current time is during peak hours
  const isPeakHour = this.pricing.peakHours.some(peak => {
    return peak.days.includes(currentDay) && 
           currentTime >= peak.start && 
           currentTime <= peak.end;
  });
  
  return isPeakHour ? 
    this.pricing.basePrice * this.pricing.peakHourMultiplier : 
    this.pricing.basePrice;
});

// Instance methods
courtSchema.methods.isAvailableAt = function(date, startTime, endTime) {
  const dayOfWeek = new Date(date).toLocaleDateString('en-US', { weekday: 'lowercase' });
  const operatingHours = this.availability.operatingHours[dayOfWeek];
  
  // Check if court is closed on this day
  if (operatingHours.closed || !this.availability.isActive) {
    return false;
  }
  
  // Check if requested time is within operating hours
  if (startTime < operatingHours.start || endTime > operatingHours.end) {
    return false;
  }
  
  // Check for maintenance slots
  const requestedDate = new Date(date);
  const hasMaintenanceConflict = this.availability.maintenanceSlots.some(slot => {
    const slotDate = new Date(slot.date);
    return slotDate.toDateString() === requestedDate.toDateString() &&
           ((startTime >= slot.startTime && startTime < slot.endTime) ||
            (endTime > slot.startTime && endTime <= slot.endTime) ||
            (startTime <= slot.startTime && endTime >= slot.endTime));
  });
  
  return !hasMaintenanceConflict;
};

courtSchema.methods.getPriceForTimeSlot = function(date, startTime, endTime) {
  const startHour = parseInt(startTime.split(':')[0]);
  const endHour = parseInt(endTime.split(':')[0]);
  const duration = endHour - startHour;
  
  const dayOfWeek = new Date(date).toLocaleDateString('en-US', { weekday: 'lowercase' });
  
  // Calculate price considering peak hours
  let totalPrice = 0;
  for (let hour = startHour; hour < endHour; hour++) {
    const hourTime = `${hour.toString().padStart(2, '0')}:00`;
    
    const isPeakHour = this.pricing.peakHours.some(peak => {
      return peak.days.includes(dayOfWeek) && 
             hourTime >= peak.start && 
             hourTime < peak.end;
    });
    
    const hourPrice = isPeakHour ? 
      this.pricing.basePrice * this.pricing.peakHourMultiplier : 
      this.pricing.basePrice;
    
    totalPrice += hourPrice;
  }
  
  return totalPrice;
};

// Static methods
courtSchema.statics.findByFacility = function(facilityId) {
  return this.find({ facilityId, 'availability.isActive': true });
};

courtSchema.statics.findAvailableCourts = function(facilityId, date, startTime, endTime, sport = null) {
  const query = { 
    facilityId, 
    'availability.isActive': true 
  };
  
  if (sport) {
    query.sport = sport;
  }
  
  return this.find(query).then(courts => {
    return courts.filter(court => court.isAvailableAt(date, startTime, endTime));
  });
};

const Court = mongoose.model('Court', courtSchema);

export default Court;
