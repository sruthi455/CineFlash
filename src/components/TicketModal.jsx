import React from 'react';
import { X, Calendar, MapPin, Film, Receipt, ShieldCheck } from 'lucide-react';

export default function TicketModal({ isOpen, onClose, ticket }) {
  if (!isOpen || !ticket) return null;

  const showDate = new Date(ticket.showDateTime);
  const formattedDate = showDate.toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content glass-card" style={{ maxWidth: '500px', padding: '24px', background: '#090912' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'white' }}>
            <ShieldCheck size={22} color="var(--color-available)" />
            CineFlash Digital Ticket
          </h3>
          <button className="modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Movie / Show Details */}
          <div style={{ display: 'flex', gap: '16px' }}>
            <div style={{ flex: 1 }}>
              <span className="hero-tag" style={{ color: 'var(--color-available)', fontSize: '11px', display: 'block', marginBottom: '4px' }}>
                CONFIRMED RESERVATION
              </span>
              <h4 style={{ fontSize: '20px', color: 'white', marginBottom: '8px' }}>{ticket.showTitle}</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Calendar size={14} />
                  {formattedDate}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <MapPin size={14} />
                  {ticket.venueName}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Film size={14} />
                  Seats: <strong style={{ color: 'white' }}>{ticket.seats.join(', ')}</strong>
                </span>
              </div>
            </div>
          </div>

          <hr style={{ border: 'none', borderTop: '1px dashed var(--border-color)' }} />

          {/* Ticket Barcode QR Code */}
          <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px' }}>
            <img 
              src={ticket.qrCode} 
              alt="QR Entry Code" 
              style={{ border: '8px solid white', borderRadius: '8px', width: '220px', height: '220px', margin: '0 auto 10px' }} 
            />
            <div style={{ fontFamily: 'monospace', fontSize: '14px', color: 'var(--text-secondary)', letterSpacing: '2px' }}>
              REF: {ticket.id}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>
              Present this QR code to the usher at the gate.
            </div>
          </div>

          {/* Receipt Info */}
          <div className="glass-card" style={{ padding: '16px', background: 'rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px' }}>
              <span>Transaction ID</span>
              <span style={{ fontFamily: 'monospace' }}>TXN-{ticket.id.slice(3)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px' }}>
              <span>User Email</span>
              <span>{ticket.userEmail}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', fontWeight: '700', color: 'white', borderTop: '1px solid var(--border-color)', paddingTop: '8px', marginTop: '8px' }}>
              <span>Amount Paid</span>
              <span>₹{ticket.amount}</span>
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: '10px' }}>
            <button className="btn btn-primary" onClick={() => alert("Downloading PDF ticket... (Mock)")} style={{ flex: 1, justifyContent: 'center' }}>
              Download PDF Ticket
            </button>
            <button className="btn btn-secondary" onClick={onClose} style={{ flex: 1, justifyContent: 'center' }}>
              Close
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
