import React, { useEffect, useState } from 'react';
import { adminApiService } from '../services/admin.api.service';
import { Facility } from '../types';

const FacilityApprovalPage: React.FC = () => {
  const [pendingFacilities, setPendingFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedFacility, setSelectedFacility] = useState<Facility | null>(null);

  const fetchPendingFacilities = async () => {
    setLoading(true);
    try {
      const data = await adminApiService.getPendingFacilities();
      setPendingFacilities(data);
    } catch (err) {
      setError('Failed to fetch pending facilities.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingFacilities();
  }, []);

  const handleUpdateStatus = async (facilityId: string, status: 'approved' | 'rejected') => {
    try {
      await adminApiService.updateFacilityStatus(facilityId, status, `Facility ${status}.`);
      setPendingFacilities(prev => prev.filter(f => f.id !== facilityId));
      setSelectedFacility(null);
    } catch (err) {
      alert(`Failed to update facility status: ${err.message}`);
    }
  };

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      <h1>Facility Approval</h1>
      {selectedFacility ? (
        // Facility Details View
        <div style={{ background: 'white', padding: '20px', borderRadius: '8px' }}>
          <h2>{selectedFacility.name}</h2>
          <p><strong>Description:</strong> {selectedFacility.description}</p>
          <p><strong>Location:</strong> {selectedFacility.location}</p>
          <p><strong>Owner ID:</strong> {selectedFacility.ownerId}</p>
          <p><strong>Submitted On:</strong> {new Date(selectedFacility.createdAt).toLocaleDateString()}</p>
          <h3>Images:</h3>
          <div style={{ display: 'flex', gap: '10px', overflowX: 'auto' }}>
            {selectedFacility.images.map((image, index) => (
              <img key={index} src={image} alt={`Facility image ${index}`} style={{ width: '150px', height: '150px', objectFit: 'cover' }} />
            ))}
          </div>
          <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
            <button onClick={() => handleUpdateStatus(selectedFacility.id, 'approved')} style={{ background: '#4CAF50', color: 'white', padding: '10px', border: 'none', borderRadius: '5px' }}>Approve</button>
            <button onClick={() => handleUpdateStatus(selectedFacility.id, 'rejected')} style={{ background: '#F44336', color: 'white', padding: '10px', border: 'none', borderRadius: '5px' }}>Reject</button>
            <button onClick={() => setSelectedFacility(null)} style={{ background: '#ddd', padding: '10px', border: 'none', borderRadius: '5px' }}>Back</button>
          </div>
        </div>
      ) : (
        // List of Pending Facilities
        <div>
          {pendingFacilities.length > 0 ? (
            <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '20px' }}>
              <thead>
                <tr style={{ background: '#f2f2f2' }}>
                  <th style={{ padding: '12px', textAlign: 'left' }}>Facility Name</th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>Owner ID</th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>Submitted On</th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingFacilities.map(facility => (
                  <tr key={facility.id} style={{ borderBottom: '1px solid #ddd' }}>
                    <td style={{ padding: '12px' }}>{facility.name}</td>
                    <td style={{ padding: '12px' }}>{facility.ownerId}</td>
                    <td style={{ padding: '12px' }}>{new Date(facility.createdAt).toLocaleDateString()}</td>
                    <td style={{ padding: '12px' }}>
                      <button onClick={() => setSelectedFacility(facility)} style={{ marginRight: '10px' }}>View Details</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>No pending facilities to approve.</p>
          )}
        </div>
      )}
    </div>
  );
};

export default FacilityApprovalPage;