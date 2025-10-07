"use client";
import React, { useEffect, useState } from 'react';
import { approveKyc, getKycDetail, rejectKyc } from '@/lib/api';
import '../../styles.css';

export default function ReviewPage({ params }: { params: { userId: string } }) {
  const userId = params.userId;
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [approving, setApproving] = useState(false);
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const res = await getKycDetail(userId);
        setData(res.data || res);
      } catch (e: any) {
        setError(e?.response?.data?.message || 'Failed to load KYC');
      } finally {
        setLoading(false);
      }
    })();
  }, [userId]);

  const doApprove = async () => {
    setApproving(true);
    try {
      await approveKyc(userId);
      alert('KYC approved successfully!');
      window.location.href = '/kyc';
    } catch (error) {
      alert('Failed to approve KYC');
    } finally {
      setApproving(false);
    }
  };

  const doReject = async () => {
    if (!reason) {
      alert('Please select a rejection reason');
      return;
    }
    
    setRejecting(true);
    try {
      await rejectKyc(userId, reason, notes);
      alert('KYC rejected successfully!');
      window.location.href = '/kyc';
    } catch (error) {
      alert('Failed to reject KYC');
    } finally {
      setRejecting(false);
    }
  };

  const rejectionReasons = [
    { value: 'blurry_image', label: 'Blurry or Unclear Image' },
    { value: 'expired_id', label: 'Expired ID Document' },
    { value: 'data_mismatch', label: 'Data Mismatch' },
    { value: 'incomplete', label: 'Incomplete Submission' },
    { value: 'invalid_document', label: 'Invalid Document Type' },
    { value: 'fraudulent', label: 'Suspected Fraud' },
    { value: 'other', label: 'Other (Specify in Notes)' }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading KYC details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-red-50 border border-red-200 rounded-md p-6 max-w-md">
          <p className="text-red-800">{error}</p>
          <button 
            onClick={() => window.location.href = '/kyc'}
            className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
          >
            Back to KYC Queue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="kyc-review-root">
      {/* Sticky Header */}
      <div className="kyc-review-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <button
                onClick={() => window.history.back()}
                className="text-blue-600 hover:text-blue-700 flex items-center text-sm font-medium"
              >
                ← Back to KYC Queue
              </button>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900 leading-tight">KYC Review</h1>
                <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500">
                  <span className="font-mono">User ID: {userId}</span>
                  <a
                    href={`http://localhost:8080/profile`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-700"
                  >
                    View User Profile →
                  </a>
                </div>
              </div>
            </div>
            {data?.user && (
              <span className={`badge ${
                data.user.kyc_status === 'verified' ? 'badge-success' :
                data.user.kyc_status === 'pending' ? 'badge-warning' : 'badge-danger'
              }`}>{data.user.kyc_status?.toUpperCase()}</span>
            )}
          </div>
        </div>
      </div>

      <div className="kyc-review-content">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* User Information */}
          <div className="lg:col-span-2 space-y-6">
            <div className="kyc-card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">User Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Full Name</label>
                  <p className="text-lg font-semibold text-gray-900">
                    {data?.user?.first_name} {data?.user?.last_name}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Email Address</label>
                  <p className="text-lg font-semibold text-gray-900">{data?.user?.email}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Phone Number</label>
                  <p className="text-lg font-semibold text-gray-900">{data?.user?.phone_number || 'Not provided'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Registration Date</label>
                  <p className="text-lg font-semibold text-gray-900">
                    {data?.user?.created_at ? new Date(data.user.created_at).toLocaleDateString() : 'N/A'}
                  </p>
                </div>
              </div>
            </div>

            {/* Personal Information */}
            {data?.user?.kyc_personal_info && (
              <div className="kyc-card">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Personal Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">First Name</label>
                    <p className="text-lg font-semibold text-gray-900">{data.user.kyc_personal_info.first_name}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Last Name</label>
                    <p className="text-lg font-semibold text-gray-900">{data.user.kyc_personal_info.last_name}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Date of Birth</label>
                    <p className="text-lg font-semibold text-gray-900">{data.user.kyc_personal_info.date_of_birth}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Address</label>
                    <p className="text-lg font-semibold text-gray-900">{data.user.kyc_personal_info.address}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Documents */}
            <div className="kyc-card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Submitted Documents</h2>
              {data?.documents && data.documents.length > 0 ? (
                <div className="space-y-3">
                  <div className="kyc-grid">
                    {data.documents.map((doc: string, index: number) => (
                      <div key={index} className="kyc-thumb" onClick={() => { setPreviewSrc(doc); setPreviewOpen(true); }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={doc} alt={`Document ${index + 1}`} />
                        <div className="thumb-meta">
                          <span>Document {index + 1}</span>
                          <span>Click to preview</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {data.documents.map((doc: string, index: number) => (
                      <div key={`row-${index}`} className="kyc-doc-row w-full">
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium text-gray-900">Document {index + 1}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button onClick={() => { setPreviewSrc(doc); setPreviewOpen(true); }} className="btn btn-primary btn-sm">Preview</button>
                          <button onClick={() => { const link = document.createElement('a'); link.href = doc; link.download = `document_${index + 1}.jpg`; link.click(); }} className="btn btn-success btn-sm">Download</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                  <p className="text-yellow-800">No documents submitted</p>
                </div>
              )}
            </div>
          </div>

          {/* Action Panel */}
          <div className="space-y-6">
            <div className="kyc-card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Review Actions</h2>
              
              {data?.user?.kyc_status === 'pending' && (
                <div className="space-y-4">
                  {/* Approve Section */}
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2 text-green-600">
                      <span className="font-medium">Approve KYC</span>
                    </div>
                    <p className="text-sm text-gray-600">
                      Approve this user's KYC verification after reviewing all submitted documents.
                    </p>
                    <button
                      onClick={doApprove}
                      disabled={approving}
                      className="btn btn-success w-full"
                    >
                      {approving ? 'Approving...' : '✓ Approve KYC'}
                    </button>
                  </div>

                   <div className="border-t border-gray-200 pt-4 kyc-sticky-actions">
                    {/* Reject Section */}
                    <div className="space-y-3">
                      <div className="flex items-center space-x-2 text-red-600">
                        <span className="font-medium">Reject KYC</span>
                      </div>
                      <p className="text-sm text-gray-600">
                        Reject this KYC submission with a specific reason.
                      </p>

                      {!showRejectForm ? (
                        <button
                          onClick={() => setShowRejectForm(true)}
                          className="btn btn-outline-danger w-full"
                        >
                          ✗ Reject KYC
                        </button>
                      ) : (
                        <div className="space-y-4 p-4 border border-red-200 rounded-lg bg-red-50">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Rejection Reason *
                            </label>
                            <select 
                              value={reason} 
                              onChange={(e) => setReason(e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                              <option value="">Select a reason</option>
                              {rejectionReasons.map((reasonOption) => (
                                <option key={reasonOption.value} value={reasonOption.value}>
                                  {reasonOption.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Additional Notes (Optional)
                            </label>
                            <textarea
                              value={notes}
                              onChange={(e) => setNotes(e.target.value)}
                              placeholder="Provide additional details about the rejection..."
                              className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                              rows={3}
                            />
                          </div>

                           <div className="flex space-x-2">
                            <button
                              onClick={() => {
                                setShowRejectForm(false);
                                setReason('');
                                setNotes('');
                              }}
                              className="btn w-1/2"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={doReject}
                              disabled={rejecting || !reason}
                              className="btn btn-danger w-1/2"
                            >
                              {rejecting ? 'Rejecting...' : 'Confirm Reject'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {data?.user?.kyc_status !== 'pending' && (
                <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                  <p className="text-blue-800">
                    This KYC has already been {data?.user?.kyc_status}. No further action required.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Preview Modal */}
      {previewOpen && previewSrc && (
        <div className="kyc-modal-backdrop" onClick={() => setPreviewOpen(false)}>
          <div className="kyc-modal" onClick={(e) => e.stopPropagation()}>
            <div className="kyc-modal-header">
              <span>Document Preview</span>
              <button className="btn btn-danger btn-sm" onClick={() => setPreviewOpen(false)}>Close</button>
            </div>
            <div className="kyc-modal-body">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previewSrc} alt="Document Preview" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}