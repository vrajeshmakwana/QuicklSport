import React, { useEffect, useState } from 'react';
import { adminApiService } from '../services/admin.api.service';
import { User } from '../types';

const AdminProfilePage: React.FC = () => {
  const [profile, setProfile] = useState<Partial<User>>({ name: '', email: '', phone: '' });
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await adminApiService.getCurrentUser();
        setProfile(data.data);
      } catch (err) {
        console.error("Failed to fetch admin profile:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setProfile(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminApiService.updateAdminProfile(profile);
      setIsEditing(false);
      alert('Profile updated successfully!');
    } catch (err) {
      alert(`Failed to update profile: ${err}`);
    }
  };

  if (loading) return <div>Loading profile...</div>;

  return (
    <div>
      <h1>Admin Profile</h1>
      <form onSubmit={handleSubmit} style={{ background: 'white', padding: '20px', borderRadius: '8px' }}>
        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px' }}>Name:</label>
          <input
            type="text"
            name="name"
            value={profile.name}
            onChange={handleChange}
            disabled={!isEditing}
            style={{ width: '100%', padding: '8px' }}
          />
        </div>
        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px' }}>Email:</label>
          <input
            type="email"
            name="email"
            value={profile.email}
            onChange={handleChange}
            disabled={true} // Email is typically not editable
            style={{ width: '100%', padding: '8px' }}
          />
        </div>
        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px' }}>Phone:</label>
          <input
            type="text"
            name="phone"
            value={profile.phone || ''}
            onChange={handleChange}
            disabled={!isEditing}
            style={{ width: '100%', padding: '8px' }}
          />
        </div>
        {isEditing ? (
          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="submit">Save Changes</button>
            <button type="button" onClick={() => setIsEditing(false)}>Cancel</button>
          </div>
        ) : (
          <button type="button" onClick={() => setIsEditing(true)}>Edit Profile</button>
        )}
      </form>
    </div>
  );
};

export default AdminProfilePage;