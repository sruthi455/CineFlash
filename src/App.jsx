import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { api } from './services/api';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import EmailInbox from './components/EmailInbox';
import AuthModal from './components/AuthModal';
import HomeView from './components/HomeView';
import ShowDetailView from './components/ShowDetailView';
import BookingHistoryView from './components/BookingHistoryView';
import OrganizerDashboardView from './components/OrganizerDashboardView';
import AdminVenueView from './components/AdminVenueView';

export default function App() {
  // Navigation & Authentication states
  const [activeTab, setActiveTab] = useState('home'); // home, movies, concerts, history, dashboard, admin
  const [currentUser, setCurrentUser] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [loginForm, setLoginForm] = useState({ name: '', email: '', role: 'customer' });
  
  // Simulated Email Inbox states
  const [inboxOpen, setInboxOpen] = useState(false);
  const [emails, setEmails] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  // Content states
  const [shows, setShows] = useState([]);
  const [venues, setVenues] = useState([]);
  const [selectedShow, setSelectedShow] = useState(null);
  const [showDetailData, setShowDetailData] = useState(null);
  const [heldSeats, setHeldSeats] = useState([]);
  const [holdExpiresAt, setHoldExpiresAt] = useState(null);
  const [holdTimeRemaining, setHoldTimeRemaining] = useState(0); // in seconds
  
  // Booking status state
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [waitlistStatus, setWaitlistStatus] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('Standard');
  
  // Organizer Dashboard stats
  const [dashboardStats, setDashboardStats] = useState(null);
  
  // Waitlist claim state (URL query route trigger /claim-seat?offerId=...)
  const [activeOffer, setActiveOffer] = useState(null);
  const [offerTimeRemaining, setOfferTimeRemaining] = useState(0);

  // User Reservation list
  const [userBookings, setUserBookings] = useState([]);

  // Forms
  const [newShowForm, setNewShowForm] = useState({
    title: '', type: 'movie', image: '', runtime: '', genres: '', cast: '', format: '2D', venueId: '', dateTime: '', premiumPrice: 349, standardPrice: 149
  });
  const [newVenueForm, setNewVenueForm] = useState({
    name: '', rows: 8, cols: 10, premiumRows: 'A,B'
  });

  const timerRef = useRef(null);
  const offerTimerRef = useRef(null);
  const pollingRef = useRef(null);

  // Load User session & Initial Data
  useEffect(() => {
    const savedUser = localStorage.getItem('cineflash_user');
    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser));
    }
    fetchShows();
    fetchVenues();
    
    // Poll for mock emails
    fetchEmails();
    const emailInterval = setInterval(fetchEmails, 4000);

    // Watch for waitlist claim route in query parameters
    const checkOfferUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const offerId = params.get('offerId');
      if (offerId) {
        handleLoadOffer(offerId);
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    };
    checkOfferUrl();

    return () => {
      clearInterval(emailInterval);
      clearInterval(timerRef.current);
      clearInterval(offerTimerRef.current);
      clearInterval(pollingRef.current);
    };
  }, []);

  // Sync polling when show details or view changes
  useEffect(() => {
    if (selectedShow) {
      // Start polling show details every 3 seconds for real-time seat maps
      clearInterval(pollingRef.current);
      pollingRef.current = setInterval(() => {
        pollShowDetails(selectedShow.id);
      }, 3000);
    } else {
      clearInterval(pollingRef.current);
    }
    return () => clearInterval(pollingRef.current);
  }, [selectedShow]);

  // Handle seat hold countdown timer
  useEffect(() => {
    if (heldSeats.length > 0 && holdExpiresAt) {
      const interval = setInterval(() => {
        const remaining = Math.max(0, Math.floor((new Date(holdExpiresAt).getTime() - Date.now()) / 1000));
        setHoldTimeRemaining(remaining);
        if (remaining <= 0) {
          clearInterval(interval);
          handleReleaseAllHolds();
          alert("Your seat holds have expired and the seats were released.");
        }
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [heldSeats, holdExpiresAt]);

  // Handle waitlist offer countdown timer
  useEffect(() => {
    if (activeOffer) {
      const interval = setInterval(() => {
        const remaining = Math.max(0, Math.floor((new Date(activeOffer.expiresAt).getTime() - Date.now()) / 1000));
        setOfferTimeRemaining(remaining);
        if (remaining <= 0) {
          clearInterval(interval);
          setActiveOffer(null);
          alert("This waitlist booking offer has expired.");
        }
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [activeOffer]);

  // Sync user bookings list fetch
  useEffect(() => {
    if (activeTab === 'history' && currentUser) {
      fetchUserBookings(currentUser.id);
    }
  }, [activeTab, currentUser]);

  // Fetch stats when organiser dashboard opens
  useEffect(() => {
    if (activeTab === 'dashboard' && currentUser?.role === 'organiser') {
      fetchOrganizerStats();
    }
  }, [activeTab, currentUser]);

  // Fetch Lists
  const fetchShows = async () => {
    try {
      const data = await api.fetchShows();
      setShows(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchVenues = async () => {
    try {
      const data = await api.fetchVenues();
      setVenues(data);
      if (data.length > 0) {
        setNewShowForm(prev => ({ ...prev, venueId: data[0].id }));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchEmails = async () => {
    try {
      const data = await api.fetchEmails();
      const previousEmailsCount = parseInt(localStorage.getItem('cineflash_emails_count') || '0');
      if (data.length > previousEmailsCount) {
        setUnreadCount(data.length - previousEmailsCount);
      }
      setEmails(data);
    } catch (e) {
      console.error(e);
    }
  };

  const clearEmails = async () => {
    try {
      await api.clearEmails();
      setEmails([]);
      setUnreadCount(0);
      localStorage.setItem('cineflash_emails_count', '0');
    } catch (e) {
      console.error(e);
    }
  };

  // Poll details dynamically
  const pollShowDetails = async (id) => {
    try {
      const data = await api.fetchShowDetails(id);
      setShowDetailData(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSelectShow = async (show) => {
    setSelectedShow(show);
    setHeldSeats([]);
    setBookingSuccess(null);
    setWaitlistStatus(null);
    await pollShowDetails(show.id);
  };

  // Auth Operations
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (!loginForm.name || !loginForm.email) return;

    try {
      const user = await api.login(loginForm.name, loginForm.email, loginForm.role);
      setCurrentUser(user);
      localStorage.setItem('cineflash_user', JSON.stringify(user));
      setAuthModalOpen(false);

      if (user.role === 'organiser') {
        setActiveTab('dashboard');
        fetchOrganizerStats();
      } else if (user.role === 'admin') {
        setActiveTab('admin');
      } else {
        setActiveTab('home');
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleLogout = () => {
    handleReleaseAllHolds();
    setCurrentUser(null);
    localStorage.removeItem('cineflash_user');
    setActiveTab('home');
  };

  // Seat hold operations
  const handleSeatClick = async (seatNum, isAvailable) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    if (!isAvailable) return;

    if (heldSeats.includes(seatNum)) {
      try {
        await api.releaseHolds(selectedShow.id, [seatNum], currentUser.id);
        setHeldSeats(prev => prev.filter(s => s !== seatNum));
        pollShowDetails(selectedShow.id);
      } catch (e) {
        console.error(e);
      }
      return;
    }

    try {
      const data = await api.holdSeats(selectedShow.id, [seatNum], currentUser.id);
      setHeldSeats(prev => [...prev, seatNum]);
      setHoldExpiresAt(data.expiresAt);
      pollShowDetails(selectedShow.id);
    } catch (e) {
      alert(e.message || "Failed to hold seat due to server connection issues.");
      pollShowDetails(selectedShow.id);
    }
  };

  const handleReleaseAllHolds = async () => {
    if (heldSeats.length === 0 || !currentUser || !selectedShow) return;
    try {
      await api.releaseHolds(selectedShow.id, heldSeats, currentUser.id);
      setHeldSeats([]);
      setHoldExpiresAt(null);
      pollShowDetails(selectedShow.id);
    } catch (e) {
      console.error(e);
    }
  };

  // Confirm booking
  const handleConfirmBooking = async () => {
    if (!currentUser || heldSeats.length === 0) return;

    try {
      const booking = await api.confirmBooking(
        selectedShow.id,
        heldSeats,
        currentUser.id,
        currentUser.email,
        currentUser.name
      );
      setBookingSuccess(booking);
      setHeldSeats([]);
      setHoldExpiresAt(null);
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 }
      });
      pollShowDetails(selectedShow.id);
    } catch (e) {
      alert(e.message || "Failed to confirm booking.");
    }
  };

  // Cancel booking
  const handleCancelBooking = async (bookingId) => {
    if (!confirm("Are you sure you want to cancel this booking? This seat will be offered immediately to waiting customers.")) return;
    try {
      const data = await api.cancelBooking(bookingId);
      alert(data.message);
      if (selectedShow) pollShowDetails(selectedShow.id);
      fetchShows();
      if (currentUser) {
        fetchUserBookings(currentUser.id);
      }
    } catch (e) {
      alert(e.message || "Failed to cancel booking.");
    }
  };

  // Join waitlist
  const handleJoinWaitlist = async () => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const data = await api.joinWaitlist(
        selectedShow.id,
        selectedCategory,
        currentUser.id,
        currentUser.email,
        currentUser.name
      );
      setWaitlistStatus({ success: true, position: data.position });
    } catch (e) {
      alert(e.message || "Failed to join waitlist.");
    }
  };

  // Claim waitlist offer link clicked
  const handleLoadOffer = async (offerId) => {
    try {
      const emailsList = await api.fetchEmails();
      const relatedEmail = emailsList.find(e => e.html.includes(offerId));
      if (relatedEmail) {
        setActiveOffer({
          id: offerId,
          expiresAt: new Date(Date.now() + 115 * 1000).toISOString(),
          emailBody: relatedEmail.html
        });
        setActiveTab('home');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleClaimOffer = async () => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    try {
      await api.claimWaitlistOffer(activeOffer.id, currentUser.email, currentUser.name);
      alert("Booking complete! Ticket issued successfully.");
      setActiveOffer(null);
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 }
      });
      fetchShows();
    } catch (e) {
      alert(e.message || "Failed to claim offer.");
    }
  };

  // Fetch organizer stats
  const fetchOrganizerStats = async () => {
    try {
      const data = await api.fetchOrganizerStats();
      setDashboardStats(data);
    } catch (e) {
      console.error(e);
    }
  };

  // Handle Create Show form submission
  const handleCreateShow = async (e) => {
    e.preventDefault();
    const pricing = {
      Premium: parseInt(newShowForm.premiumPrice),
      Standard: parseInt(newShowForm.standardPrice)
    };

    try {
      await api.createShow({ ...newShowForm, pricing });
      alert("New event listing created successfully!");
      fetchShows();
      fetchOrganizerStats();
      setNewShowForm({
        title: '', type: 'movie', image: '', runtime: '', genres: '', cast: '', format: '2D', venueId: venues[0]?.id || '', dateTime: '', premiumPrice: 349, standardPrice: 149
      });
    } catch (e) {
      alert(e.message || "Failed to create event listing.");
    }
  };

  // Handle Create Venue form submission
  const handleCreateVenue = async (e) => {
    e.preventDefault();
    const premiumRowLetters = newVenueForm.premiumRows.split(',').map(r => r.trim().toUpperCase());
    
    const categories = {};
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    for (let i = 0; i < parseInt(newVenueForm.rows); i++) {
      const row = alphabet.charAt(i);
      categories[row] = premiumRowLetters.includes(row) ? 'Premium' : 'Standard';
    }

    try {
      await api.createVenue({
        name: newVenueForm.name,
        rows: parseInt(newVenueForm.rows),
        cols: parseInt(newVenueForm.cols),
        categories
      });
      alert("New venue added successfully!");
      fetchVenues();
      setNewVenueForm({ name: '', rows: 8, cols: 10, premiumRows: 'A,B' });
    } catch (e) {
      alert(e.message || "Failed to create venue.");
    }
  };

  const fetchUserBookings = async (userId) => {
    try {
      const data = await api.fetchUserBookings(userId);
      setUserBookings(data.reverse());
    } catch (e) {
      console.error(e);
    }
  };

  // Utility to format seconds
  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainingSecs.toString().padStart(2, '0')}`;
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      
      {/* NAVIGATION NAVBAR */}
      <Navbar 
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        handleLogout={handleLogout}
        setAuthModalOpen={setAuthModalOpen}
        setSelectedShow={setSelectedShow}
      />

      {/* MOCK CLAIM OFFER TICKER */}
      {activeOffer && (
        <div style={{
          background: 'linear-gradient(to right, #20bf6b, #0984e3)',
          padding: '12px 20px',
          color: 'white',
          textAlign: 'center',
          fontWeight: '600',
          fontSize: '15px',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '20px',
          zIndex: 99
        }}>
          <span>🎁 Waitlist seat offered! You have <strong>{formatTime(offerTimeRemaining)}</strong> to claim it!</span>
          <button className="btn btn-primary" onClick={handleClaimOffer} style={{ background: 'white', color: 'black', padding: '6px 16px', boxShadow: 'none' }}>
            Claim Ticket
          </button>
          <button className="btn btn-secondary" onClick={() => setActiveOffer(null)} style={{ background: 'transparent', border: '1px solid white', padding: '6px 12px' }}>
            Dismiss
          </button>
        </div>
      )}

      {/* MAIN APP CONTENT */}
      <main style={{ flexGrow: 1 }}>
        
        {/* VIEW: SHOW DETAILS PAGE */}
        {selectedShow ? (
          <ShowDetailView 
            shows={shows}
            selectedShow={selectedShow}
            setSelectedShow={setSelectedShow}
            showDetailData={showDetailData}
            heldSeats={heldSeats}
            currentUser={currentUser}
            handleSelectShow={handleSelectShow}
            handleSeatClick={handleSeatClick}
            handleReleaseAllHolds={handleReleaseAllHolds}
            handleConfirmBooking={handleConfirmBooking}
            bookingSuccess={bookingSuccess}
            holdTimeRemaining={holdTimeRemaining}
            formatTime={formatTime}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            waitlistStatus={waitlistStatus}
            setWaitlistStatus={setWaitlistStatus}
            handleJoinWaitlist={handleJoinWaitlist}
          />
        ) : (
          <div>
            {/* VIEW: HOME / MOVIES / CONCERTS PAGES */}
            {(activeTab === 'home' || activeTab === 'movies' || activeTab === 'concerts') && (
              <HomeView 
                activeTab={activeTab}
                shows={shows}
                handleSelectShow={handleSelectShow}
                setActiveTab={setActiveTab}
              />
            )}

            {/* VIEW: MY BOOKINGS HISTORY */}
            {activeTab === 'history' && (
              <BookingHistoryView 
                userBookings={userBookings}
                handleCancelBooking={handleCancelBooking}
                handleLoadOffer={handleLoadOffer}
              />
            )}

            {/* VIEW: ORGANISER DASHBOARD */}
            {activeTab === 'dashboard' && currentUser?.role === 'organiser' && (
              <OrganizerDashboardView 
                dashboardStats={dashboardStats}
                newShowForm={newShowForm}
                setNewShowForm={setNewShowForm}
                venues={venues}
                handleCreateShow={handleCreateShow}
              />
            )}

            {/* VIEW: ADMIN VENUE DESIGNER */}
            {activeTab === 'admin' && currentUser?.role === 'admin' && (
              <AdminVenueView 
                venues={venues}
                newVenueForm={newVenueForm}
                setNewVenueForm={setNewVenueForm}
                handleCreateVenue={handleCreateVenue}
              />
            )}
          </div>
        )}
      </main>

      {/* AUTH REGISTRATION / LOGIN MODAL */}
      <AuthModal 
        authModalOpen={authModalOpen}
        setAuthModalOpen={setAuthModalOpen}
        loginForm={loginForm}
        setLoginForm={setLoginForm}
        handleAuthSubmit={handleAuthSubmit}
      />

      {/* FLOATING SIMULATED EMAIL INBOX */}
      <EmailInbox 
        inboxOpen={inboxOpen}
        setInboxOpen={setInboxOpen}
        unreadCount={unreadCount}
        setUnreadCount={setUnreadCount}
        emails={emails}
        clearEmails={clearEmails}
        selectedEmail={selectedEmail}
        setSelectedEmail={setSelectedEmail}
        handleLoadOffer={handleLoadOffer}
      />

      {/* FOOTER */}
      <Footer setActiveTab={setActiveTab} />

    </div>
  );
}
