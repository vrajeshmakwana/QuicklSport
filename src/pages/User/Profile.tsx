import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  User, 
  Mail, 
  Phone, 
  Camera, 
  Edit3, 
  Save, 
  X,
  Calendar,
  Trophy,
  Star,
  MapPin,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import apiService from '../../services/api';
import Button3D from '../../components/UI/Button3D';
import Card3D from '../../components/UI/Card3D';

interface UserStats {
  totalBookings: number;
  completedBookings: number;
  upcomingBookings: number;
  totalSpent: number;
  memberSince: Date;
}

interface ProfileFormData {
  name: string;
  email: string;
  phone: string;
  avatar: string;
}

const Profile: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');
  const [formData, setFormData] = useState<ProfileFormData>({
    name: '',
    email: '',
    phone: '',
    avatar: ''
  });
  const [stats, setStats] = useState<UserStats | null>(null);
  const [bookings, setBookings] = useState([]);
  const [message, setMessage] = useState({ text: '', type: 'info' });
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingStats, setIsLoadingStats] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize form data when user data changes
  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        avatar: user.avatar || ''
      });
    }
  }, [user]);

  // Load user stats
  useEffect(() => {
    if (activeTab === 'stats') {
      loadUserStats();
    } else if (activeTab === 'bookings') {
      loadRecentBookings();
    }
  }, [activeTab]);

  const loadUserStats = async () => {
    try {
      setIsLoadingStats(true);
      const response = await apiService.get('/users/stats');
      if (response.success) {
        setStats(response.data.stats);
      }
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setIsLoadingStats(false);
    }
  };

  const loadRecentBookings = async () => {
    try {
      const response = await apiService.getMyBookings({ limit: 5 });
      if (response.success) {
        setBookings(response.data.bookings);
      }
    } catch (error) {
      console.error('Failed to load bookings:', error);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSave = async () => {
    setIsSaving(true);
    setMessage({ text: '', type: 'info' });
    
    try {
      const response = await apiService.updateProfile(formData);
      if (response.success) {
        setMessage({ text: 'Profile updated successfully!', type: 'success' });
        setIsEditing(false);
        await refreshUser(); // Refresh user data in context
      } else {
        setMessage({ text: response.message || 'Failed to update profile', type: 'error' });
      }
    } catch (error: any) {
      console.error('Error saving profile:', error);
      setMessage({ text: error.message || 'Failed to save profile. Please try again.', type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };
  
  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setMessage({ text: 'Please select a valid image file', type: 'error' });
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setMessage({ text: 'Image size must be less than 10MB', type: 'error' });
      return;
    }

    setMessage({ text: 'Uploading avatar...', type: 'info' });

    try {
      const response = await apiService.uploadAvatar(file);
      if (response.success) {
        const newFormData = { ...formData, avatar: response.data.url };
        setFormData(newFormData);
        
        // Auto-save the avatar
        await apiService.updateProfile({ avatar: response.data.url });
        await refreshUser();
        
        setMessage({ text: 'Avatar updated successfully!', type: 'success' });
      } else {
        setMessage({ text: response.message || 'Failed to upload avatar', type: 'error' });
      }
    } catch (error: any) {
      console.error('Avatar upload error:', error);
      setMessage({ text: error.message || 'Failed to upload avatar', type: 'error' });
    }
  };

  const statsData = stats ? [
    { label: 'Total Bookings', value: stats.totalBookings, icon: Calendar },
    { label: 'Completed', value: stats.completedBookings, icon: Trophy },
    { label: 'Total Spent', value: `$${stats.totalSpent}`, icon: Star },
    { label: 'Upcoming', value: stats.upcomingBookings, icon: MapPin },
  ] : [];

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black pt-20 font-inter">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-4">
            My Profile
          </h1>
          <p className="text-gray-400">
            Manage your account settings and view your activity
          </p>
        </motion.div>

        {message.text && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`p-4 mb-6 rounded-lg flex items-center gap-2 ${
              message.type === 'success' 
                ? 'bg-green-500/20 text-green-400' 
                : message.type === 'error'
                ? 'bg-red-500/20 text-red-400'
                : 'bg-cyan-500/20 text-cyan-400'
            }`}
          >
            {message.type === 'success' && <CheckCircle className="w-5 h-5" />}
            {message.type === 'error' && <AlertCircle className="w-5 h-5" />}
            {message.text}
          </motion.div>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-1"
          >
            <Card3D className="p-8 text-center">
              <div className="relative inline-block mb-6">
                <img
                  src={formData.avatar || 'https://placehold.co/150x150/1F2937/D1D5DB?text=U'}
                  alt={formData.name}
                  className="w-32 h-32 rounded-full border-4 border-cyan-500/30 object-cover"
                  onError={(e) => {
                    e.currentTarget.src = 'https://placehold.co/150x150/1F2937/D1D5DB?text=U';
                  }}
                />
                
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImageChange}
                  accept="image/*"
                  className="hidden"
                />

                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-2 right-2 p-2 bg-cyan-500 text-white rounded-full hover:bg-cyan-600 transition-colors duration-200"
                >
                  <Camera className="w-4 h-4" />
                </motion.button>
              </div>

              <h2 className="text-2xl font-bold text-white mb-2">{formData.name}</h2>
              <p className="text-gray-400 mb-4">{formData.email}</p>
              <div className="inline-flex items-center px-3 py-1 bg-cyan-500/20 text-cyan-400 rounded-full text-sm">
                <span className="capitalize">{user.role.replace('_', ' ')}</span>
              </div>

              <div className="mt-6">
                <Button3D
                  onClick={() => setIsEditing(!isEditing)}
                  className="w-full"
                  disabled={isSaving}
                >
                  {isEditing ? (
                    <>
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </>
                  ) : (
                    <>
                      <Edit3 className="w-4 h-4 mr-2" />
                      Edit Profile
                    </>
                  )}
                </Button3D>
              </div>
            </Card3D>
          </motion.div>

          <div className="lg:col-span-2 space-y-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              <Card3D className="p-2">
                <div className="flex space-x-1">
                  {[
                    { id: 'profile', label: 'Profile Details' },
                    { id: 'stats', label: 'Statistics' },
                    { id: 'bookings', label: 'Recent Bookings' }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex-1 px-4 py-3 rounded-lg font-medium transition-all duration-300 ${
                        activeTab === tab.id
                          ? 'bg-gradient-to-r from-cyan-500 to-green-500 text-white shadow-lg'
                          : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </Card3D>
            </motion.div>

            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              {activeTab === 'profile' && (
                <Card3D className="p-8">
                  <h3 className="text-xl font-bold text-white mb-6">Profile Information</h3>
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Full Name
                        </label>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                          <input
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleInputChange}
                            disabled={!isEditing || isSaving}
                            className={`w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 transition-all duration-300 ${
                              isEditing 
                                ? 'focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20' 
                                : 'cursor-not-allowed opacity-75'
                            }`}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Email
                        </label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                          <input
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleInputChange}
                            disabled={!isEditing || isSaving}
                            className={`w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 transition-all duration-300 ${
                              isEditing 
                                ? 'focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20' 
                                : 'cursor-not-allowed opacity-75'
                            }`}
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Phone Number
                      </label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                          type="tel"
                          name="phone"
                          value={formData.phone}
                          onChange={handleInputChange}
                          disabled={!isEditing || isSaving}
                          className={`w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 transition-all duration-300 ${
                            isEditing 
                              ? 'focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20' 
                              : 'cursor-not-allowed opacity-75'
                          }`}
                        />
                      </div>
                    </div>

                    {isEditing && (
                      <div className="flex space-x-4">
                        <Button3D onClick={handleSave} className="flex-1" disabled={isSaving}>
                          <Save className="w-4 h-4 mr-2" />
                          {isSaving ? 'Saving...' : 'Save Changes'}
                        </Button3D>
                        <Button3D 
                          variant="secondary" 
                          onClick={() => setIsEditing(false)}
                          className="flex-1"
                          disabled={isSaving}
                        >
                          Cancel
                        </Button3D>
                      </div>
                    )}
                  </div>
                </Card3D>
              )}

              {activeTab === 'stats' && (
                <div className="space-y-6">
                  {isLoadingStats ? (
                    <Card3D className="p-8 text-center">
                      <div className="text-gray-400">Loading statistics...</div>
                    </Card3D>
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {statsData.map((stat, index) => {
                        const Icon = stat.icon;
                        return (
                          <motion.div
                            key={stat.label}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, delay: index * 0.1 }}
                          >
                            <Card3D className="p-6 text-center">
                              <Icon className="w-8 h-8 text-cyan-400 mx-auto mb-3" />
                              <div className="text-2xl font-bold text-white mb-1">{stat.value}</div>
                              <div className="text-gray-400 text-sm">{stat.label}</div>
                            </Card3D>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'bookings' && (
                <Card3D className="p-8">
                  <h3 className="text-xl font-bold text-white mb-6">Recent Bookings</h3>
                  <div className="space-y-4">
                    {bookings.length > 0 ? (
                      bookings.slice(0, 5).map((booking: any) => (
                        <div
                          key={booking._id}
                          className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg border border-gray-600/30"
                        >
                          <div className="flex items-center space-x-4">
                            <img
                              src={booking.facilityId?.images?.[0]?.url || booking.facilityId?.primaryImage || 'https://placehold.co/150x150/1F2937/D1D5DB?text=F'}
                              alt={booking.facilityId?.name}
                              className="w-12 h-12 rounded-lg object-cover"
                              onError={(e) => {
                                e.currentTarget.src = 'https://placehold.co/150x150/1F2937/D1D5DB?text=F';
                              }}
                            />
                            <div>
                              <h4 className="text-white font-medium">{booking.facilityId?.name}</h4>
                              <div className="flex items-center text-gray-400 text-sm">
                                <Calendar className="w-3 h-3 mr-1" />
                                <span>{new Date(booking.bookingDetails.date).toLocaleDateString()}</span>
                                <span className="mx-2">•</span>
                                <span>{booking.timeSlot}</span>
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-cyan-400 font-bold">${booking.pricing.totalAmount}</div>
                            <div className={`text-xs px-2 py-1 rounded-full ${
                              booking.status === 'confirmed' 
                                ? 'bg-green-500/20 text-green-400' 
                                : booking.status === 'completed'
                                ? 'bg-blue-500/20 text-blue-400'
                                : booking.status === 'cancelled'
                                ? 'bg-red-500/20 text-red-400'
                                : 'bg-yellow-500/20 text-yellow-400'
                            }`}>
                              {booking.status}
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center text-gray-400 py-8">
                        No bookings found
                      </div>
                    )}
                  </div>
                </Card3D>
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
