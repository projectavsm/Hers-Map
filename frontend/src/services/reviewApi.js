// reviewApi.js
// Responsibility: all network operations related to reviews (CRUD).
// This module is extracted from a previous monolithic service and is now
// dedicated to review endpoints only.

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

// Get token from localStorage (same helper as other services)
const getToken = () => {
  return localStorage.getItem('jwt_token') || 
         localStorage.getItem('token') || 
         localStorage.getItem('authToken');
};

// Shared response handler
const handleResponse = async (response) => {
  if (!response.ok) {
    let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
    try {
      const errorData = await response.json();
      errorMessage = errorData.msg || errorData.error || errorMessage;
    } catch (e) {
      // non-JSON response
    }
    throw new Error(errorMessage);
  }
  return response.json();
};

// -----------------------------------------------------------------------------
// Public API functions
// -----------------------------------------------------------------------------

/**
 * Fetch all reviews for a given location ID.
 * @param {number|string} locationId
 * @returns {Promise<Object>} JSON payload from backend
 */
export const getLocationReviews = async (locationId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/locations/${locationId}/reviews`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await handleResponse(response);
    return data;
  } catch (error) {
    console.error(`❌ Error fetching reviews for location ${locationId}:`, error);
    throw error;
  }
};

/**
 * Add a review to a location. Expects reviewData to contain at least { rating, comment }.
 */
export const addReview = async (locationId, reviewData) => {
  try {
    const token = getToken();
    const response = await fetch(`${API_BASE_URL}/api/locations/${locationId}/reviews`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(reviewData),
    });

    const data = await handleResponse(response);
    return data;
  } catch (error) {
    console.error(`❌ Error adding review to location ${locationId}:`, error);
    throw error;
  }
};

/**
 * Update an existing review. This endpoint is assumed to follow REST conventions.
 * If the backend does not yet support it, this will throw a 404/405.
 */
export const updateReview = async (reviewId, reviewData) => {
  try {
    const token = getToken();
    const response = await fetch(`${API_BASE_URL}/api/reviews/${reviewId}`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(reviewData),
    });

    const data = await handleResponse(response);
    return data;
  } catch (error) {
    console.error(`❌ Error updating review ${reviewId}:`, error);
    throw error;
  }
};

/**
 * Delete a review by its ID.
 */
export const deleteReview = async (reviewId) => {
  try {
    const token = getToken();
    const response = await fetch(`${API_BASE_URL}/api/reviews/${reviewId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const data = await handleResponse(response);
    return data;
  } catch (error) {
    console.error(`❌ Error deleting review ${reviewId}:`, error);
    throw error;
  }
};
