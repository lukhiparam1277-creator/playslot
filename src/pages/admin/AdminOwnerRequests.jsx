import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/common/Modal';

export default function AdminOwnerRequests() {
  const { applications, updateApplicationStatus } = useData();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState('all'); // all, pending, approved, rejected
  const [selectedApp, setSelectedApp] = useState(null);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [approveModalOpen, setApproveModalOpen] = useState(false);

  const filteredApps = applications.filter(app => {
    if (activeTab === 'all') return true;
    return app.status?.toLowerCase() === activeTab;
  });

  const handleApprove = async (app) => {
    await updateApplicationStatus(app.id || app.applicationId, 'Approved', 'Application verified and approved by Administrator');
    addToast(`Approved application for "${app.turfName}". Turf is now live!`, 'success');
    setApproveModalOpen(false);
  };

  const handleReject = async () => {
    if (!selectedApp) return;
    await updateApplicationStatus(selectedApp.id || selectedApp.applicationId, 'Rejected', rejectReason || 'Did not meet compliance criteria.');
    addToast(`Rejected application for "${selectedApp.turfName}".`, 'info');
    setRejectModalOpen(false);
    setRejectReason('');
  };

  return (
    <div style={{ minHeight: '100vh', background: '#F8FAFC' }}>
      {/* Sleek Admin Header Bar */}
      <header style={{ background: '#0F172A', padding: '14px 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.08)', position: 'sticky', top: 0, zIndex: 100, flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '1.15rem', boxShadow: '0 2px 8px rgba(239, 68, 68, 0.4)' }}>
            🛡️
          </div>
          <div>
            <div style={{ color: '#FFFFFF', fontWeight: 800, fontSize: '1.05rem', lineHeight: 1.2 }}>
              PlaySlot <strong style={{ color: '#EF4444' }}>Admin</strong>
            </div>
            <div style={{ color: '#94A3B8', fontSize: '0.72rem', fontWeight: 600 }}>PARTNER ONBOARDING DESK</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link to="/admin/dashboard" className="btn btn-sm" style={{ background: 'rgba(255,255,255,0.08)', color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.15)', padding: '6px 14px', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
            ← Back to Admin Console
          </Link>
        </div>
      </header>

      <div className="container" style={{ padding: '36px 20px 80px 20px' }}>
        {/* Breadcrumb & Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '28px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
              <Link to="/admin/dashboard" style={{ color: '#ef4444', fontWeight: 700 }}>Super Admin</Link>
              <span>›</span>
              <span>Partner Applications</span>
            </div>
            <h1 style={{ fontSize: '2rem', fontWeight: 900 }}>Turf Owner Onboarding Requests</h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Review and verify commercial venue partner submissions</p>
          </div>
          <Link to="/admin/dashboard" className="btn btn-outline-dark btn-sm">
            ← Back to Super Admin
          </Link>
        </div>

        {/* Filter Pills */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '24px', flexWrap: 'wrap' }}>
          {['all', 'pending', 'approved', 'rejected'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`btn btn-sm ${activeTab === tab ? 'btn-danger' : 'btn-outline-dark'}`}
              style={{ textTransform: 'capitalize', fontWeight: 700 }}
            >
              {tab} ({applications.filter(a => tab === 'all' || a.status?.toLowerCase() === tab).length})
            </button>
          ))}
        </div>

        {/* Applications List / Table */}
        <div className="table-card" style={{ padding: '0', overflow: 'hidden' }}>
          {filteredApps.length === 0 ? (
            <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: '3rem', marginBottom: '12px' }}>📋</div>
              <h3>No {activeTab !== 'all' ? activeTab : ''} applications found</h3>
              <p>Applications submitted by prospective turf owners will appear here for review.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>APP ID</th>
                    <th>TURF & LOCATION</th>
                    <th>APPLICANT</th>
                    <th>SPORTS</th>
                    <th>STATUS</th>
                    <th>DATE</th>
                    <th style={{ textAlign: 'right' }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredApps.map((app) => (
                    <tr key={app.id || app.applicationId}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 700, color: '#ef4444' }}>
                        {app.applicationId || app.id}
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{app.turfName}</div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                          📍 {app.city} • {app.turfAddress || app.address || app.area}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{app.ownerName}</div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{app.email} • {app.phone}</div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                          {(Array.isArray(app.sports) ? app.sports : [app.sports || 'Cricket']).map((s, idx) => (
                            <span key={idx} className="badge badge-primary" style={{ fontSize: '0.72rem', padding: '2px 8px' }}>{s}</span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${app.status === 'Approved' ? 'badge-success' : app.status === 'Rejected' ? 'badge-danger' : 'badge-warning'}`} style={{ textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '0.04em' }}>
                          {app.status || 'Pending'}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {app.submittedDate || (app.submittedAt ? new Date(app.submittedAt).toLocaleDateString() : 'Recent')}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
                          {app.status === 'Pending' && (
                            <>
                              <button
                                onClick={() => { setSelectedApp(app); setApproveModalOpen(true); }}
                                className="btn btn-emerald btn-sm"
                                title="Approve & Publish Turf"
                              >
                                ✓ Approve
                              </button>
                              <button
                                onClick={() => { setSelectedApp(app); setRejectModalOpen(true); }}
                                className="btn btn-outline-dark btn-sm"
                                style={{ color: '#ef4444', borderColor: '#ef4444' }}
                                title="Reject Application"
                              >
                                ✕ Reject
                              </button>
                            </>
                          )}
                          {app.status === 'Approved' && (
                            <span style={{ fontSize: '0.82rem', color: '#10b981', fontWeight: 700 }}>
                              ✓ Verified & Live
                            </span>
                          )}
                          {app.status === 'Rejected' && (
                            <button
                              onClick={() => { setSelectedApp(app); setApproveModalOpen(true); }}
                              className="btn btn-outline-dark btn-sm"
                            >
                              Re-evaluate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Approve Modal */}
      {approveModalOpen && selectedApp && (
        <Modal
          isOpen={approveModalOpen}
          onClose={() => setApproveModalOpen(false)}
          title={`Approve Partner: ${selectedApp.turfName}`}
        >
          <div>
            <p style={{ marginBottom: '16px', color: 'var(--text-muted)' }}>
              Are you sure you want to approve this application? This will create a verified Turf profile on PlaySlot and activate the partner account for <strong>{selectedApp.ownerName}</strong>.
            </p>
            <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', padding: '16px', borderRadius: '10px', marginBottom: '24px' }}>
              <div><strong>Turf Name:</strong> {selectedApp.turfName}</div>
              <div><strong>Location:</strong> {selectedApp.city}, {selectedApp.turfAddress || selectedApp.address || selectedApp.area}</div>
              <div><strong>Base Rate:</strong> ₹{selectedApp.pricePerHour || selectedApp.price || 1200} / hr</div>
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button className="btn btn-outline-dark" onClick={() => setApproveModalOpen(false)}>Cancel</button>
              <button className="btn btn-emerald" onClick={() => handleApprove(selectedApp)}>
                ✓ Confirm Approval
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Reject Modal */}
      {rejectModalOpen && selectedApp && (
        <Modal
          isOpen={rejectModalOpen}
          onClose={() => setRejectModalOpen(false)}
          title={`Reject Application: ${selectedApp.turfName}`}
        >
          <div>
            <p style={{ marginBottom: '16px', color: 'var(--text-muted)' }}>
              Please specify the reason for rejecting this partner registration:
            </p>
            <div className="form-group" style={{ marginBottom: '20px' }}>
              <label>Rejection Reason / Notes</label>
              <textarea
                className="form-textarea"
                rows="3"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="E.g., Incomplete address documentation, invalid phone number..."
              ></textarea>
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button className="btn btn-outline-dark" onClick={() => setRejectModalOpen(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleReject}>
                Confirm Rejection
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
