const API_BASE_URL = "http://localhost:5000";

// Get token from localStorage
const getToken = () => {
  return localStorage.getItem('jwt_token') || 
         localStorage.getItem('token') || 
         localStorage.getItem('authToken');
};

// Handle API responses
const handleResponse = async (response) => {
  if (!response.ok) {
    let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
    
    try {
      const errorData = await response.json();
      errorMessage = errorData.msg || errorData.error || errorMessage;
    } catch (e) {
      // If response is not JSON, use the status text
    }
    
    throw new Error(errorMessage);
  }
  
  return response.json();
};

// Get pending locations (admin only)
export const getPendingLocations = async () => {
  try {
    const token = getToken();
    console.log('📡 Fetching pending locations...');
    
    const response = await fetch(`${API_BASE_URL}/admin/locations/pending`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const data = await handleResponse(response);
    console.log(`✅ Found ${data.length} pending locations`);
    return data;
  } catch (error) {
    console.error("❌ Error fetching pending locations:", error);
    throw error;
  }
};

// 🆕 NEW: Get approved locations for the map
export const getApprovedLocations = async () => {
  try {
    console.log('📡 Fetching approved locations for map...');
    
    const response = await fetch(`${API_BASE_URL}/admin/locations/approved`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await handleResponse(response);
    console.log(`✅ Found ${data.length} approved locations`);
    return data;
  } catch (error) {
    console.error("❌ Error fetching approved locations:", error);
    throw error;
  }
};

// Approve location - FIXED VERSION
export const approveLocation = async (id, token = null) => {
  try {
    const authToken = token || getToken();
    console.log(`🟢 Approving location ${id}...`);
    
    const response = await fetch(`${API_BASE_URL}/admin/locations/${id}/approve`, {
      method: 'PUT', // FIXED: Changed from POST to PUT
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
      },
    });

    const data = await handleResponse(response);
    console.log(`✅ Location ${id} approved:`, data);
    return data;
  } catch (error) {
    console.error(`❌ Approve error for location ${id}:`, error);
    throw error;
  }
};

// Reject location - FIXED VERSION
export const rejectLocation = async (id, token = null) => {
  try {
    const authToken = token || getToken();
    console.log(`🔴 Rejecting location ${id}...`);
    
    const response = await fetch(`${API_BASE_URL}/admin/locations/${id}/reject`, {
      method: 'DELETE', // FIXED: Changed from POST to DELETE
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
      },
    });

    const data = await handleResponse(response);
    console.log(`✅ Location ${id} rejected:`, data);
    return data;
  } catch (error) {
    console.error(`❌ Reject error for location ${id}:`, error);
    throw error;
  }
};

// Submit new location (user function)
export const submitLocation = async (locationData) => {
  try {
    const token = getToken();
    console.log('📤 Submitting new location...');
    
    const response = await fetch(`${API_BASE_URL}/api/locations`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(locationData)
    });

    const data = await handleResponse(response);
    console.log('✅ Location submitted:', data);
    return data;
  } catch (error) {
    console.error("❌ Error submitting location:", error);
    throw error;
  }
};

// Get user's own submissions
export const getMySubmissions = async () => {
  try {
    const token = getToken();
    console.log('📡 Fetching my submissions...');
    
    const response = await fetch(`${API_BASE_URL}/api/locations/my-submissions`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const data = await handleResponse(response);
    console.log(`✅ Found ${data.length} of my submissions`);
    return data;
  } catch (error) {
    console.error("❌ Error fetching my submissions:", error);
    throw error;
  }
};

// Debug admin function
export const debugAdmin = async () => {
  try {
    const token = getToken();
    console.log('🐛 Running admin debug...');
    
    const response = await fetch(`${API_BASE_URL}/admin/debug`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const data = await handleResponse(response);
    console.log('✅ Debug data:', data);
    return data;
  } catch (error) {
    console.error("❌ Debug error:", error);
    throw error;
  }
};