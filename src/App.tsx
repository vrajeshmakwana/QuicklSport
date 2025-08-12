import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Layout/Navbar';

// Pages
import Home from './pages/Home';
import Login from './pages/Auth/Login';
import Signup from './pages/Auth/Signup';
import Venues from './pages/User/Venues';
import VenueDetails from './pages/User/VenueDetails';
import MyBookings from './pages/User/MyBookings';
import Profile from './pages/User/Profile';
import OwnerDashboard from './pages/Owner/Dashboard';
import OwnerFacilities from './pages/Owner/Facilities';
import OwnerBookings from './pages/Owner/Bookings';
import AdminDashboard from './pages/Admin/AdminDashboard';
import AdminLayout from './components/AdminLayout';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black">
          <Navbar />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/venues" element={<Venues />} />
            <Route path="/venue/:id" element={<VenueDetails />} />
            <Route path="/my-bookings" element={<MyBookings />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/owner/dashboard" element={<OwnerDashboard />} />
            <Route path="/owner/facilities" element={<OwnerFacilities />} />
            <Route path="/owner/bookings" element={<OwnerBookings />} />
            <Route path="/admin" element={<AdminLayout />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>

    
  );
}

export default App;
