const API_BASE_URL = "http://localhost:5000"; // Use your backend base URL

// Approve location
export const approveLocation = async (id, token) => {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/locations/${id}/approve`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      throw new Error("Failed to approve location");
    }

    return await res.json();
  } catch (error) {
    console.error("Approve error:", error);
    throw error;
  }
};

// Reject location
export const rejectLocation = async (id, token) => {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/locations/${id}/reject`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      throw new Error("Failed to reject location");
    }

    return await res.json();
  } catch (error) {
    console.error("Reject error:", error);
    throw error;
  }
};
