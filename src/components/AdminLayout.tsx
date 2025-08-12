import React from 'react';
import { Link, Outlet } from 'react-router-dom';

const AdminLayout: React.FC = () => {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      <nav style={{ width: '250px', background: '#333', color: 'white', padding: '20px' }}>
        <h2 style={{ marginBottom: '30px' }}>Admin Panel</h2>
        <ul>
          <li style={{ marginBottom: '10px' }}><Link to="/admin">Dashboard</Link></li>
          <li style={{ marginBottom: '10px' }}><Link to="/admin/facilities">Facility Approval</Link></li>
          <li style={{ marginBottom: '10px' }}><Link to="/admin/users">User Management</Link></li>
          <li style={{ marginBottom: '10px' }}><Link to="/admin/reports">Reports & Moderation</Link></li>
          <li style={{ marginBottom: '10px' }}><Link to="/admin/profile">Profile</Link></li>
        </ul>
      </nav>
      {/* Main Content */}
      <main style={{ flexGrow: 1, padding: '20px', background: '#f4f7f9' }}>
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;