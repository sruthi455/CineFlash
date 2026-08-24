import React, { useState, useEffect } from 'react';
import { CheckCircle2, Clock, AlertTriangle } from 'lucide-react';

export default function ShowDetailView({
  shows,
  selectedShow,
  setSelectedShow,
  showDetailData,
  heldSeats,
  currentUser,
  handleSelectShow,
  handleSeatClick,
  handleReleaseAllHolds,
  handleConfirmBooking,
  bookingSuccess,
  holdTimeRemaining,
  formatTime,
  selectedCategory,
  setSelectedCategory,
  waitlistStatus,
  setWaitlistStatus,
  handleJoinWaitlist
}) {
  const listingShows = shows.filter(s => s.listingId === selectedShow.listingId);

  // Group shows by Date
  const dateGroups = {};
  listingShows.forEach(s => {
    const showDate = new Date(s.dateTime);
    const dateLabel = showDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    if (!dateGroups[dateLabel]) {
      dateGroups[dateLabel] = [];
    }
    dateGroups[dateLabel].push(s);
  });

  const uniqueDates = Object.keys(dateGroups);

  // Current selected date label
  const initialDateLabel = new Date(selectedShow.dateTime).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const [selectedDateLabel, setSelectedDateLabel] = useState(initialDateLabel);

  // Sync date label selection when selectedShow changes
  useEffect(() => {
    const dateLabel = new Date(selectedShow.dateTime).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    setSelectedDateLabel(dateLabel);
  }, [selectedShow.id, selectedShow.dateTime]);

  const availableShowsForDate = dateGroups[selectedDateLabel] || [];

  return (
    <div className="container section">
      {/* Show Details Header */}
      <div className="glass-card" style={{ display: 'flex', gap: '30px', padding: '30px', flexWrap: 'wrap', marginBottom: '40px' }}>
        <img 
          src={selectedShow.image} 
          alt={selectedShow.title} 
          style={{ width: '220px', borderRadius: '12px', objectFit: 'cover', boxShadow: '0 8px 24px rgba(0,0,0,0.5)' }} 
        />
        <div style={{ flex: 1, minWidth: '280px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <span className="hero-tag" style={{ color: selectedShow.type === 'movie' ? '#ff4757' : '#00cec9' }}>
            {selectedShow.type === 'movie' ? 'Movie Selection' : 'Concert Selection'}
          </span>
          <h2 style={{ fontSize: '2.5rem', marginBottom: '10px' }}>{selectedShow.title}</h2>
          <div className="hero-meta" style={{ marginBottom: '15px' }}>
            <span>⭐ 8.2 Rating</span>
            <span>|</span>
            <span>{selectedShow.runtime}</span>
            <span>|</span>
            <span>{selectedShow.format}</span>
          </div>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '15px' }}>
            <strong>Genre:</strong> {selectedShow.genres.join(', ')}
          </p>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '15px' }}>
            <strong>Cast:</strong> {selectedShow.cast}
          </p>
        </div>
      </div>

      {/* Sequential Booking Steps Selector */}
      <div className="glass-card" style={{ padding: '30px', marginBottom: '40px' }}>
        <h3 style={{ marginBottom: '24px', fontSize: '20px', color: 'white', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
          Select Date & Showtime
        </h3>
        
        {/* Step 1: Date Chips Picker */}
        <div style={{ marginBottom: '25px' }}>
          <h4 style={{ marginBottom: '12px', color: 'var(--text-secondary)', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Step 1: Choose Date
          </h4>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {uniqueDates.map(dateLabel => {
              const isSelected = dateLabel === selectedDateLabel;
              return (
                <button
                  key={dateLabel}
                  className={`btn ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => {
                    setSelectedDateLabel(dateLabel);
                    // Automatically pre-select first show of that date to keep booking state valid
                    const showsForDate = dateGroups[dateLabel] || [];
                    if (showsForDate.length > 0) {
                      handleSelectShow(showsForDate[0]);
                    }
                  }}
                  style={{ padding: '10px 20px', fontSize: '14px', borderRadius: '30px' }}
                >
                  {dateLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Showtimes Picker */}
        <div>
          <h4 style={{ marginBottom: '12px', color: 'var(--text-secondary)', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Step 2: Choose Showtime
          </h4>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {availableShowsForDate.map(s => {
              const showDate = new Date(s.dateTime);
              const isSelected = s.id === selectedShow.id;
              const timeLabel = showDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
              return (
                <button
                  key={s.id}
                  className={`btn ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => handleSelectShow(s)}
                  style={{ padding: '10px 24px', fontSize: '14px', borderRadius: '8px' }}
                >
                  {timeLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Step 3: Visual Seat Booking Layout */}
      {showDetailData ? (
        <div>
          <h3 style={{ marginBottom: '24px', fontSize: '20px', color: 'white', paddingLeft: '10px' }}>
            Step 3: Choose Seats & Checkout
          </h3>
          
          <div className="booking-grid">
            
            {/* Left Side: Seat Map */}
            <div className="glass-card seat-map-card">
              <h3 style={{ marginBottom: '30px', textAlign: 'center' }}>Choose Your Seats</h3>
              
              {/* Screen Projection */}
              <div className="screen-indicator">
                <div className="screen-text">SCREEN</div>
              </div>

              {/* Seat Map Visual Grid */}
              <div className="seat-grid-container">
                {Array.from({ length: showDetailData.venueLayout.rows }).map((_, rIndex) => {
                  const rowLetter = String.fromCharCode(65 + rIndex); // A, B, C, ...
                  const category = showDetailData.venueLayout.categories[rowLetter] || 'Standard';
                  
                  return (
                    <div key={rowLetter} className="seat-row">
                      <div className="row-label">{rowLetter}</div>
                      
                      {Array.from({ length: showDetailData.venueLayout.cols }).map((_, cIndex) => {
                        const seatNum = `${rowLetter}${cIndex + 1}`;
                        const seatInfo = showDetailData.seats[seatNum];
                        
                        let seatClass = 'available-standard';
                        let isAvailable = true;

                        if (category === 'Premium') {
                          seatClass = 'available-premium';
                        }

                        if (seatInfo) {
                          isAvailable = false;
                          if (seatInfo.status === 'booked') {
                            seatClass = 'booked';
                          } else if (seatInfo.status === 'held') {
                            if (currentUser && seatInfo.userId === currentUser.id) {
                              seatClass = 'held-self';
                              isAvailable = true; // Can click to release
                            } else {
                              seatClass = 'held-other';
                            }
                          }
                        }

                        // Add spacer in the middle for a movie walkway vibe
                        const isMiddle = cIndex === Math.floor(showDetailData.venueLayout.cols / 2);

                        return (
                          <React.Fragment key={seatNum}>
                            {isMiddle && <div className="seat-spacer"></div>}
                            <div 
                              className={`seat ${seatClass}`}
                              onClick={() => handleSeatClick(seatNum, isAvailable)}
                              title={`${seatNum} (${category}) - ₹${showDetailData.pricing[category]}`}
                            >
                              {seatNum}
                            </div>
                          </React.Fragment>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {/* Legend Restructured into Two Clean Rows */}
              <div className="seat-legend-container">
                {/* Row 1: Seating Categories */}
                <div className="seat-legend-row">
                  <span className="legend-row-title">Categories:</span>
                  <div className="legend-item">
                    <div className="legend-color" style={{ background: 'rgba(46, 213, 115, 0.2)', border: '1.5px solid var(--color-available)' }}></div>
                    <span>Standard (₹{showDetailData.pricing.Standard})</span>
                  </div>
                  <div className="legend-item">
                    <div className="legend-color" style={{ background: 'rgba(0, 184, 148, 0.25)', border: '1.5px solid #00cec9' }}></div>
                    <span>Premium (₹{showDetailData.pricing.Premium})</span>
                  </div>
                </div>
                
                {/* Row 2: Seating Statuses */}
                <div className="seat-legend-row">
                  <span className="legend-row-title">Statuses:</span>
                  <div className="legend-item">
                    <div className="legend-color" style={{ background: 'var(--color-held)' }}></div>
                    <span>Selected (You)</span>
                  </div>
                  <div className="legend-item">
                    <div className="legend-color" style={{ background: 'rgba(255, 165, 2, 0.2)', border: '1.5px solid rgba(255, 165, 2, 0.4)' }}></div>
                    <span>Held (Others)</span>
                  </div>
                  <div className="legend-item">
                    <div className="legend-color" style={{ background: 'rgba(255, 71, 87, 0.2)', border: '1.5px solid rgba(255, 71, 87, 0.5)' }}></div>
                    <span>Booked</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Side: Checkout Details Drawer */}
            <div className="glass-card checkout-card">
              {bookingSuccess ? (
                /* Booking Success Screen with QR Ticket */
                <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  <CheckCircle2 size={48} color="var(--color-available)" style={{ margin: '0 auto' }} />
                  <h3>Booking Confirmed!</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                    We sent your tickets with a QR code to <strong>{bookingSuccess.userEmail}</strong>.
                  </p>
                  
                  <div style={{ background: 'rgba(255,255,255,0.03)', padding: '15px', borderRadius: '10px', margin: '10px 0' }}>
                    <div style={{ fontWeight: '700', fontSize: '15px', marginBottom: '8px' }}>{bookingSuccess.showTitle}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Ref: {bookingSuccess.id}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Seats: {bookingSuccess.seats.join(', ')}</div>
                  </div>

                  <img 
                    src={bookingSuccess.qrCode} 
                    alt="QR Ticket Code" 
                    style={{ border: '4px solid white', borderRadius: '8px', width: '180px', height: '180px', margin: '0 auto' }} 
                  />

                  <button className="btn btn-secondary" onClick={() => handleSelectShow(selectedShow)} style={{ marginTop: '10px' }}>
                    Book More Tickets
                  </button>
                </div>
              ) : (
                /* Standard Checkout / Hold TTL details */
                <div>
                  <h3 style={{ marginBottom: '20px' }}>Reservation Summary</h3>
                  
                  {heldSeats.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                      
                      {/* Timer Alert */}
                      <div className="timer-container">
                        <Clock size={16} />
                        <span>Held seats release in: {formatTime(holdTimeRemaining)}</span>
                      </div>

                      <div className="summary-list">
                        {heldSeats.map(seat => {
                          const rowLetter = seat.charAt(0);
                          const cat = showDetailData.venueLayout.categories[rowLetter] || 'Standard';
                          const price = showDetailData.pricing[cat];
                          return (
                            <div key={seat} className="summary-row">
                              <span>Seat {seat} ({cat})</span>
                              <span>₹{price}</span>
                            </div>
                          );
                        })}
                        
                        <div className="summary-row total">
                          <span>Total Amount</span>
                          <span>
                            ₹{heldSeats.reduce((sum, seat) => {
                              const rowLetter = seat.charAt(0);
                              const cat = showDetailData.venueLayout.categories[rowLetter] || 'Standard';
                              return sum + showDetailData.pricing[cat];
                            }, 0)}
                          </span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <button className="btn btn-primary" onClick={handleConfirmBooking} style={{ justifyContent: 'center' }}>
                          Confirm & Pay (₹{heldSeats.reduce((sum, seat) => {
                            const rowLetter = seat.charAt(0);
                            const cat = showDetailData.venueLayout.categories[rowLetter] || 'Standard';
                            return sum + showDetailData.pricing[cat];
                          }, 0)})
                        </button>
                        
                        <button className="btn btn-secondary" onClick={handleReleaseAllHolds} style={{ justifyContent: 'center' }}>
                          Cancel Selection
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '20px' }}>
                        Select seats on the map to start your booking process.
                      </p>

                      {/* Sold out waitlist section */}
                      <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '20px', marginTop: '20px' }}>
                        <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', color: 'white', marginBottom: '10px' }}>
                          <AlertTriangle size={16} color="var(--color-waitlist)" />
                          Waitlist Option
                        </h4>
                        <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '15px' }}>
                          If a seating category is fully booked, you can join the queue. When a booking cancels, the system automatically offers it to waitlisted users.
                        </p>
                        
                        <div className="form-group" style={{ marginBottom: '12px' }}>
                          <label className="form-label">Select Seating Category</label>
                          <select 
                            className="form-input" 
                            value={selectedCategory} 
                            onChange={(e) => { setSelectedCategory(e.target.value); setWaitlistStatus(null); }}
                            style={{ background: 'var(--bg-secondary)', color: 'white' }}
                          >
                            <option value="Standard" style={{ background: 'var(--bg-secondary)', color: 'white' }}>
                              Standard (₹{showDetailData.pricing.Standard})
                            </option>
                            <option value="Premium" style={{ background: 'var(--bg-secondary)', color: 'white' }}>
                              Premium (₹{showDetailData.pricing.Premium})
                            </option>
                          </select>
                        </div>

                        {waitlistStatus ? (
                          <div style={{ background: 'rgba(255, 127, 80, 0.1)', border: '1px solid rgba(255, 127, 80, 0.2)', padding: '12px', borderRadius: '8px', fontSize: '13px', color: 'var(--color-waitlist)' }}>
                            Joined! Queue Position: <strong>#{waitlistStatus.position}</strong>. We will email you if a slot opens.
                          </div>
                        ) : (
                          <button className="btn btn-outline" onClick={handleJoinWaitlist} style={{ width: '100%', justifyContent: 'center', fontSize: '13px' }}>
                            Join Category Waitlist
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="glass-card" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          Please select a showtime above to load the seat layout.
        </div>
      )}
    </div>
  );
}
