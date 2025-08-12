import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  TrendingUp, 
  Calendar, 
  DollarSign, 
  Users, 
  Building,
  Clock,
  Star,
  ArrowUp,
  ArrowDown,
  MoreVertical
} from 'lucide-react';
import { mockFacilities, mockBookings } from '../../data/mockData';
import { useAuth } from '../../context/AuthContext';
import Card3D from '../../components/UI/Card3D';
import Button3D from '../../components/UI/Button3D';

const OwnerDashboard: React.FC = () => {
  const { user } = useAuth();
  const [selectedPeriod, setSelectedPeriod] = useState('week');

  // Mock data for owner's facilities
  const ownerFacilities = mockFacilities.filter(f => f.ownerId === user?.id);
  const ownerBookings = mockBookings.filter(booking => 
    ownerFacilities.some(facility => facility.id === booking.facilityId)
  );

  const totalRevenue = ownerBookings.reduce((sum, booking) => sum + booking.totalPrice, 0);
  const totalBookings = ownerBookings.length;
  const averageRating = ownerFacilities.reduce((sum, facility) => sum + facility.rating, 0) / ownerFacilities.length;

  const stats = [
    {
      title: 'Total Revenue',
      value: `$${totalRevenue.toLocaleString()}`,
      change: '+12.5%',
      trend: 'up',
      icon: DollarSign,
      color: 'text-green-400'
    },
    {
      title: 'Total Bookings',
      value: totalBookings.toString(),
      change: '+8.2%',
      trend: 'up',
      icon: Calendar,
      color: 'text-blue-400'
    },
    {
      title: 'Active Facilities',
      value: ownerFacilities.length.toString(),
      change: '0%',
      trend: 'neutral',
      icon: Building,
      color: 'text-cyan-400'
    },
    {
      title: 'Average Rating',
      value: averageRating.toFixed(1),
      change: '+0.3',
      trend: 'up',
      icon: Star,
      color: 'text-yellow-400'
    }
  ];

  const recentBookings = ownerBookings.slice(0, 5);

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
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
                Owner Dashboard
              </h1>
              <p className="text-gray-400">
                Welcome back, {user?.name}! Here's your business overview.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="px-4 py-2 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
              >
                <option value="week">This Week</option>
                <option value="month">This Month</option>
                <option value="quarter">This Quarter</option>
                <option value="year">This Year</option>
              </select>
            </div>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
        >
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
              >
                <Card3D className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className={`p-3 rounded-xl bg-gradient-to-r from-gray-700/50 to-gray-800/50`}>
                      <Icon className={`w-6 h-6 ${stat.color}`} />
                    </div>
                    <div className={`flex items-center text-sm ${
                      stat.trend === 'up' ? 'text-green-400' : 
                      stat.trend === 'down' ? 'text-red-400' : 'text-gray-400'
                    }`}>
                      {stat.trend === 'up' && <ArrowUp className="w-4 h-4 mr-1" />}
                      {stat.trend === 'down' && <ArrowDown className="w-4 h-4 mr-1" />}
                      <span>{stat.change}</span>
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-white mb-1">{stat.value}</div>
                  <div className="text-gray-400 text-sm">{stat.title}</div>
                </Card3D>
              </motion.div>
            );
          })}
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Recent Bookings */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="lg:col-span-2"
          >
            <Card3D className="p-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-white">Recent Bookings</h2>
                <Button3D size="sm" variant="secondary">
                  View All
                </Button3D>
              </div>
              
              <div className="space-y-4">
                {recentBookings.map((booking) => {
                  const facility = ownerFacilities.find(f => f.id === booking.facilityId);
                  return (
                    <div
                      key={booking.id}
                      className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg border border-gray-600/30 hover:border-cyan-500/30 transition-all duration-300"
                    >
                      <div className="flex items-center space-x-4">
                        <img
                          src={facility?.images[0] || 'https://images.pexels.com/photos/1552252/pexels-photo-1552252.jpeg?auto=compress&cs=tinysrgb&w=800'}
                          alt={facility?.name}
                          className="w-12 h-12 rounded-lg object-cover"
                        />
                        <div>
                          <h3 className="text-white font-medium">{facility?.name}</h3>
                          <div className="flex items-center text-gray-400 text-sm">
                            <Calendar className="w-3 h-3 mr-1" />
                            <span>{new Date(booking.date).toLocaleDateString()}</span>
                            <span className="mx-2">•</span>
                            <Clock className="w-3 h-3 mr-1" />
                            <span>{booking.timeSlot}</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-cyan-400 font-bold">${booking.totalPrice}</div>
                        <div className={`text-xs px-2 py-1 rounded-full ${
                          booking.status === 'confirmed' 
                            ? 'bg-green-500/20 text-green-400' 
                            : booking.status === 'completed'
                            ? 'bg-blue-500/20 text-blue-400'
                            : 'bg-red-500/20 text-red-400'
                        }`}>
                          {booking.status}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card3D>
          </motion.div>

          {/* Quick Actions & Facilities */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              <Card3D className="p-6">
                <h3 className="text-lg font-bold text-white mb-4">Quick Actions</h3>
                <div className="space-y-3">
                  <Button3D className="w-full justify-start" size="sm">
                    <Building className="w-4 h-4 mr-2" />
                    Add New Facility
                  </Button3D>
                  <Button3D className="w-full justify-start" size="sm" variant="secondary">
                    <Calendar className="w-4 h-4 mr-2" />
                    View Calendar
                  </Button3D>
                  <Button3D className="w-full justify-start" size="sm" variant="secondary">
                    <TrendingUp className="w-4 h-4 mr-2" />
                    Analytics
                  </Button3D>
                </div>
              </Card3D>
            </motion.div>

            {/* My Facilities */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              <Card3D className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-white">My Facilities</h3>
                  <button className="text-gray-400 hover:text-white transition-colors duration-200">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
                
                <div className="space-y-3">
                  {ownerFacilities.slice(0, 3).map((facility) => (
                    <div
                      key={facility.id}
                      className="flex items-center space-x-3 p-3 bg-gray-800/30 rounded-lg"
                    >
                      <img
                        src={facility.images[0]}
                        alt={facility.name}
                        className="w-10 h-10 rounded-lg object-cover"
                      />
                      <div className="flex-1">
                        <h4 className="text-white text-sm font-medium">{facility.name}</h4>
                        <div className="flex items-center text-xs text-gray-400">
                          <Star className="w-3 h-3 mr-1 text-yellow-400" />
                          <span>{facility.rating}</span>
                          <span className="mx-1">•</span>
                          <span className={`px-1 py-0.5 rounded text-xs ${
                            facility.status === 'approved' 
                              ? 'bg-green-500/20 text-green-400' 
                              : facility.status === 'pending'
                              ? 'bg-yellow-500/20 text-yellow-400'
                              : 'bg-red-500/20 text-red-400'
                          }`}>
                            {facility.status}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                
                <Button3D size="sm" variant="secondary" className="w-full mt-4">
                  View All Facilities
                </Button3D>
              </Card3D>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OwnerDashboard;