import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Calendar, 
  Clock, 
  User, 
  MapPin, 
  Filter,
  Search,
  CheckCircle,
  XCircle,
  AlertCircle,
  Phone,
  Mail
} from 'lucide-react';
import { mockBookings, mockFacilities, mockUsers } from '../../data/mockData';
import { useAuth } from '../../context/AuthContext';
import Card3D from '../../components/UI/Card3D';
import Button3D from '../../components/UI/Button3D';
import Modal from '../../components/UI/Modal';

const OwnerBookings: React.FC = () => {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  // Get owner's facilities and their bookings
  const ownerFacilities = mockFacilities.filter(f => f.ownerId === user?.id);
  const ownerBookings = mockBookings.filter(booking => 
    ownerFacilities.some(facility => facility.id === booking.facilityId)
  );

  const getBookingDetails = (booking: any) => {
    const facility = mockFacilities.find(f => f.id === booking.facilityId);
    const customer = mockUsers.find(u => u.id === booking.userId);
    return { facility, customer };
  };

  const filteredBookings = ownerBookings.filter(booking => {
    const { facility, customer } = getBookingDetails(booking);
    const matchesSearch = 
      facility?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customer?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customer?.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || booking.status === filterStatus;
    
    return matchesSearch && matchesStatus;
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

  const handleViewDetails = (booking: any) => {
    setSelectedBooking(booking);
    setShowDetailsModal(true);
  };

  const bookingStats = {
    total: ownerBookings.length,
    confirmed: ownerBookings.filter(b => b.status === 'confirmed').length,
    completed: ownerBookings.filter(b => b.status === 'completed').length,
    cancelled: ownerBookings.filter(b => b.status === 'cancelled').length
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
            Booking Management
          </h1>
          <p className="text-gray-400">
            Manage bookings for all your facilities
          </p>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8"
        >
          {[
            { label: 'Total', value: bookingStats.total, color: 'text-cyan-400' },
            { label: 'Confirmed', value: bookingStats.confirmed, color: 'text-green-400' },
            { label: 'Completed', value: bookingStats.completed, color: 'text-blue-400' },
            { label: 'Cancelled', value: bookingStats.cancelled, color: 'text-red-400' }
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
            >
              <Card3D className="p-4 text-center">
                <div className={`text-2xl font-bold ${stat.color} mb-1`}>{stat.value}</div>
                <div className="text-gray-400 text-sm">{stat.label}</div>
              </Card3D>
            </motion.div>
          ))}
        </motion.div>

        {/* Search and Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mb-8"
        >
          <Card3D className="p-6">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search bookings, customers, facilities..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
                />
              </div>
              <div className="flex items-center space-x-4">
                <Filter className="w-5 h-5 text-gray-400" />
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="px-4 py-3 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
                >
                  <option value="all">All Status</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>
          </Card3D>
        </motion.div>

        {/* Bookings Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          <Card3D className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-800/50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Facility
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Date & Time
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Duration
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-600/30">
                  {filteredBookings.map((booking, index) => {
                    const { facility, customer } = getBookingDetails(booking);
                    return (
                      <motion.tr
                        key={booking.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        className="hover:bg-gray-800/30 transition-colors duration-200"
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <img
                              src={customer?.avatar || 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=150'}
                              alt={customer?.name}
                              className="w-10 h-10 rounded-full mr-3"
                            />
                            <div>
                              <div className="text-sm font-medium text-white">{customer?.name}</div>
                              <div className="text-sm text-gray-400">{customer?.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-white">{facility?.name}</div>
                          <div className="text-sm text-gray-400">{facility?.location}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center text-sm text-white">
                            <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                            {new Date(booking.date).toLocaleDateString()}
                          </div>
                          <div className="flex items-center text-sm text-gray-400">
                            <Clock className="w-4 h-4 mr-2" />
                            {booking.timeSlot}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-white">
                          {booking.duration} hour{booking.duration > 1 ? 's' : ''}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-cyan-400">
                          ${booking.totalPrice}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(booking.status)}`}>
                            {getStatusIcon(booking.status)}
                            <span className="ml-1 capitalize">{booking.status}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <Button3D
                            size="sm"
                            onClick={() => handleViewDetails(booking)}
                          >
                            View Details
                          </Button3D>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {filteredBookings.length === 0 && (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">No bookings found</div>
                <Button3D onClick={() => {
                  setSearchTerm('');
                  setFilterStatus('all');
                }}>
                  Clear Filters
                </Button3D>
              </div>
            )}
          </Card3D>
        </motion.div>
      </div>

      {/* Booking Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title="Booking Details"
        size="lg"
      >
        {selectedBooking && (
          <div className="space-y-6">
            {(() => {
              const { facility, customer } = getBookingDetails(selectedBooking);
              return (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Customer Info */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-white">Customer Information</h3>
                      <div className="flex items-center space-x-3">
                        <img
                          src={customer?.avatar || 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=150'}
                          alt={customer?.name}
                          className="w-12 h-12 rounded-full"
                        />
                        <div>
                          <div className="text-white font-medium">{customer?.name}</div>
                          <div className="text-gray-400 text-sm">{customer?.role}</div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center text-gray-300">
                          <Mail className="w-4 h-4 mr-2 text-gray-400" />
                          <span className="text-sm">{customer?.email}</span>
                        </div>
                        <div className="flex items-center text-gray-300">
                          <Phone className="w-4 h-4 mr-2 text-gray-400" />
                          <span className="text-sm">{customer?.phone || 'Not provided'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Booking Info */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-white">Booking Information</h3>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-gray-400">Booking ID:</span>
                          <span className="text-white">{selectedBooking.id}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Date:</span>
                          <span className="text-white">{new Date(selectedBooking.date).toLocaleDateString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Time:</span>
                          <span className="text-white">{selectedBooking.timeSlot}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Duration:</span>
                          <span className="text-white">{selectedBooking.duration} hour{selectedBooking.duration > 1 ? 's' : ''}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Total Amount:</span>
                          <span className="text-cyan-400 font-bold">${selectedBooking.totalPrice}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Status:</span>
                          <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(selectedBooking.status)}`}>
                            {getStatusIcon(selectedBooking.status)}
                            <span className="ml-1 capitalize">{selectedBooking.status}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Facility Info */}
                  <div className="border-t border-gray-600/30 pt-6">
                    <h3 className="text-lg font-semibold text-white mb-4">Facility Details</h3>
                    <div className="flex items-start space-x-4">
                      <img
                        src={facility?.images[0] || 'https://images.pexels.com/photos/1552252/pexels-photo-1552252.jpeg?auto=compress&cs=tinysrgb&w=800'}
                        alt={facility?.name}
                        className="w-20 h-20 rounded-lg object-cover"
                      />
                      <div className="flex-1">
                        <h4 className="text-white font-medium mb-2">{facility?.name}</h4>
                        <div className="flex items-center text-gray-400 mb-2">
                          <MapPin className="w-4 h-4 mr-1" />
                          <span className="text-sm">{facility?.location}</span>
                        </div>
                        <p className="text-gray-400 text-sm">{facility?.description}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex space-x-4">
                    <Button3D
                      variant="secondary"
                      className="flex-1"
                      onClick={() => setShowDetailsModal(false)}
                    >
                      Close
                    </Button3D>
                    {selectedBooking.status === 'confirmed' && (
                      <Button3D variant="danger" className="flex-1">
                        Cancel Booking
                      </Button3D>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default OwnerBookings;