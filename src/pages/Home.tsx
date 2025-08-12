import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Search, 
  Calendar, 
  MapPin, 
  Star, 
  Users, 
  Trophy,
  ArrowRight,
  Play
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { mockFacilities } from '../data/mockData';
import Card3D from '../components/UI/Card3D';
import Button3D from '../components/UI/Button3D';

const Home: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const popularVenues = mockFacilities.slice(0, 3);

  const stats = [
    { icon: Users, label: 'Active Users', value: '10K+' },
    { icon: MapPin, label: 'Venues', value: '500+' },
    { icon: Calendar, label: 'Bookings', value: '50K+' },
    { icon: Trophy, label: 'Sports', value: '15+' }
  ];

  const features = [
    {
      icon: Search,
      title: 'Easy Search',
      description: 'Find the perfect venue with our advanced search filters'
    },
    {
      icon: Calendar,
      title: 'Instant Booking',
      description: 'Book your favorite courts in just a few clicks'
    },
    {
      icon: Star,
      title: 'Quality Assured',
      description: 'All venues are verified and rated by our community'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black">
      {/* Hero Section */}
      <section className="relative pt-20 pb-16 overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute inset-0">
          <motion.div
            animate={{ 
              rotate: 360,
              scale: [1, 1.2, 1]
            }}
            transition={{ 
              duration: 20, 
              repeat: Infinity, 
              ease: "linear" 
            }}
            className="absolute top-20 right-20 w-96 h-96 bg-gradient-to-r from-cyan-500/10 to-green-500/10 rounded-full blur-3xl"
          />
          <motion.div
            animate={{ 
              rotate: -360,
              scale: [1.2, 1, 1.2]
            }}
            transition={{ 
              duration: 25, 
              repeat: Infinity, 
              ease: "linear" 
            }}
            className="absolute bottom-20 left-20 w-96 h-96 bg-gradient-to-r from-green-500/10 to-cyan-500/10 rounded-full blur-3xl"
          />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="text-5xl md:text-7xl font-bold mb-6"
            >
              <span className="bg-gradient-to-r from-cyan-400 via-green-400 to-cyan-400 bg-clip-text text-transparent">
                Book Sports
              </span>
              <br />
              <span className="text-white">Facilities</span>
            </motion.h1>
            
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto"
            >
              Discover and book premium sports facilities in your area. 
              From basketball courts to tennis clubs, find your perfect game.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="flex flex-col sm:flex-row gap-4 justify-center items-center"
            >
              {isAuthenticated ? (
                <Link to="/venues">
                  <Button3D size="lg" className="px-8">
                    <Search className="w-5 h-5 mr-2" />
                    Find Venues
                  </Button3D>
                </Link>
              ) : (
                <>
                  <Link to="/signup">
                    <Button3D size="lg" className="px-8">
                      Get Started
                      <ArrowRight className="w-5 h-5 ml-2" />
                    </Button3D>
                  </Link>
                  <Link to="/login">
                    <Button3D variant="secondary" size="lg" className="px-8">
                      <Play className="w-5 h-5 mr-2" />
                      Watch Demo
                    </Button3D>
                  </Link>
                </>
              )}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                >
                  <Card3D className="p-6 text-center">
                    <Icon className="w-8 h-8 text-cyan-400 mx-auto mb-4" />
                    <div className="text-2xl font-bold text-white mb-2">{stat.value}</div>
                    <div className="text-gray-400">{stat.label}</div>
                  </Card3D>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Popular Venues Section */}
      {isAuthenticated && (
        <section className="py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-center mb-12"
            >
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
                Popular Venues
              </h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Discover the most loved sports facilities in your area
              </p>
            </motion.div>

            <div className="grid md:grid-cols-3 gap-8">
              {popularVenues.map((venue, index) => (
                <motion.div
                  key={venue.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                >
                  <Link to={`/venue/${venue.id}`}>
                    <Card3D className="overflow-hidden">
                      <div className="relative h-48">
                        <img
                          src={venue.images[0]}
                          alt={venue.name}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        <div className="absolute bottom-4 left-4 right-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-1">
                              <Star className="w-4 h-4 text-yellow-400 fill-current" />
                              <span className="text-white font-medium">{venue.rating}</span>
                            </div>
                            <span className="text-cyan-400 font-medium">{venue.priceRange}</span>
                          </div>
                        </div>
                      </div>
                      <div className="p-6">
                        <h3 className="text-xl font-bold text-white mb-2">{venue.name}</h3>
                        <div className="flex items-center text-gray-400 mb-3">
                          <MapPin className="w-4 h-4 mr-1" />
                          <span className="text-sm">{venue.location}</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {venue.sports.slice(0, 3).map((sport) => (
                            <span
                              key={sport}
                              className="px-2 py-1 bg-cyan-500/20 text-cyan-400 text-xs rounded-full"
                            >
                              {sport}
                            </span>
                          ))}
                        </div>
                      </div>
                    </Card3D>
                  </Link>
                </motion.div>
              ))}
            </div>

            <div className="text-center mt-8">
              <Link to="/venues">
                <Button3D>
                  View All Venues
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button3D>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Features Section */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Why Choose QuickCourt?
            </h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              Experience the future of sports facility booking with our cutting-edge platform
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                >
                  <Card3D className="p-8 text-center">
                    <div className="w-16 h-16 bg-gradient-to-r from-cyan-500/20 to-green-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
                      <Icon className="w-8 h-8 text-cyan-400" />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-4">{feature.title}</h3>
                    <p className="text-gray-400">{feature.description}</p>
                  </Card3D>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      {!isAuthenticated && (
        <section className="py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <Card3D className="p-12">
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
                Ready to Get Started?
              </h2>
              <p className="text-gray-400 mb-8 text-lg">
                Join thousands of athletes who trust QuickCourt for their sports facility needs
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/signup">
                  <Button3D size="lg" className="px-8">
                    Create Account
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button3D>
                </Link>
                <Link to="/login">
                  <Button3D variant="secondary" size="lg" className="px-8">
                    Sign In
                  </Button3D>
                </Link>
              </div>
            </Card3D>
          </div>
        </section>
      )}
    </div>
  );
};

export default Home;