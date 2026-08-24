import React from 'react';
import { User, LogOut } from 'lucide-react';

export default function Navbar({ 
  activeTab, 
  setActiveTab, 
  currentUser, 
  handleLogout, 
  setAuthModalOpen,
  setSelectedShow
}) {
  return (
    <nav className="navbar scrolled">
      <div className="container nav-container">
        <div 
          className="logo-container" 
          onClick={() => { setSelectedShow(null); setActiveTab('home'); }} 
          style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px' }}
        >
          <img src="/assets/MAIN_LOGO.png" alt="CineFlash" className="logo-img" />
          <span style={{ fontSize: '24px', fontWeight: '800', fontFamily: 'var(--font-title)', color: 'white', display: 'flex', alignItems: 'center', gap: '6px' }}>
            CineFlash 🎫
          </span>
        </div>

        <div className="nav-links">
          <button 
            className={`nav-link ${activeTab === 'home' ? 'active' : ''}`}
            onClick={() => { setSelectedShow(null); setActiveTab('home'); }}
          >
            Home
          </button>
          <button 
            className={`nav-link ${activeTab === 'movies' ? 'active' : ''}`}
            onClick={() => { setSelectedShow(null); setActiveTab('movies'); }}
          >
            Movies
          </button>
          <button 
            className={`nav-link ${activeTab === 'concerts' ? 'active' : ''}`}
            onClick={() => { setSelectedShow(null); setActiveTab('concerts'); }}
          >
            Concerts
          </button>
          {currentUser && currentUser.role === 'customer' && (
            <button 
              className={`nav-link ${activeTab === 'history' ? 'active' : ''}`}
              onClick={() => { setSelectedShow(null); setActiveTab('history'); }}
            >
              My Bookings
            </button>
          )}
          {currentUser?.role === 'organiser' && (
            <button 
              className={`nav-link ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => { setSelectedShow(null); setActiveTab('dashboard'); }}
            >
              Dashboard
            </button>
          )}
          {currentUser?.role === 'admin' && (
            <button 
              className={`nav-link ${activeTab === 'admin' ? 'active' : ''}`}
              onClick={() => { setSelectedShow(null); setActiveTab('admin'); }}
            >
              Venues
            </button>
          )}
        </div>

        <div className="nav-auth">
          {currentUser ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '14px', fontWeight: '600' }}>{currentUser.name}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
                  {currentUser.role}
                </div>
              </div>
              <button className="btn btn-secondary" onClick={handleLogout} style={{ padding: '8px 16px' }}>
                <LogOut size={16} />
                Logout
              </button>
            </div>
          ) : (
            <button className="btn btn-primary" onClick={() => setAuthModalOpen(true)}>
              <User size={16} />
              Login
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
