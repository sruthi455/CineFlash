const API_BASE = '/api';

async function request(url, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  const response = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers,
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
  }
  return response.json();
}

export const api = {
  // Authentication
  login: (name, email, role) => 
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ name, email, role }),
    }),

  // Shows & Venues
  fetchShows: () => request('/shows'),
  fetchVenues: () => request('/venues'),
  fetchShowDetails: (id) => request(`/shows/${id}`),

  // Holds
  holdSeats: (showId, seats, userId) =>
    request('/bookings/hold', {
      method: 'POST',
      body: JSON.stringify({ showId, seats, userId }),
    }),
  
  releaseHolds: (showId, seats, userId) =>
    request('/bookings/release-hold', {
      method: 'POST',
      body: JSON.stringify({ showId, seats, userId }),
    }),

  // Bookings
  confirmBooking: (showId, seats, userId, userEmail, userName) =>
    request('/bookings/confirm', {
      method: 'POST',
      body: JSON.stringify({ showId, seats, userId, userEmail, userName }),
    }),
  
  cancelBooking: (bookingId) =>
    request('/bookings/cancel', {
      method: 'POST',
      body: JSON.stringify({ bookingId }),
    }),
  
  fetchUserBookings: (userId) => request(`/bookings/user/${userId}`),

  // Waitlist
  joinWaitlist: (showId, category, userId, userEmail, userName) =>
    request('/waitlist/join', {
      method: 'POST',
      body: JSON.stringify({ showId, category, userId, userEmail, userName }),
    }),
  
  claimWaitlistOffer: (offerId, userEmail, userName) =>
    request('/waitlist/claim', {
      method: 'POST',
      body: JSON.stringify({ offerId, userEmail, userName }),
    }),

  // Organiser Dashboard
  fetchOrganizerStats: () => request('/organiser/dashboard'),
  createShow: (showForm) =>
    request('/shows', {
      method: 'POST',
      body: JSON.stringify(showForm),
    }),
  
  // Admin Venues
  createVenue: (venueForm) =>
    request('/venues', {
      method: 'POST',
      body: JSON.stringify(venueForm),
    }),

  // Email notifications (Simulated Inbox)
  fetchEmails: () => request('/emails'),
  clearEmails: () =>
    fetch(`${API_BASE}/emails`, {
      method: 'DELETE',
    }).then(res => res.json()),
};
