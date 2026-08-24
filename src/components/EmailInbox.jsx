import React from 'react';
import { Mail, Trash2, X } from 'lucide-react';

export default function EmailInbox({
  inboxOpen,
  setInboxOpen,
  unreadCount,
  setUnreadCount,
  emails,
  clearEmails,
  selectedEmail,
  setSelectedEmail,
  handleLoadOffer
}) {
  return (
    <>
      {/* FLOATING SIMULATED EMAIL INBOX TOGGLE */}
      <div>
        <button 
          className="inbox-toggle animate-pulse" 
          onClick={() => {
            setInboxOpen(!inboxOpen);
            setUnreadCount(0);
            localStorage.setItem('cineflash_emails_count', emails.length.toString());
          }}
          title="CineFlash Simulated Inbox Alerts"
        >
          <Mail size={24} />
          {unreadCount > 0 && <span className="inbox-badge">{unreadCount}</span>}
        </button>

        {inboxOpen && (
          <div className="inbox-panel glass-card">
            <div className="inbox-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Mail size={18} color="var(--bg-active)" />
                <h4 style={{ color: 'white' }}>Simulated Email Inbox</h4>
              </div>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <button 
                  onClick={clearEmails} 
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                  title="Clear Inbox"
                >
                  <Trash2 size={16} />
                </button>
                <button className="modal-close" onClick={() => setInboxOpen(false)}>
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="inbox-body">
              {emails.length > 0 ? (
                emails.map(email => (
                  <div key={email.id} className="inbox-email">
                    <div className="email-meta">
                      <span>To: {email.to}</span>
                      <span>{new Date(email.sentAt).toLocaleTimeString()}</span>
                    </div>
                    <div className="email-subject">{email.subject}</div>
                    <button className="email-view-btn" onClick={() => setSelectedEmail(email)}>
                      Open Notification
                    </button>
                  </div>
                ))
              ) : (
                <div style={{ color: 'var(--text-secondary)', textAlign: 'center', fontSize: '13px', padding: '20px 0' }}>
                  Your inbox is empty. Bookings, cancellations, and waitlist links will show up here.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* EMAIL VIEW MODAL BACKDROP */}
      {selectedEmail && (
        <div className="modal-backdrop" onClick={() => setSelectedEmail(null)}>
          <div className="modal-content glass-card" style={{ maxWidth: '600px', padding: '10px', background: '#0a0a14' }} onClick={(e) => e.stopPropagation()}>
            <div className="inbox-header" style={{ border: 'none', background: 'transparent' }}>
              <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                Subject: <strong>{selectedEmail.subject}</strong>
              </div>
              <button className="modal-close" onClick={() => setSelectedEmail(null)}>
                <X size={20} />
              </button>
            </div>
            
            <div 
              style={{ padding: '15px', maxHeight: '75vh', overflowY: 'auto', borderRadius: '8px' }}
              dangerouslySetInnerHTML={{ __html: selectedEmail.html }} 
              onClick={(e) => {
                // If they click on waitlist claim links inside HTML, trigger routing dynamically
                const link = e.target.closest('a');
                if (link && link.href.includes('offerId=')) {
                  e.preventDefault();
                  const offerId = new URL(link.href).searchParams.get('offerId');
                  handleLoadOffer(offerId);
                  setSelectedEmail(null);
                  setInboxOpen(false);
                }
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}
