import { Facility, Court, Booking, User } from '../types';

export const mockUsers: User[] = [
  {
    id: '1',
    name: 'John Doe',
    email: 'john@example.com',
    role: 'user',
    avatar: 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=150',
    phone: '+1234567890',
    createdAt: '2024-01-15'
  },
  {
    id: '2',
    name: 'Sarah Wilson',
    email: 'sarah@example.com',
    role: 'facility_owner',
    avatar: 'https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=150',
    phone: '+1234567891',
    createdAt: '2024-01-10'
  }
];

export const mockFacilities: Facility[] = [
  {
    id: '1',
    name: 'Elite Sports Complex',
    description: 'Premium sports facility with state-of-the-art equipment and professional courts.',
    images: [
      'https://images.pexels.com/photos/1552252/pexels-photo-1552252.jpeg?auto=compress&cs=tinysrgb&w=800',
      'https://images.pexels.com/photos/1263349/pexels-photo-1263349.jpeg?auto=compress&cs=tinysrgb&w=800',
      'https://images.pexels.com/photos/1080721/pexels-photo-1080721.jpeg?auto=compress&cs=tinysrgb&w=800'
    ],
    location: 'Downtown Sports District',
    rating: 4.8,
    priceRange: '$25-50/hour',
    amenities: ['Parking', 'Locker Rooms', 'Cafeteria', 'Pro Shop', 'WiFi'],
    sports: ['Basketball', 'Tennis', 'Badminton'],
    ownerId: '2',
    status: 'approved',
    createdAt: '2024-01-01'
  },
  {
    id: '2',
    name: 'Urban Fitness Arena',
    description: 'Modern fitness arena with multiple courts and training facilities.',
    images: [
      'https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg?auto=compress&cs=tinysrgb&w=800',
      'https://images.pexels.com/photos/1040427/pexels-photo-1040427.jpeg?auto=compress&cs=tinysrgb&w=800'
    ],
    location: 'City Center',
    rating: 4.5,
    priceRange: '$20-40/hour',
    amenities: ['Parking', 'Locker Rooms', 'Equipment Rental'],
    sports: ['Basketball', 'Volleyball', 'Futsal'],
    ownerId: '2',
    status: 'approved',
    createdAt: '2024-01-05'
  },
  {
    id: '3',
    name: 'Champions Court',
    description: 'Professional-grade courts for serious athletes and tournaments.',
    images: [
      'https://images.pexels.com/photos/1263349/pexels-photo-1263349.jpeg?auto=compress&cs=tinysrgb&w=800'
    ],
    location: 'Sports Valley',
    rating: 4.9,
    priceRange: '$30-60/hour',
    amenities: ['VIP Lounge', 'Professional Lighting', 'Sound System', 'Parking'],
    sports: ['Tennis', 'Squash'],
    ownerId: '2',
    status: 'pending',
    createdAt: '2024-01-20'
  }
];

export const mockCourts: Court[] = [
  {
    id: '1',
    facilityId: '1',
    name: 'Court A - Basketball',
    sport: 'Basketball',
    pricePerHour: 35,
    availability: true,
    images: ['https://images.pexels.com/photos/1263349/pexels-photo-1263349.jpeg?auto=compress&cs=tinysrgb&w=800']
  },
  {
    id: '2',
    facilityId: '1',
    name: 'Court B - Tennis',
    sport: 'Tennis',
    pricePerHour: 45,
    availability: true,
    images: ['https://images.pexels.com/photos/1552252/pexels-photo-1552252.jpeg?auto=compress&cs=tinysrgb&w=800']
  }
];

export const mockBookings: Booking[] = [
  {
    id: '1',
    userId: '1',
    facilityId: '1',
    courtId: '1',
    date: '2024-02-15',
    timeSlot: '14:00-16:00',
    duration: 2,
    totalPrice: 70,
    status: 'confirmed',
    createdAt: '2024-02-10'
  },
  {
    id: '2',
    userId: '1',
    facilityId: '2',
    courtId: '2',
    date: '2024-02-20',
    timeSlot: '10:00-11:00',
    duration: 1,
    totalPrice: 45,
    status: 'confirmed',
    createdAt: '2024-02-12'
  }
];

export const timeSlots = [
  { time: '08:00-09:00', available: true, price: 30 },
  { time: '09:00-10:00', available: true, price: 35 },
  { time: '10:00-11:00', available: false, price: 40 },
  { time: '11:00-12:00', available: true, price: 40 },
  { time: '12:00-13:00', available: true, price: 35 },
  { time: '13:00-14:00', available: true, price: 35 },
  { time: '14:00-15:00', available: true, price: 45 },
  { time: '15:00-16:00', available: true, price: 45 },
  { time: '16:00-17:00', available: false, price: 50 },
  { time: '17:00-18:00', available: true, price: 50 },
  { time: '18:00-19:00', available: true, price: 55 },
  { time: '19:00-20:00', available: true, price: 55 },
  { time: '20:00-21:00', available: true, price: 45 },
  { time: '21:00-22:00', available: true, price: 40 }
];