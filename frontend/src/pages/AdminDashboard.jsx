import React, { useState, useEffect } from 'react';
import { getPendingLocations, approveLocation, rejectLocation } from '../services/locationApi'; // Import from your existing file

export default function AdminDashboard() {
  const [pendingLocations, setPendingLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState({});

  // Fetch pending locations
  const fetchPendingLocations = async () => {
    try {
      setLoading(true);
      setError('');
      const locations = await getPendingLocations();
      setPendingLocations(locations);
    } catch (error) {
      console.error('Error fetching pending locations:', error);
      setError(`Failed to load pending locations: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Handle approve location
  const handleApprove = async (locationId) => {
    try {
      setActionLoading(prev => ({ ...prev, [locationId]: 'approving' }));
      
      await approveLocation(locationId); // Using your existing function
      
      // Remove from pending list
      setPendingLocations(prev => 
        prev.filter(location => location.id !== locationId)
      );
      
      console.log(`✅ Location ${locationId} approved successfully`);
    } catch (error) {
      console.error('Approve error:', error);
      setError(`Failed to approve location: ${error.message}`);
    } finally {
      setActionLoading(prev => ({ ...prev, [locationId]: null }));
    }
  };

  // Handle reject location
  const handleReject = async (locationId) => {
    if (!window.confirm('Are you sure you want to reject and delete this location?')) {
      return;
    }

    try {
      setActionLoading(prev => ({ ...prev, [locationId]: 'rejecting' }));
      
      await rejectLocation(locationId); // Using your existing function
      
      // Remove from pending list
      setPendingLocations(prev => 
        prev.filter(location => location.id !== locationId)
      );
      
      console.log(`✅ Location ${locationId} rejected successfully`);
    } catch (error) {
      console.error('Reject error:', error);
      setError(`Failed to reject location: ${error.message}`);
    } finally {
      setActionLoading(prev => ({ ...prev, [locationId]: null }));
    }
  };

  // Load data on component mount
  useEffect(() => {
    fetchPendingLocations();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-pink-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-lg">
          {/* Header */}
          <div className="bg-pink-600 text-white px-6 py-4 rounded-t-lg">
            <h1 className="text-2xl font-bold">Admin Dashboard – Pending Locations</h1>
            <p className="text-pink-100 mt-1">
              Review and approve location submissions ({pendingLocations.length} pending)
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 m-4 rounded">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <span className="text-xl mr-2">⚠️</span>
                  <div>
                    <strong>Error:</strong> {error}
                  </div>
                </div>
                <button 
                  onClick={() => setError('')}
                  className="text-red-500 hover:text-red-700 font-bold"
                >
                  ×
                </button>
              </div>
            </div>
          )}

          {/* Content */}
          <div className="p-6">
            {pendingLocations.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">🎉</div>
                <h3 className="text-xl font-semibold text-gray-700 mb-2">
                  No Pending Locations
                </h3>
                <p className="text-gray-500 mb-4">
                  All location submissions have been reviewed!
                </p>
                <button
                  onClick={fetchPendingLocations}
                  className="bg-pink-600 text-white px-4 py-2 rounded-lg hover:bg-pink-700 transition"
                >
                  🔄 Refresh
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {pendingLocations.map((location) => (
                  <div key={location.id} className="border rounded-lg p-4 shadow-sm hover:shadow-md transition">
                    <div className="flex justify-between items-start">
                      {/* Location Info */}
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-800 mb-2">
                          {location.name}
                        </h3>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                          <div>
                            <strong>ID:</strong> {location.id}
                          </div>
                          <div>
                            <strong>Submitted by:</strong> {location.submitted_by || 'Unknown'}
                          </div>
                          
                          {location.address && (
                            <div className="md:col-span-2">
                              <strong>Address:</strong> {location.address}
                            </div>
                          )}
                          
                          {location.description && (
                            <div className="md:col-span-2">
                              <strong>Description:</strong> {location.description}
                            </div>
                          )}
                          
                          <div>
                            <strong>Coordinates:</strong> {parseFloat(location.latitude).toFixed(5)}, {parseFloat(location.longitude).toFixed(5)}
                          </div>
                          
                          <div>
                            <strong>Submitted:</strong> {new Date(location.created_at).toLocaleDateString()}
                          </div>

                          {location.products && location.products.length > 0 && (
                            <div className="md:col-span-2">
                              <strong>Products:</strong>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {location.products.map((product, index) => (
                                  <span key={index} className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded">
                                    {product}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="ml-4 flex flex-col gap-2 min-w-[120px]">
                        <button
                          onClick={() => handleApprove(location.id)}
                          disabled={actionLoading[location.id]}
                          className={`py-2 px-4 rounded text-sm font-medium transition ${
                            actionLoading[location.id] === 'approving'
                              ? 'bg-gray-400 text-white cursor-not-allowed'
                              : 'bg-green-600 text-white hover:bg-green-700'
                          }`}
                        >
                          {actionLoading[location.id] === 'approving' ? (
                            <div className="flex items-center justify-center">
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-1"></div>
                              Approving...
                            </div>
                          ) : (
                            '✅ Approve'
                          )}
                        </button>

                        <button
                          onClick={() => handleReject(location.id)}
                          disabled={actionLoading[location.id]}
                          className={`py-2 px-4 rounded text-sm font-medium transition ${
                            actionLoading[location.id] === 'rejecting'
                              ? 'bg-gray-400 text-white cursor-not-allowed'
                              : 'bg-red-600 text-white hover:bg-red-700'
                          }`}
                        >
                          {actionLoading[location.id] === 'rejecting' ? (
                            <div className="flex items-center justify-center">
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-1"></div>
                              Rejecting...
                            </div>
                          ) : (
                            '❌ Reject'
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}