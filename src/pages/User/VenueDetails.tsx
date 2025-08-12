import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ChevronLeft, 
  ChevronRight, 
  Star, 
  MapPin, 
  Calendar,
  Clock,
  Users,
  Wifi,
  Car,
  Coffee,
  Shield,
  Phone,
  Mail,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import apiService from '../../services/api';
import Card3D from '../../components/UI/Card3D';
import Button3D from '../../components/UI/Button3D';
import Modal from '../../components/UI/Modal';

interface Facility {
  _id: string;
  name: string;
  description: string;
  location: {
    address: string;
    city: string;
    state?: string;
    zipCode?: string;
  };
  fullAddress: string;
  sports: string[];
  amenities: string[];
  images: Array<{
    url: string;
    description?: string;
    isPrimary: boolean;
  }>;
  priceRange: {
    min: number;
    max: number;
    currency: string;
  };
  priceRangeString: string;
  rating: {
    average: number;
    count: number;
  };
  contactInfo?: {
    phone?: string;
    email?: string;
    website?: string;
  };
  operatingHours?: any;
  courts?: Court[];
}

interface Court {
  _id: string;
  name: string;
  sport: string;
  pricing: {
    basePrice: number;
  };
  images: Array<{
    url: string;
  }>;
  specifications?: {
    surface?: string;
    capacity?: number;
  };
  availability: {
    isActive: boolean;
  };
}

interface BookingFormData {
  courtId: string;
  date: string;
  startTime: string;
  endTime: string;
  customerInfo: {
    name: string;
    email: string;
    phone: string;
  };
  specialRequests: string;
}

const VenueDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [facility, setFacility] = useState<Facility | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedCourt, setSelectedCourt] = useState<Court | null>(null);
  const [bookingForm, setBookingForm] = useState<BookingFormData>({
    courtId: '',
    date: '',
    startTime: '',
    endTime: '',
    customerInfo: {
      name: '',
      email: '',
      phone: ''
    },
    specialRequests: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState({ text: '', type: 'info' });

  useEffect(() => {
    if (id) {
      loadFacility();
    }
  }, [id]);

  useEffect(() => {
    if (user) {
      setBookingForm(prev => ({
        ...prev,
        customerInfo: {
          name: user.name || '',
          email: user.email || '',
          phone: user.phone || ''
        }
      }));
    }
  }, [user]);

  const loadFacility = async () => {
    try {
      setLoading(true);
      const response = await apiService.getFacility(id!);
      if (response.success) {
        setFacility(response.data.facility);
      } else {
        setMessage({ text: 'Facility not found', type: 'error' });
      }
    } catch (error) {
      console.error('Failed to load facility:', error);
      setMessage({ text: 'Failed to load facility details', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const nextImage = () => {
    if (facility?.images.length) {
      setCurrentImageIndex((prev) => (prev + 1) % facility.images.length);
    }
  };

  const prevImage = () => {
    if (facility?.images.length) {
      setCurrentImageIndex((prev) => (prev - 1 + facility.images.length) % facility.images.length);
    }
  };

  const handleBookNow = (court: Court) => {
    if (!user) {
      navigate('/login');
      return;
    }
    
    setSelectedCourt(court);
    setBookingForm(prev => ({
      ...prev,
      courtId: court._id
    }));
    setShowBookingModal(true);
  };

  const handleBookingFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    if (name.startsWith('customerInfo.')) {
      const field = name.split('.')[1];
      setBookingForm(prev => ({
        ...prev,
        customerInfo: {
          ...prev.customerInfo,
          [field]: value
        }
      }));
    } else {
      setBookingForm(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const generateTimeSlots = () => {
    const slots = [];
    for (let hour = 6; hour <= 22; hour++) {
      const startTime = `${hour.toString().padStart(2, '0')}:00`;
      const endTime = `${(hour + 1).toString().padStart(2, '0')}:00`;
      slots.push({ start: startTime, end: endTime, label: `${startTime} - ${endTime}` });
    }
    return slots;
  };

  const calculatePrice = () => {
    if (!selectedCourt || !bookingForm.startTime || !bookingForm.endTime) return 0;
    
    const startHour = parseInt(bookingForm.startTime.split(':')[0]);
    const endHour = parseInt(bookingForm.endTime.split(':')[0]);
    const duration = endHour - startHour;
    
    return selectedCourt.pricing.basePrice * duration;
  };

  const handleSubmitBooking = async () => {
    try {
      setIsSubmitting(true);
      setMessage({ text: '', type: 'info' });

      // Validation
      if (!bookingForm.date) {
        setMessage({ text: 'Please select a date', type: 'error' });
        return;
      }
      if (!bookingForm.startTime || !bookingForm.endTime) {
        setMessage({ text: 'Please select time slots', type: 'error' });
        return;
      }
      if (!bookingForm.customerInfo.name || !bookingForm.customerInfo.email || !bookingForm.customerInfo.phone) {
        setMessage({ text: 'Please fill in all customer information', type: 'error' });
        return;
      }

      // Ensure end time is after start time
      if (bookingForm.startTime >= bookingForm.endTime) {
        setMessage({ text: 'End time must be after start time', type: 'error' });
        return;
      }

      // Ensure booking is not in the past
      const bookingDate = new Date(bookingForm.date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (bookingDate < today) {
        setMessage({ text: 'Cannot book for past dates', type: 'error' });
        return;
      }

      const bookingData = {
        facilityId: facility!._id,
        courtId: bookingForm.courtId,
        bookingDetails: {
          date: bookingForm.date,
          startTime: bookingForm.startTime,
          endTime: bookingForm.endTime
        },
        customerInfo: bookingForm.customerInfo,
        specialRequests: bookingForm.specialRequests
      };

      const response = await apiService.createBooking(bookingData);
      
      if (response.success) {
        setMessage({ text: 'Booking created successfully!', type: 'success' });
        setShowBookingModal(false);
        // Reset form
        setBookingForm({
          courtId: '',
          date: '',
          startTime: '',
          endTime: '',
          customerInfo: {
            name: user?.name || '',
            email: user?.email || '',
            phone: user?.phone || ''
          },
          specialRequests: ''
        });
        
        // Redirect to bookings page
        setTimeout(() => {
          navigate('/my-bookings');
        }, 2000);
      } else {
        setMessage({ text: response.message || 'Failed to create booking', type: 'error' });
      }
    } catch (error: any) {
      console.error('Booking error:', error);
      setMessage({ text: error.message || 'Failed to create booking', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getAmenityIcon = (amenity: string) => {
    switch (amenity.toLowerCase()) {
      case 'wifi': return Wifi;
      case 'parking': return Car;
      case 'cafeteria': return Coffee;
      case 'locker rooms': return Shield;
      default: return Users;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!facility) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
        <div className="text-white text-xl">Facility not found</div>
      </div>
    );
  }

  const timeSlots = generateTimeSlots();
  const totalPrice = calculatePrice();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Global Messages */}
        {message.text && !showBookingModal && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`p-4 mb-6 rounded-lg flex items-center gap-2 ${
              message.type === 'success' ? 'bg-green-500/20 text-green-400' :
              message.type === 'error' ? 'bg-red-500/20 text-red-400' :
              'bg-cyan-500/20 text-cyan-400'
            }`}
          >
            {message.type === 'success' && <CheckCircle className="w-5 h-5" />}
            {message.type === 'error' && <AlertCircle className="w-5 h-5" />}
            {message.text}
          </motion.div>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Image Gallery */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <Card3D className="overflow-hidden">
                <div className="relative h-96">
                  <img
                    src={facility.images[currentImageIndex]?.url || 'https://placehold.co/800x400/1F2937/D1D5DB?text=No+Image'}
                    alt={facility.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = 'https://placehold.co/800x400/1F2937/D1D5DB?text=No+Image';
                    }}
                  />
                  
                  {facility.images.length > 1 && (
                    <>
                      <button
                        onClick={prevImage}
                        className="absolute left-4 top-1/2 transform -translate-y-1/2 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors duration-200"
                      >
                        <ChevronLeft className="w-6 h-6" />
                      </button>
                      <button
                        onClick={nextImage}
                        className="absolute right-4 top-1/2 transform -translate-y-1/2 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors duration-200"
                      >
                        <ChevronRight className="w-6 h-6" />
                      </button>
                    </>
                  )}

                  <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
                    {facility.images.map((_, index) => (
                      <button
                        key={index}
                        onClick={() => setCurrentImageIndex(index)}
                        className={`w-3 h-3 rounded-full transition-colors duration-200 ${
                          index === currentImageIndex ? 'bg-cyan-400' : 'bg-white/50'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </Card3D>
            </motion.div>

            {/* Facility Info */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              <Card3D className="p-8">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h1 className="text-3xl font-bold text-white mb-2">{facility.name}</h1>
                    <div className="flex items-center text-gray-400 mb-2">
                      <MapPin className="w-4 h-4 mr-1" />
                      <span>{facility.fullAddress}</span>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-1">
                        <Star className="w-4 h-4 text-yellow-400 fill-current" />
                        <span className="text-white font-medium">{facility.rating.average.toFixed(1)}</span>
                        <span className="text-gray-400">({facility.rating.count} reviews)</span>
                      </div>
                      <span className="text-cyan-400 font-bold text-xl">{facility.priceRangeString}</span>
                    </div>
                  </div>
                </div>

                <p className="text-gray-300 mb-6 leading-relaxed">
                  {facility.description}
                </p>

                {/* Sports */}
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-white mb-3">Available Sports</h3>
                  <div className="flex flex-wrap gap-2">
                    {facility.sports.map((sport) => (
                      <span
                        key={sport}
                        className="px-3 py-1 bg-cyan-500/20 text-cyan-400 rounded-full text-sm"
                      >
                        {sport}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Amenities */}
                <div>
                  <h3 className="text-lg font-semibold text-white mb-3">Amenities</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {facility.amenities.map((amenity) => {
                      const Icon = getAmenityIcon(amenity);
                      return (
                        <div key={amenity} className="flex items-center space-x-2">
                          <Icon className="w-4 h-4 text-cyan-400" />
                          <span className="text-gray-300 text-sm">{amenity}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </Card3D>
            </motion.div>

            {/* Courts */}
            {facility.courts && facility.courts.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
              >
                <Card3D className="p-8">
                  <h2 className="text-2xl font-bold text-white mb-6">Available Courts</h2>
                  <div className="space-y-4">
                    {facility.courts.map((court) => (
                      <div
                        key={court._id}
                        className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg border border-gray-600/30"
                      >
                        <div className="flex items-center space-x-4">
                          <img
                            src={court.images[0]?.url || 'https://placehold.co/150x150/1F2937/D1D5DB?text=C'}
                            alt={court.name}
                            className="w-16 h-16 rounded-lg object-cover"
                            onError={(e) => {
                              e.currentTarget.src = 'https://placehold.co/150x150/1F2937/D1D5DB?text=C';
                            }}
                          />
                          <div>
                            <h3 className="text-white font-semibold">{court.name}</h3>
                            <p className="text-gray-400 text-sm">{court.sport}</p>
                            {court.specifications && (
                              <p className="text-gray-500 text-xs">
                                {court.specifications.surface && `${court.specifications.surface} • `}
                                {court.specifications.capacity && `Capacity: ${court.specifications.capacity}`}
                              </p>
                            )}
                            <div className="flex items-center mt-1">
                              <span className={`px-2 py-1 text-xs rounded-full ${
                                court.availability.isActive 
                                  ? 'bg-green-500/20 text-green-400' 
                                  : 'bg-red-500/20 text-red-400'
                              }`}>
                                {court.availability.isActive ? 'Available' : 'Unavailable'}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-cyan-400 font-bold text-lg">
                            ${court.pricing.basePrice}/hour
                          </div>
                          <Button3D
                            size="sm"
                            onClick={() => handleBookNow(court)}
                            disabled={!court.availability.isActive}
                          >
                            Book Now
                          </Button3D>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card3D>
              </motion.div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Book */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
            >
              <Card3D className="p-6 sticky top-24">
                <h3 className="text-xl font-bold text-white mb-4">Quick Book</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Select Date
                    </label>
                    <input
                      type="date"
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full px-3 py-2 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Select Time
                    </label>
                    <select className="w-full px-3 py-2 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300">
                      <option value="">Choose time slot</option>
                      {timeSlots.slice(0, 10).map((slot) => (
                        <option key={slot.start} value={slot.start}>
                          {slot.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Button3D
                    className="w-full"
                    onClick={() => {
                      if (!user) {
                        navigate('/login');
                        return;
                      }
                      if (facility.courts && facility.courts.length > 0) {
                        handleBookNow(facility.courts[0]);
                      }
                    }}
                  >
                    <Calendar className="w-4 h-4 mr-2" />
                    Book Now
                  </Button3D>
                </div>
              </Card3D>
            </motion.div>

            {/* Contact Info */}
            {facility.contactInfo && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
              >
                <Card3D className="p-6">
                  <h3 className="text-xl font-bold text-white mb-4">Contact Info</h3>
                  <div className="space-y-3 text-gray-300">
                    <div className="flex items-center">
                      <MapPin className="w-4 h-4 text-cyan-400 mr-3" />
                      <span className="text-sm">{facility.fullAddress}</span>
                    </div>
                    {facility.contactInfo.phone && (
                      <div className="flex items-center">
                        <Phone className="w-4 h-4 text-cyan-400 mr-3" />
                        <span className="text-sm">{facility.contactInfo.phone}</span>
                      </div>
                    )}
                    {facility.contactInfo.email && (
                      <div className="flex items-center">
                        <Mail className="w-4 h-4 text-cyan-400 mr-3" />
                        <span className="text-sm">{facility.contactInfo.email}</span>
                      </div>
                    )}
                  </div>
                </Card3D>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      <Modal
        isOpen={showBookingModal}
        onClose={() => setShowBookingModal(false)}
        title={`Book ${selectedCourt?.name}`}
        size="lg"
      >
        <div className="space-y-6">
          {message.text && (
            <div className={`p-3 rounded-lg flex items-center gap-2 ${
              message.type === 'success' ? 'bg-green-500/20 text-green-400' :
              message.type === 'error' ? 'bg-red-500/20 text-red-400' :
              'bg-cyan-500/20 text-cyan-400'
            }`}>
              {message.type === 'success' && <CheckCircle className="w-4 h-4" />}
              {message.type === 'error' && <AlertCircle className="w-4 h-4" />}
              {message.text}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Date *
              </label>
              <input
                type="date"
                name="date"
                value={bookingForm.date}
                onChange={handleBookingFormChange}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-3 py-2 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Sport
              </label>
              <input
                type="text"
                value={selectedCourt?.sport || ''}
                className="w-full px-3 py-2 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white cursor-not-allowed"
                disabled
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Start Time *
              </label>
              <select
                name="startTime"
                value={bookingForm.startTime}
                onChange={handleBookingFormChange}
                className="w-full px-3 py-2 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
                required
              >
                <option value="">Select start time</option>
                {timeSlots.map((slot) => (
                  <option key={slot.start} value={slot.start}>
                    {slot.start}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                End Time *
              </label>
              <select
                name="endTime"
                value={bookingForm.endTime}
                onChange={handleBookingFormChange}
                className="w-full px-3 py-2 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
                required
              >
                <option value="">Select end time</option>
                {timeSlots.map((slot) => (
                  <option key={slot.end} value={slot.end}>
                    {slot.end}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Name *
              </label>
              <input
                type="text"
                name="customerInfo.name"
                value={bookingForm.customerInfo.name}
                onChange={handleBookingFormChange}
                className="w-full px-3 py-2 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
                placeholder="Your name"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Email *
              </label>
              <input
                type="email"
                name="customerInfo.email"
                value={bookingForm.customerInfo.email}
                onChange={handleBookingFormChange}
                className="w-full px-3 py-2 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
                placeholder="your@email.com"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Phone *
            </label>
            <input
              type="tel"
              name="customerInfo.phone"
              value={bookingForm.customerInfo.phone}
              onChange={handleBookingFormChange}
              className="w-full px-3 py-2 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
              placeholder="Your phone number"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Special Requests (Optional)
            </label>
            <textarea
              name="specialRequests"
              value={bookingForm.specialRequests}
              onChange={handleBookingFormChange}
              rows={3}
              className="w-full px-3 py-2 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
              placeholder="Any special requests or notes..."
            />
          </div>

          {totalPrice > 0 && (
            <div className="p-4 bg-cyan-500/20 rounded-lg border border-cyan-500/30">
              <div className="flex justify-between items-center text-cyan-400">
                <span className="font-medium">Total Price:</span>
                <span className="text-xl font-bold">${totalPrice}</span>
              </div>
            </div>
          )}

          <div className="flex space-x-4">
            <Button3D
              variant="secondary"
              className="flex-1"
              onClick={() => setShowBookingModal(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button3D>
            <Button3D
              className="flex-1"
              onClick={handleSubmitBooking}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Booking...' : 'Confirm Booking'}
            </Button3D>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default VenueDetails;
