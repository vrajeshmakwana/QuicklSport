export interface User {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'facility_owner' | 'admin';
  avatar?: string;
  phone?: string;
  isVerified: boolean;
  createdAt: string;
  lastLogin?: string;
}

export interface Facility {
  id: string;
  name: string;
  description: string;
  images: string[];
  location: string;
  rating: number;
  priceRange: string;
  amenities: string[];
  sports: string[];
  ownerId: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface Court {
  id: string;
  facilityId: string;
  name: string;
  sport: string;
  pricePerHour: number;
  availability: boolean;
  images: string[];
}

export interface Booking {
  id: string;
  userId: string;
  facilityId: string;
  courtId: string;
  date: string;
  timeSlot: string;
  duration: number;
  totalPrice: number;
  status: 'confirmed' | 'cancelled' | 'completed';
  createdAt: string;
}

export interface TimeSlot {
  time: string;
  available: boolean;
  price: number;
}