import React, { useEffect, useState } from "react";
import { approveLocation, rejectLocation } from "../services/locationApi";

export default function AdminDashboard() {
  const [pendingLocations, setPendingLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [actionInProgress, setActionInProgress] = useState(null); // ID of location being approved/rejected

  // Fetch all pending locations needing approval
  const fetchPendingLocations = () => {
    setLoading(true);
    setFetchError(null);

    fetch("http://localhost:5000/admin/locations/pending", {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Admin not authorized or backend error");
        return res.json();
      })
      .then((data) => {
        setPendingLocations(data);
        setLoading(false);
      })
      .catch((err) => {
        setFetchError(err.message || "Failed to load pending locations");
        setLoading(false);
      });
  };

  // Load data once when component mounts
  useEffect(() => {
    fetchPendingLocations();
  }, []);

  // Approve location handler
  const handleApprove = async (id) => {
    setActionInProgress(id);
    try {
      await approveLocation(id, localStorage.getItem("token"));
      fetchPendingLocations(); // refresh list after action
    } catch (err) {
      alert("Approval failed: " + err.message);
    } finally {
      setActionInProgress(null);
    }
  };

  // Reject location handler
  const handleReject = async (id) => {
    setActionInProgress(id);
    try {
      await rejectLocation(id, localStorage.getItem("token"));
      fetchPendingLocations(); // refresh list after action
    } catch (err) {
      alert("Rejection failed: " + err.message);
    } finally {
      setActionInProgress(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <h1 className="text-2xl font-bold mb-4 text-pink-600">
        Admin Dashboard – Pending Locations
      </h1>

      {loading && <div className="text-gray-500">Loading pending locations...</div>}

      {fetchError && <div className="text-red-600">{fetchError}</div>}

      {!loading && !fetchError && (
        <>
          {pendingLocations.length === 0 ? (
            <div className="text-green-700 font-semibold mt-6">
              No locations are pending approval 🎉
            </div>
          ) : (
            <table className="w-full border mt-4 bg-white shadow rounded text-sm">
              <thead className="bg-pink-100">
                <tr>
                  <th className="py-2 px-2 text-left">ID</th>
                  <th className="py-2 px-2 text-left">Name</th>
                  <th className="py-2 px-2 text-left">Address</th>
                  <th className="py-2 px-2 text-left">Coords</th>
                  <th className="py-2 px-2 text-left">User ID</th>
                  <th className="py-2 px-2 text-left">Submitted On</th>
                  <th className="py-2 px-2 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingLocations.map((loc) => (
                  <tr key={loc.id} className="border-b">
                    <td className="py-2 px-2">{loc.id}</td>
                    <td className="py-2 px-2">{loc.name}</td>
                    <td className="py-2 px-2">{loc.address || "—"}</td>
                    <td className="py-2 px-2">
                      {loc.latitude}, {loc.longitude}
                    </td>
                    <td className="py-2 px-2">{loc.user_id}</td>
                    <td className="py-2 px-2">{loc.created_at}</td>
                    <td className="py-2 px-2 text-center space-x-2">
                      <button
                        onClick={() => handleApprove(loc.id)}
                        disabled={actionInProgress === loc.id}
                        className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded disabled:opacity-50"
                      >
                        {actionInProgress === loc.id ? "Approving..." : "Approve"}
                      </button>
                      <button
                        onClick={() => handleReject(loc.id)}
                        disabled={actionInProgress === loc.id}
                        className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded disabled:opacity-50"
                      >
                        {actionInProgress === loc.id ? "Rejecting..." : "Reject"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  );
}
