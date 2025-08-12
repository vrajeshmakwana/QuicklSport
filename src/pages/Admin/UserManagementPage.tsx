import React, { useEffect, useState } from 'react';
// import { adminApiService } from '../services/admin.api.service';
import { User, Booking } from '../types';

const UserManagementPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | 'user' | 'facility_owner'>('all');
  const [loading, setLoading] = useState(true);
  const [bookingHistory, setBookingHistory] = useState<Booking[] | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await adminApiService.getAllUsers();
      setUsers(data);
      setFilteredUsers(data);
    } catch (err) {
      console.error("Failed to fetch users:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    let tempUsers = users.filter(user =>
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (filterRole !== 'all') {
      tempUsers = tempUsers.filter(user => user.role === filterRole);
    }
    setFilteredUsers(tempUsers);
  }, [searchTerm, filterRole, users]);

  const handleBanToggle = async (userId: string, isBanned: boolean) => {
    try {
      await adminApiService.updateUserStatus(userId, !isBanned);
      setUsers(prev => prev.map(user => user.id === userId ? { ...user, isVerified: !isBanned } : user));
    } catch (err) {
      alert(`Failed to update user status: ${err.message}`);
    }
  };

  const handleViewHistory = async (user: User) => {
    setSelectedUser(user);
    try {
      const data = await adminApiService.getUserBookingHistory(user.id);
      setBookingHistory(data);
    } catch (err) {
      console.error("Failed to fetch booking history:", err);
      setBookingHistory(null);
    }
  };
  
  if (loading) return <div>Loading users...</div>;

  return (
    <div>
      <h1>User Management</h1>
      <div style={{ marginBottom: '20px', display: 'flex', gap: '10px' }}>
        <input
          type="text"
          placeholder="Search by name or email"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ padding: '8px', width: '300px' }}
        />
        <select value={filterRole} onChange={(e) => setFilterRole(e.target.value as 'all' | 'user' | 'facility_owner')} style={{ padding: '8px' }}>
          <option value="all">All Roles</option>
          <option value="user">Users</option>
          <option value="facility_owner">Facility Owners</option>
        </select>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: '#f2f2f2' }}>
            <th style={{ padding: '12px', textAlign: 'left' }}>Name</th>
            <th style={{ padding: '12px', textAlign: 'left' }}>Email</th>
            <th style={{ padding: '12px', textAlign: 'left' }}>Role</th>
            <th style={{ padding: '12px', textAlign: 'left' }}>Status</th>
            <th style={{ padding: '12px', textAlign: 'left' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {filteredUsers.map(user => (
            <tr key={user.id} style={{ borderBottom: '1px solid #ddd' }}>
              <td style={{ padding: '12px' }}>{user.name}</td>
              <td style={{ padding: '12px' }}>{user.email}</td>
              <td style={{ padding: '12px' }}>{user.role}</td>
              <td style={{ padding: '12px', color: user.isVerified ? 'green' : 'red' }}>
                {user.isVerified ? 'Active' : 'Banned'}
              </td>
              <td style={{ padding: '12px' }}>
                <button onClick={() => handleBanToggle(user.id, !user.isVerified)} style={{ marginRight: '10px' }}>
                  {user.isVerified ? 'Ban' : 'Unban'}
                </button>
                <button onClick={() => handleViewHistory(user)}>View History</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Booking History Modal */}
      {selectedUser && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ background: 'white', padding: '20px', borderRadius: '8px', maxWidth: '80%', maxHeight: '80%', overflowY: 'auto' }}>
            <h2>Booking History for {selectedUser.name}</h2>
            {bookingHistory ? (
              <table style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th>Facility</th>
                    <th>Court</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Total Price</th>
                  </tr>
                </thead>
                <tbody>
                  {bookingHistory.map(booking => (
                    <tr key={booking.id}>
                      <td>{booking.facilityId}</td>
                      <td>{booking.courtId}</td>
                      <td>{booking.date}</td>
                      <td>{booking.status}</td>
                      <td>${booking.totalPrice}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p>Loading booking history...</p>
            )}
            <button onClick={() => { setSelectedUser(null); setBookingHistory(null); }} style={{ marginTop: '20px' }}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagementPage;