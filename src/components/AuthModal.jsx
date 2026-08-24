import React from 'react';
import { X, Ticket, Grid } from 'lucide-react';

export default function AuthModal({
  authModalOpen,
  setAuthModalOpen,
  loginForm,
  setLoginForm,
  handleAuthSubmit
}) {
  if (!authModalOpen) return null;

  return (
    <div className="modal-backdrop" onClick={() => setAuthModalOpen(false)}>
      <div className="modal-content glass-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Authenticate with CineFlash</h3>
          <button className="modal-close" onClick={() => setAuthModalOpen(false)}>
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleAuthSubmit}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input 
              type="text" 
              className="form-input" 
              required 
              value={loginForm.name}
              onChange={(e) => setLoginForm(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Enter your name"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input 
              type="email" 
              className="form-input" 
              required 
              value={loginForm.email}
              onChange={(e) => setLoginForm(prev => ({ ...prev, email: e.target.value }))}
              placeholder="Enter your email"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Account Role</label>
            <div className="role-selector">
              <div 
                className={`role-option ${loginForm.role === 'customer' ? 'selected' : ''}`}
                onClick={() => setLoginForm(prev => ({ ...prev, role: 'customer' }))}
              >
                <Ticket size={20} style={{ margin: '0 auto 8px', color: loginForm.role === 'customer' ? 'white' : 'var(--text-secondary)' }} />
                <div style={{ fontSize: '13px', fontWeight: '600' }}>Customer</div>
              </div>
              
              <div 
                className={`role-option ${loginForm.role === 'organiser' ? 'selected' : ''}`}
                onClick={() => setLoginForm(prev => ({ ...prev, role: 'organiser' }))}
              >
                <Grid size={20} style={{ margin: '0 auto 8px', color: loginForm.role === 'organiser' ? 'white' : 'var(--text-secondary)' }} />
                <div style={{ fontSize: '13px', fontWeight: '600' }}>Organizer</div>
              </div>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '10px' }}>
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
}
