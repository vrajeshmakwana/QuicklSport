import React, { useEffect, useState } from 'react';
import { adminApiService, Report } from '../services/api.service';

const ReportsPage: React.FC = () => {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const data = await adminApiService.getReports();
        setReports(data);
      } catch (err) {
        console.error("Failed to fetch reports:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  const handleTakeAction = async (reportId: string) => {
    if (window.confirm("Are you sure you want to take action on this report?")) {
      try {
        await adminApiService.takeActionOnReport(reportId, 'resolved');
        setReports(prev => prev.filter(report => report.id !== reportId));
        alert('Action taken successfully.');
      } catch (err) {
        alert('Failed to take action.');
      }
    }
  };

  if (loading) return <div>Loading reports...</div>;

  return (
    <div>
      <h1>Reports & Moderation</h1>
      {reports.length > 0 ? (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {reports.map(report => (
            <li key={report.id} style={{ background: 'white', padding: '15px', marginBottom: '10px', borderRadius: '8px', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
              <p><strong>Report Type:</strong> {report.reportType}</p>
              <p><strong>Reason:</strong> {report.reason}</p>
              <p><strong>Reporter ID:</strong> {report.reporterId}</p>
              <p><strong>Reported ID:</strong> {report.reportedId}</p>
              <button onClick={() => handleTakeAction(report.id)}>Take Action</button>
            </li>
          ))}
        </ul>
      ) : (
        <p>No new reports to moderate.</p>
      )}
    </div>
  );
};

export default ReportsPage;