import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Grid, 
  List, 
  Filter,
  X,
  CheckCircle,
  AlertCircle,
  XCircle
} from 'lucide-react';
import { mockBookings, mockFacilities, mockCourts } from '../../data/mockData';
import Card3D from '../../components/UI/Card3D';
import Button3D from '../../components/UI/Button3D';
import Modal from '../../components/UI/Modal';

const MyBookings: React.FC = () => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<string | null>(null);

  const getBookingDetails = (booking: any) => {
    const facility = mockFacilities.find(f => f.id === booking.facilityId);
    const court = mockCourts.find(c => c.id === booking.courtId);
    return { facility, court };
  };

  const filteredBookings = mockBookings.filter(booking => {
    if (filterStatus === 'all') return true;
    return booking.status === filterStatus;
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'cancelled':
        return <XCircle className="w-4 h-4 text-red-400" />;
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-blue-400" />;
      default:
        return <AlertCircle className="w-4 h-4 text-yellow-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'cancelled':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'completed':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      default:
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
    }
  };

  const handleCancelBooking = (bookingId: string) => {
    setSelectedBooking(bookingId);
    setShowCancelModal(true);
  };

  const confirmCancelBooking = () => {
    // Handle booking cancellation
    setShowCancelModal(false);
    setSelectedBooking(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-4">
            My Bookings
          </h1>
          <p className="text-gray-400">
            Manage your sports facility bookings
          </p>
        </motion.div>

        {/* Filters and View Toggle */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mb-8"
        >
          <Card3D className="p-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex items-center space-x-4">
                <Filter className="w-5 h-5 text-gray-400" />
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="px-4 py-2 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
                >
                  <option value="all">All Bookings</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              
              <div className="flex border border-gray-600/50 rounded-lg overflow-hidden">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-3 transition-all duration-200 ${
                    viewMode === 'grid' 
                      ? 'bg-cyan-500 text-white' 
                      : 'bg-gray-800/50 text-gray-400 hover:text-white'
                  }`}
                >
                  <Grid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-3 transition-all duration-200 ${
                    viewMode === 'list' 
                      ? 'bg-cyan-500 text-white' 
                      : 'bg-gray-800/50 text-gray-400 hover:text-white'
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </Card3D>
        </motion.div>

        {/* Bookings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <div className={`grid gap-6 ${
            viewMode === 'grid' 
              ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' 
              : 'grid-cols-1'
          }`}>
            {filteredBookings.map((booking, index) => {
              const { facility, court } = getBookingDetails(booking);
              
              return (
                <motion.div
                  key={booking.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                >
                  <Card3D className={`overflow-hidden ${
                    viewMode === 'list' ? 'flex' : ''
                  }`}>
                    <div className={`relative ${
                      viewMode === 'list' ? 'w-48 h-32' : 'h-48'
                    }`}>
                      <img
                        src={facility?.images[0] || 'https://images.pexels.com/photos/1552252/pexels-photo-1552252.jpeg?auto=compress&cs=tinysrgb&w=800'}
                        alt={facility?.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      <div className="absolute top-3 right-3">
                        <div className={`flex items-center space-x-1 px-2 py-1 rounded-full border ${getStatusColor(booking.status)}`}>
                          {getStatusIcon(booking.status)}
                          <span className="text-xs font-medium capitalize">{booking.status}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="p-6 flex-1">
                      <h3 className="text-xl font-bold text-white mb-2">
                        {facility?.name || 'Unknown Facility'}
                      </h3>
                      <p className="text-cyan-400 font-medium mb-3">
                        {court?.name || 'Unknown Court'}
                      </p>
                      
                      <div className="space-y-2 mb-4">
                        <div className="flex items-center text-gray-300 text-sm">
                          <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                          <span>{new Date(booking.date).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center text-gray-300 text-sm">
                          <Clock className="w-4 h-4 mr-2 text-gray-400" />
                          <span>{booking.timeSlot}</span>
                        </div>
                        <div className="flex items-center text-gray-300 text-sm">
                          <MapPin className="w-4 h-4 mr-2 text-gray-400" />
                          <span>{facility?.location || 'Unknown Location'}</span>
                        </div>
                      </div>
                      
                      <div className="flex justify-between items-center mb-4">
                        <span className="text-gray-400 text-sm">Total Price</span>
                        <span className="text-cyan-400 font-bold text-lg">${booking.totalPrice}</span>
                      </div>
                      
                      <div className="flex space-x-2">
                        {booking.status === 'confirmed' && (
                          <Button3D
                            variant="danger"
                            size="sm"
                            className="flex-1"
                            onClick={() => handleCancelBooking(booking.id)}
                          >
                            Cancel
                          </Button3D>
                        )}
                        <Button3D
                          variant="secondary"
                          size="sm"
                          className="flex-1"
                        >
                          View Details
                        </Button3D>
                      </div>
                    </div>
                  </Card3D>
                </motion.div>
              );
            })}
          </div>

          {filteredBookings.length === 0 && (
            <div className="text-center py-12">
              <div className="text-gray-400 mb-4">No bookings found</div>
              <Button3D onClick={() => setFilterStatus('all')}>
                Show All Bookings
              </Button3D>
            </div>
          )}
        </motion.div>
      </div>

      {/* Cancel Booking Modal */}
      <Modal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        title="Cancel Booking"
      >
        <div className="space-y-6">
          <div className="text-center">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <XCircle className="w-8 h-8 text-red-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Cancel Booking?</h3>
            <p className="text-gray-400">
              Are you sure you want to cancel this booking? This action cannot be undone.
            </p>
          </div>
          
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-yellow-400 mt-0.5" />
              <div>
                <h4 className="text-yellow-400 font-medium mb-1">Cancellation Policy</h4>
                <p className="text-gray-300 text-sm">
                  Cancellations made 24 hours before the booking time are eligible for a full refund.
                </p>
              </div>
            </div>
          </div>

          <div className="flex space-x-4">
            <Button3D
              variant="secondary"
              className="flex-1"
              onClick={() => setShowCancelModal(false)}
            >
              Keep Booking
            </Button3D>
            <Button3D
              variant="danger"
              className="flex-1"
              onClick={confirmCancelBooking}
            >
              Cancel Booking
            </Button3D>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default MyBookings;