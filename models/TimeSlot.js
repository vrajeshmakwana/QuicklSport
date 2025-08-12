import mongoose from 'mongoose';

const timeSlotSchema = new mongoose.Schema({
  courtId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Court',
    required: [true, 'Court ID is required']
  },
  date: {
    type: Date,
    required: [true, 'Date is required']
  },
  startTime: {
    type: String,
    required: [true, 'Start time is required'],
    match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter a valid time format (HH:MM)']
  },
  endTime: {
    type: String,
    required: [true, 'End time is required'],
    match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter a valid time format (HH:MM)']
  },
  status: {
    type: String,
    enum: ['available', 'booked', 'blocked', 'maintenance'],
    default: 'available'
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative']
  },
  specialPrice: {
    type: Number,
    min: [0, 'Special price cannot be negative']
  },
  isSpecialPricing: {
    type: Boolean,
    default: false
  },
  blockReason: {
    type: String,
    enum: ['maintenance', 'private_event', 'holiday', 'renovation', 'other']
  },
  blockDescription: String,
  blockedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  bookingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking'
  },
  recurringSchedule: {
    isRecurring: {
      type: Boolean,
      default: false
    },
    frequency: {
      type: String,
      enum: ['daily', 'weekly', 'monthly'],
      default: 'weekly'
    },
    endDate: Date,
    parentSlotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TimeSlot'
    }
  },
  metadata: {
    peakHour: {
      type: Boolean,
      default: false
    },
    seasonalPricing: {
      type: Boolean,
      default: false
    },
    demandMultiplier: {
      type: Number,
      default: 1,
      min: [0.1, 'Demand multiplier cannot be less than 0.1'],
      max: [5, 'Demand multiplier cannot exceed 5']
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
timeSlotSchema.index({ courtId: 1, date: 1, startTime: 1 });
timeSlotSchema.index({ date: 1, status: 1 });
timeSlotSchema.index({ status: 1 });

// Compound unique index to prevent duplicate slots
timeSlotSchema.index({ 
  courtId: 1, 
  date: 1, 
  startTime: 1, 
  endTime: 1 
}, { unique: true });

// Virtual for time slot display
timeSlotSchema.virtual('timeDisplay').get(function() {
  return `${this.startTime}-${this.endTime}`;
});

// Virtual for effective price (considering special pricing)
timeSlotSchema.virtual('effectivePrice').get(function() {
  const basePrice = this.isSpecialPricing && this.specialPrice ? this.specialPrice : this.price;
  return Math.round(basePrice * this.metadata.demandMultiplier * 100) / 100;
});

// Virtual for duration in hours
timeSlotSchema.virtual('duration').get(function() {
  const [startHour, startMinute] = this.startTime.split(':').map(Number);
  const [endHour, endMinute] = this.endTime.split(':').map(Number);
  
  const startInMinutes = startHour * 60 + startMinute;
  const endInMinutes = endHour * 60 + endMinute;
  
  return (endInMinutes - startInMinutes) / 60;
});

// Method to check if slot is available
timeSlotSchema.methods.isAvailable = function() {
  return this.status === 'available' && new Date() < new Date(this.date);
};

// Method to book the slot
timeSlotSchema.methods.book = function(bookingId) {
  if (this.isAvailable()) {
    this.status = 'booked';
    this.bookingId = bookingId;
    return true;
  }
  return false;
};

// Method to release the slot
timeSlotSchema.methods.release = function() {
  this.status = 'available';
  this.bookingId = undefined;
};

// Method to block the slot
timeSlotSchema.methods.block = function(reason, description, blockedBy) {
  this.status = 'blocked';
  this.blockReason = reason;
  this.blockDescription = description;
  this.blockedBy = blockedBy;
};

// Method to unblock the slot
timeSlotSchema.methods.unblock = function() {
  this.status = 'available';
  this.blockReason = undefined;
  this.blockDescription = undefined;
  this.blockedBy = undefined;
};

// Static method to generate time slots for a court and date range
timeSlotSchema.statics.generateSlotsForDateRange = async function(courtId, startDate, endDate, slotDuration = 1) {
  const Court = mongoose.model('Court');
  const court = await Court.findById(courtId);
  if (!court) throw new Error('Court not found');

  const slots = [];
  const currentDate = new Date(startDate);
  
  while (currentDate <= endDate) {
    const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][currentDate.getDay()];
    const operatingHours = court.operatingHours[dayOfWeek];
    
    if (!operatingHours.closed) {
      const startHour = parseInt(operatingHours.open.split(':')[0]);
      const endHour = parseInt(operatingHours.close.split(':')[0]);
      
      for (let hour = startHour; hour < endHour; hour += slotDuration) {
        const startTime = `${hour.toString().padStart(2, '0')}:00`;
        const endTime = `${(hour + slotDuration).toString().padStart(2, '0')}:00`;
        
        // Check if slot already exists
        const existingSlot = await this.findOne({
          courtId,
          date: new Date(currentDate),
          startTime,
          endTime
        });
        
        if (!existingSlot) {
          slots.push({
            courtId,
            date: new Date(currentDate),
            startTime,
            endTime,
            price: court.pricePerHour
          });
        }
      }
    }
    
    currentDate.setDate(currentDate.getDate() + 1);
  }
  
  if (slots.length > 0) {
    await this.insertMany(slots);
  }
  
  return slots;
};

const TimeSlot = mongoose.model('TimeSlot', timeSlotSchema);

export default TimeSlot;
