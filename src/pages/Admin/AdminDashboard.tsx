import React, { useEffect, useState } from 'react';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { adminApiService } from '../services/admin.api.service';
import { Facility, User } from '../types';

// A simple component for displaying a stat card
const StatCard: React.FC<{ title: string; value: number | string; color: string }> = ({ title, value, color }) => (
  <div style={{ background: 'white', borderRadius: '8px', padding: '20px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', flexBasis: '24%', textAlign: 'center' }}>
    <h3 style={{ color: color, margin: 0, fontSize: '24px' }}>{value}</h3>
    <p style={{ color: '#666', marginTop: '5px' }}>{title}</p>
  </div>
);

// Define chart data types for better type safety
interface ChartDataPoint {
  name: string;
  value: number;
}
interface BookingActivityData {
  date: string;
  bookings: number;
}
interface ApprovalTrendData {
  date: string;
  approved: number;
  rejected: number;
}

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<{ totalUsers: number; totalFacilityOwners: number; totalBookings: number; totalActiveCourts: number } | null>(null);
  const [bookingActivity, setBookingActivity] = useState<BookingActivityData[]>([]);
  const [userRegistration, setUserRegistration] = useState<ChartDataPoint[]>([]);
  const [facilityApproval, setFacilityApproval] = useState<ApprovalTrendData[]>([]);
  const [mostActiveSports, setMostActiveSports] = useState<ChartDataPoint[]>([]);
  const [earningsSimulation, setEarningsSimulation] = useState<ChartDataPoint[]>([]);

  useEffect(() => {
    // Fetch all dashboard data concurrently
    const fetchData = async () => {
      try {
        const [statsData, bookingData, registrationData, approvalData, sportsData, earningsData] = await Promise.all([
          adminApiService.getDashboardStats(),
          adminApiService.getBookingActivity(),
          adminApiService.getUserRegistrationTrends(),
          adminApiService.getFacilityApprovalTrend(),
          adminApiService.getMostActiveSports(),
          adminApiService.getEarningsSimulationChart()
        ]);

        setStats(statsData.data);
        setBookingActivity(bookingData.data);
        setUserRegistration(registrationData.data);
        setFacilityApproval(approvalData.data);
        setMostActiveSports(sportsData.data);
        setEarningsSimulation(earningsData.data);
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      }
    };
    fetchData();
  }, []);

  // Define colors for the Pie Chart
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#A28DFF'];

  if (!stats) {
    return <div>Loading Dashboard...</div>;
  }

  return (
    <div>
      <h1 style={{ marginBottom: '20px' }}>Dashboard</h1>
      
      {/* Global Stats Overview */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '40px' }}>
        <StatCard title="Total Users" value={stats.totalUsers} color="#1E90FF" />
        <StatCard title="Total Facility Owners" value={stats.totalFacilityOwners} color="#FF6347" />
        <StatCard title="Total Bookings" value={stats.totalBookings} color="#3CB371" />
        <StatCard title="Total Active Courts" value={stats.totalActiveCourts} color="#FFA500" />
      </div>

      {/* Charts Section */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px' }}>
        {/* Booking Activity Over Time */}
        <div style={{ width: '48%', height: '300px', background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
          <h3 style={{ textAlign: 'center' }}>Booking Activity Over Time</h3>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={bookingActivity}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="bookings" stroke="#8884d8" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* User Registration Trends */}
        <div style={{ width: '48%', height: '300px', background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
          <h3 style={{ textAlign: 'center' }}>User Registration Trends</h3>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={userRegistration}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" fill="#82ca9d" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Facility Approval Trend */}
        <div style={{ width: '48%', height: '300px', background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
          <h3 style={{ textAlign: 'center' }}>Facility Approval Trend</h3>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={facilityApproval}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="approved" stroke="#8884d8" name="Approved" />
              <Line type="monotone" dataKey="rejected" stroke="#ffc658" name="Rejected" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Most Active Sports */}
        <div style={{ width: '48%', height: '300px', background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
          <h3 style={{ textAlign: 'center' }}>Most Active Sports</h3>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={mostActiveSports}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={80}
                fill="#8884d8"
                label
              >
                {mostActiveSports.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
        
        {/* Earnings Simulation Chart */}
        <div style={{ width: '48%', height: '300px', background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
          <h3 style={{ textAlign: 'center' }}>Earnings Simulation</h3>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={earningsSimulation}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="value" stroke="#FF5733" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;