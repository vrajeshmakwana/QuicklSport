import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Facility from '../models/Facility.js';
import Court from '../models/Court.js';
import Booking from '../models/Booking.js';
import Review from '../models/Review.js';

// Load environment variables
dotenv.config();

// Connect to MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected for seeding');
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    process.exit(1);
  }
};

// Clear existing data
const clearData = async () => {
  try {
    await Promise.all([
      User.deleteMany({}),
      Facility.deleteMany({}),
      Court.deleteMany({}),
      Booking.deleteMany({}),
      Review.deleteMany({})
    ]);
    console.log('🗑️ Existing data cleared');
  } catch (error) {
    console.error('Error clearing data:', error);
  }
};

// Create seed data
const seedData = async () => {
  try {
    console.log('🌱 Starting data seeding...');

    // Create users
    const hashedPassword = await bcrypt.hash('password123', 12);
    
    const users = await User.create([
      {
        name: 'John Doe',
        email: 'john@example.com',
        password: hashedPassword,
        role: 'user',
        avatar: 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=150',
        phone: '+1234567890',
        isVerified: true,
        isActive: true
      },
      {
        name: 'Sarah Wilson',
        email: 'sarah@example.com',
        password: hashedPassword,
        role: 'facility_owner',
        avatar: 'https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=150',
        phone: '+1234567891',
        isVerified: true,
        isActive: true
      },
      {
        name: 'Mike Johnson',
        email: 'mike@example.com',
        password: hashedPassword,
        role: 'facility_owner',
        avatar: 'https://images.pexels.com/photos/614810/pexels-photo-614810.jpeg?auto=compress&cs=tinysrgb&w=150',
        phone: '+1234567892',
        isVerified: true,
        isActive: true
      },
      {
        name: 'Admin User',
        email: 'admin@quickcourt.com',
        password: hashedPassword,
        role: 'admin',
        avatar: 'https://images.pexels.com/photos/1681010/pexels-photo-1681010.jpeg?auto=compress&cs=tinysrgb&w=150',
        phone: '+1234567893',
        isVerified: true,
        isActive: true
      },
      {
        name: 'Jane Smith',
        email: 'jane@example.com',
        password: hashedPassword,
        role: 'user',
        avatar: 'https://images.pexels.com/photos/733872/pexels-photo-733872.jpeg?auto=compress&cs=tinysrgb&w=150',
        phone: '+1234567894',
        isVerified: true,
        isActive: true
      }
    ]);

    console.log('👥 Users created');

    // Create facilities
    const facilities = await Facility.create([
      {
        name: 'Elite Sports Complex',
        description: 'Premium sports facility with state-of-the-art equipment and professional courts. Perfect for tournaments and casual games.',
        images: [
          'https://images.pexels.com/photos/1552252/pexels-photo-1552252.jpeg?auto=compress&cs=tinysrgb&w=800',
          'https://images.pexels.com/photos/1263349/pexels-photo-1263349.jpeg?auto=compress&cs=tinysrgb&w=800',
          'https://images.pexels.com/photos/1080721/pexels-photo-1080721.jpeg?auto=compress&cs=tinysrgb&w=800'
        ],
        location: {
          address: '123 Sports Avenue',
          city: 'Downtown',
          state: 'California',
          zipCode: '90210',
          coordinates: {
            latitude: 34.0522,
            longitude: -118.2437
          }
        },
        ownerId: users[1]._id, // Sarah Wilson
        sports: ['Basketball', 'Tennis', 'Badminton'],
        amenities: ['Parking', 'Locker Rooms', 'Cafeteria', 'Pro Shop', 'WiFi', 'Air Conditioning'],
        priceRange: {
          min: 25,
          max: 50
        },
        contact: {
          phone: '+1234567891',
          email: 'info@elitesports.com',
          website: 'https://elitesports.com'
        },
        operatingHours: {
          monday: { open: '06:00', close: '23:00', closed: false },
          tuesday: { open: '06:00', close: '23:00', closed: false },
          wednesday: { open: '06:00', close: '23:00', closed: false },
          thursday: { open: '06:00', close: '23:00', closed: false },
          friday: { open: '06:00', close: '23:00', closed: false },
          saturday: { open: '07:00', close: '22:00', closed: false },
          sunday: { open: '07:00', close: '22:00', closed: false }
        },
        features: {
          hasParking: true,
          isIndoor: true,
          hasAC: true,
          allowsEventBooking: true,
          hasEquipmentRental: true
        },
        status: 'approved',
        rating: {
          average: 4.8,
          count: 124
        },
        approvedAt: new Date('2024-01-01'),
        approvedBy: users[3]._id
      },
      {
        name: 'Urban Fitness Arena',
        description: 'Modern fitness arena with multiple courts and training facilities. Great for team sports and fitness activities.',
        images: [
          'https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg?auto=compress&cs=tinysrgb&w=800',
          'https://images.pexels.com/photos/1040427/pexels-photo-1040427.jpeg?auto=compress&cs=tinysrgb&w=800'
        ],
        location: {
          address: '456 City Center Blvd',
          city: 'City Center',
          state: 'California',
          zipCode: '90211',
          coordinates: {
            latitude: 34.0622,
            longitude: -118.2537
          }
        },
        ownerId: users[1]._id, // Sarah Wilson
        sports: ['Basketball', 'Volleyball', 'Futsal'],
        amenities: ['Parking', 'Locker Rooms', 'Equipment Rental', 'First Aid'],
        priceRange: {
          min: 20,
          max: 40
        },
        contact: {
          phone: '+1234567895',
          email: 'contact@urbanfitness.com'
        },
        operatingHours: {
          monday: { open: '05:00', close: '24:00', closed: false },
          tuesday: { open: '05:00', close: '24:00', closed: false },
          wednesday: { open: '05:00', close: '24:00', closed: false },
          thursday: { open: '05:00', close: '24:00', closed: false },
          friday: { open: '05:00', close: '24:00', closed: false },
          saturday: { open: '06:00', close: '24:00', closed: false },
          sunday: { open: '06:00', close: '23:00', closed: false }
        },
        features: {
          hasParking: true,
          isIndoor: true,
          hasAC: false,
          allowsEventBooking: true,
          hasEquipmentRental: true
        },
        status: 'approved',
        rating: {
          average: 4.5,
          count: 89
        },
        approvedAt: new Date('2024-01-05'),
        approvedBy: users[3]._id
      },
      {
        name: 'Champions Court',
        description: 'Professional-grade courts for serious athletes and tournaments. Premium experience with top-notch facilities.',
        images: [
          'https://images.pexels.com/photos/1263349/pexels-photo-1263349.jpeg?auto=compress&cs=tinysrgb&w=800'
        ],
        location: {
          address: '789 Sports Valley Drive',
          city: 'Sports Valley',
          state: 'California',
          zipCode: '90212',
          coordinates: {
            latitude: 34.0422,
            longitude: -118.2337
          }
        },
        ownerId: users[2]._id, // Mike Johnson
        sports: ['Tennis', 'Squash'],
        amenities: ['VIP Lounge', 'Professional Lighting', 'Sound System', 'Parking', 'Pro Shop'],
        priceRange: {
          min: 30,
          max: 60
        },
        contact: {
          phone: '+1234567896',
          email: 'info@championscourt.com',
          website: 'https://championscourt.com'
        },
        operatingHours: {
          monday: { open: '06:00', close: '22:00', closed: false },
          tuesday: { open: '06:00', close: '22:00', closed: false },
          wednesday: { open: '06:00', close: '22:00', closed: false },
          thursday: { open: '06:00', close: '22:00', closed: false },
          friday: { open: '06:00', close: '22:00', closed: false },
          saturday: { open: '07:00', close: '21:00', closed: false },
          sunday: { open: '07:00', close: '21:00', closed: false }
        },
        features: {
          hasParking: true,
          isIndoor: true,
          hasAC: true,
          allowsEventBooking: true,
          hasEquipmentRental: false
        },
        status: 'approved',
        rating: {
          average: 4.9,
          count: 67
        },
        approvedAt: new Date('2024-01-10'),
        approvedBy: users[3]._id
      }
    ]);

    console.log('🏢 Facilities created');

    // Create courts
    const courts = await Court.create([
      {
        facilityId: facilities[0]._id,
        name: 'Court A - Basketball',
        sport: 'Basketball',
        description: 'Professional basketball court with wooden flooring and modern lighting.',
        images: ['https://images.pexels.com/photos/1263349/pexels-photo-1263349.jpeg?auto=compress&cs=tinysrgb&w=800'],
        dimensions: {
          length: 28,
          width: 15,
          unit: 'meters'
        },
        surface: 'Wooden',
        pricePerHour: 35,
        capacity: {
          players: 10,
          spectators: 50
        },
        equipment: [
          { name: 'Basketball', available: true, rentable: true, price: 5 },
          { name: 'Scoreboard', available: true, rentable: false, price: 0 }
        ],
        features: {
          isIndoor: true,
          hasLighting: true,
          hasAC: true,
          hasScoreboard: true,
          hasSound: true,
          hasCamera: false
        },
        operatingHours: facilities[0].operatingHours,
        bookingRules: {
          minBookingHours: 1,
          maxBookingHours: 4,
          advanceBookingDays: 30,
          cancellationHours: 24
        }
      },
      {
        facilityId: facilities[0]._id,
        name: 'Court B - Tennis',
        sport: 'Tennis',
        description: 'Standard tennis court with clay surface and professional net.',
        images: ['https://images.pexels.com/photos/1552252/pexels-photo-1552252.jpeg?auto=compress&cs=tinysrgb&w=800'],
        dimensions: {
          length: 23.77,
          width: 10.97,
          unit: 'meters'
        },
        surface: 'Clay',
        pricePerHour: 45,
        capacity: {
          players: 4,
          spectators: 20
        },
        equipment: [
          { name: 'Tennis Rackets', available: true, rentable: true, price: 8 },
          { name: 'Tennis Balls', available: true, rentable: true, price: 3 }
        ],
        features: {
          isIndoor: false,
          hasLighting: true,
          hasAC: false,
          hasScoreboard: false,
          hasSound: false,
          hasCamera: false
        },
        operatingHours: facilities[0].operatingHours,
        bookingRules: {
          minBookingHours: 1,
          maxBookingHours: 3,
          advanceBookingDays: 30,
          cancellationHours: 24
        }
      },
      {
        facilityId: facilities[1]._id,
        name: 'Court 1 - Volleyball',
        sport: 'Volleyball',
        description: 'Indoor volleyball court with synthetic flooring.',
        images: ['https://images.pexels.com/photos/1040427/pexels-photo-1040427.jpeg?auto=compress&cs=tinysrgb&w=800'],
        dimensions: {
          length: 18,
          width: 9,
          unit: 'meters'
        },
        surface: 'Synthetic',
        pricePerHour: 30,
        capacity: {
          players: 12,
          spectators: 30
        },
        equipment: [
          { name: 'Volleyball', available: true, rentable: true, price: 4 },
          { name: 'Net', available: true, rentable: false, price: 0 }
        ],
        features: {
          isIndoor: true,
          hasLighting: true,
          hasAC: false,
          hasScoreboard: true,
          hasSound: false,
          hasCamera: false
        },
        operatingHours: facilities[1].operatingHours,
        bookingRules: {
          minBookingHours: 1,
          maxBookingHours: 6,
          advanceBookingDays: 30,
          cancellationHours: 24
        }
      },
      {
        facilityId: facilities[2]._id,
        name: 'Professional Tennis Court',
        sport: 'Tennis',
        description: 'Championship-level tennis court with hardcourt surface.',
        images: ['https://images.pexels.com/photos/1552252/pexels-photo-1552252.jpeg?auto=compress&cs=tinysrgb&w=800'],
        dimensions: {
          length: 23.77,
          width: 10.97,
          unit: 'meters'
        },
        surface: 'Hardcourt',
        pricePerHour: 55,
        pricePerDay: 400,
        capacity: {
          players: 4,
          spectators: 100
        },
        equipment: [],
        features: {
          isIndoor: true,
          hasLighting: true,
          hasAC: true,
          hasScoreboard: true,
          hasSound: true,
          hasCamera: true
        },
        operatingHours: facilities[2].operatingHours,
        bookingRules: {
          minBookingHours: 1,
          maxBookingHours: 8,
          advanceBookingDays: 60,
          cancellationHours: 48
        }
      }
    ]);

    console.log('🏀 Courts created');

    // Create sample bookings
    const bookings = await Booking.create([
      {
        userId: users[0]._id, // John Doe
        facilityId: facilities[0]._id,
        courtId: courts[0]._id,
        date: new Date('2024-02-15'),
        startTime: '14:00',
        endTime: '16:00',
        duration: 2,
        pricing: {
          basePrice: 70,
          equipmentRental: 5,
          taxes: 7.5,
          discount: 0,
          totalPrice: 82.5
        },
        equipmentRented: [
          { name: 'Basketball', quantity: 1, pricePerUnit: 5, totalPrice: 5 }
        ],
        playerDetails: {
          numberOfPlayers: 8,
          primaryContact: {
            name: 'John Doe',
            phone: '+1234567890',
            email: 'john@example.com'
          }
        },
        paymentDetails: {
          method: 'online',
          transactionId: 'TXN_123456789',
          paidAt: new Date('2024-02-10')
        },
        status: 'completed',
        paymentStatus: 'paid'
      },
      {
        userId: users[4]._id, // Jane Smith
        facilityId: facilities[1]._id,
        courtId: courts[2]._id,
        date: new Date('2024-02-20'),
        startTime: '10:00',
        endTime: '11:00',
        duration: 1,
        pricing: {
          basePrice: 30,
          equipmentRental: 4,
          taxes: 3.4,
          discount: 0,
          totalPrice: 37.4
        },
        equipmentRented: [
          { name: 'Volleyball', quantity: 1, pricePerUnit: 4, totalPrice: 4 }
        ],
        playerDetails: {
          numberOfPlayers: 6,
          primaryContact: {
            name: 'Jane Smith',
            phone: '+1234567894',
            email: 'jane@example.com'
          }
        },
        paymentDetails: {
          method: 'online',
          transactionId: 'TXN_123456790',
          paidAt: new Date('2024-02-15')
        },
        status: 'confirmed',
        paymentStatus: 'paid'
      }
    ]);

    console.log('📅 Bookings created');

    // Create sample reviews
    const reviews = await Review.create([
      {
        userId: users[0]._id,
        facilityId: facilities[0]._id,
        courtId: courts[0]._id,
        bookingId: bookings[0]._id,
        rating: {
          overall: 5,
          facility: 5,
          court: 5,
          cleanliness: 4,
          staff: 5,
          amenities: 5
        },
        title: 'Excellent facility!',
        comment: 'Amazing basketball court with great facilities. The staff was very helpful and the court was in perfect condition. Definitely recommend this place for serious games.',
        pros: ['Great court condition', 'Helpful staff', 'Good amenities'],
        cons: ['Parking could be better'],
        recommendToFriends: true,
        visitedWith: 'friends',
        isVerified: true,
        isPublic: true
      },
      {
        userId: users[4]._id,
        facilityId: facilities[1]._id,
        courtId: courts[2]._id,
        bookingId: bookings[1]._id,
        rating: {
          overall: 4,
          facility: 4,
          court: 4,
          cleanliness: 5,
          staff: 4,
          amenities: 3
        },
        title: 'Good volleyball court',
        comment: 'Nice place for volleyball. The court surface is good and the net quality is excellent. Could use some improvement in the amenities area.',
        pros: ['Good court surface', 'Clean facilities'],
        cons: ['Limited amenities', 'No AC'],
        recommendToFriends: true,
        visitedWith: 'team',
        isVerified: true,
        isPublic: true
      }
    ]);

    console.log('⭐ Reviews created');

    console.log('🎉 Data seeding completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`👥 Users: ${users.length}`);
    console.log(`🏢 Facilities: ${facilities.length}`);
    console.log(`🏀 Courts: ${courts.length}`);
    console.log(`📅 Bookings: ${bookings.length}`);
    console.log(`⭐ Reviews: ${reviews.length}`);
    
    console.log('\n🔐 Login Credentials:');
    console.log('User: john@example.com / password123');
    console.log('Owner: sarah@example.com / password123');
    console.log('Admin: admin@quickcourt.com / password123');

  } catch (error) {
    console.error('❌ Error seeding data:', error);
  }
};

// Main function
const main = async () => {
  try {
    await connectDB();
    await clearData();
    await seedData();
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
};

// Run the seeder
main();
