import React, { useState } from 'react';
import { Ticket, Calendar, ShieldCheck, HelpCircle, XCircle, ArrowRightCircle } from 'lucide-react';
import TicketModal from './TicketModal';

export default function BookingHistoryView({
  userBookings,
  handleCancelBooking,
  handleLoadOffer
}) {
  const [selectedTab, setSelectedTab] = useState('all'); // all, confirmed, waitlist, cancelled
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Filter Bookings
  const filteredBookings = userBookings.filter(b => {
    if (selectedTab === 'confirmed') return b.status === 'confirmed';
    if (selectedTab === 'waitlist') return b.status === 'waitlist' || b.status === 'offered';
    if (selectedTab === 'cancelled') return b.status === 'cancelled';
    return true; // 'all'
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'confirmed':
        return <span className="booking-status-tag confirmed">Confirmed</span>;
      case 'waitlist':
        return <span className="booking-status-tag waitlisted" style={{ background: 'rgba(255, 165, 2, 0.15)', color: 'var(--color-held)' }}>Waitlisted</span>;
      case 'offered':
        return <span className="booking-status-tag offered" style={{ background: 'rgba(16, 172, 132, 0.15)', color: '#10ac84' }}>Seat Offered</span>;
      case 'cancelled':
        return <span className="booking-status-tag cancelled">Cancelled</span>;
      default:
        return <span className="booking-status-tag">{status}</span>;
    }
  };

  const getIcon = (status) => {
    switch (status) {
      case 'confirmed':
        return <ShieldCheck size={20} color="var(--color-available)" />;
      case 'waitlist':
        return <HelpCircle size={20} color="var(--color-held)" />;
      case 'offered':
        return <ArrowRightCircle size={20} color="#10ac84" />;
      case 'cancelled':
        return <XCircle size={20} color="var(--color-booked)" />;
      default:
        return <Ticket size={20} />;
    }
  };

  return (
    <div className="container section">
      <h2 className="section-title" style={{ marginBottom: '30px' }}>Your Booking History</h2>

      {/* Navigation tabs for filtering bookings */}
      <div style={{
        display: 'flex',
        gap: '8px',
        background: 'rgba(255, 255, 255, 0.03)',
        padding: '6px',
        borderRadius: '12px',
        border: '1px solid var(--border-color)',
        marginBottom: '30px',
        width: 'fit-content',
        flexWrap: 'wrap'
      }}>
        {['all', 'confirmed', 'waitlist', 'cancelled'].map(tab => (
          <button
            key={tab}
            className={`nav-link ${selectedTab === tab ? 'active' : ''}`}
            onClick={() => setSelectedTab(tab)}
            style={{
              fontSize: '13px',
              padding: '8px 16px',
              textTransform: 'capitalize',
              borderRadius: '8px'
            }}
          >
            {tab === 'waitlist' ? 'Waitlisted' : tab === 'all' ? 'All Bookings' : tab + ' / Completed'}
          </button>
        ))}
      </div>

      {filteredBookings.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {filteredBookings.map(booking => {
            const isConfirmed = booking.status === 'confirmed';
            const isOffered = booking.status === 'offered';
            const isWaitlist = booking.status === 'waitlist';

            const bookingDate = new Date(booking.showDateTime).toLocaleDateString('en-IN', {
              weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
            });

            return (
              <div key={booking.id} className="booking-history-item" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '24px' }}>
                <div style={{ display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap', flex: 1 }}>
                  
                  {/* Status Indicator Icon */}
                  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {getIcon(booking.status)}
                  </div>

                  <div className="booking-info-group" style={{ flex: 1, minWidth: '220px' }}>
                    <h3 style={{ fontSize: '18px', color: 'white', marginBottom: '4px' }}>{booking.showTitle}</h3>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Showtime: {bookingDate}</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Venue: {booking.venueName}</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Seats: <strong>{booking.seats.join(', ')}</strong></div>
                    
                    {!isWaitlist && (
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'monospace', marginTop: '6px' }}>
                        ID: {booking.id}
                      </div>
                    )}

                    {isWaitlist && (
                      <div style={{ fontSize: '13px', color: 'var(--color-held)', fontWeight: '600', marginTop: '6px' }}>
                        Queue Position: #{booking.queuePosition}
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '12px', justifyContent: 'center' }}>
                  <div style={{ fontSize: '20px', fontWeight: '800', color: 'white' }}>₹{booking.amount}</div>
                  
                  {getStatusBadge(booking.status)}

                  <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                    {/* View Ticket QR modal CTA */}
                    {isConfirmed && (
                      <button
                        className="btn btn-secondary"
                        onClick={() => {
                          setSelectedTicket(booking);
                          setModalOpen(true);
                        }}
                        style={{ padding: '6px 14px', fontSize: '12px' }}
                      >
                        View Ticket
                      </button>
                    )}

                    {/* Claim waitlist seat offer CTA */}
                    {isOffered && (
                      <button
                        className="btn btn-primary"
                        onClick={() => handleLoadOffer(booking.id)}
                        style={{ padding: '6px 14px', fontSize: '12px', background: '#10ac84', border: 'none', boxShadow: 'none' }}
                      >
                        Claim Ticket Now
                      </button>
                    )}

                    {/* Cancel Booking CTA */}
                    {isConfirmed && (
                      <button 
                        className="btn btn-outline" 
                        onClick={() => handleCancelBooking(booking.id)}
                        style={{ padding: '6px 14px', fontSize: '12px', borderColor: 'var(--color-booked)', color: 'var(--color-booked)' }}
                      >
                        Cancel Ticket
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="glass-card" style={{ padding: '50px', textAlign: 'center', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }}>
          No bookings found in this category.
        </div>
      )}

      {/* Ticket Modal popup */}
      <TicketModal 
        isOpen={modalOpen} 
        onClose={() => {
          setModalOpen(false);
          setSelectedTicket(null);
        }} 
        ticket={selectedTicket} 
      />
    </div>
  );
}
