import React from 'react';

export default function Footer({ setActiveTab }) {
  return (
    <footer style={{ 
      marginTop: 'auto', 
      padding: '40px 0', 
      background: '#04040a', 
      borderTop: '1px solid var(--border-color)', 
      color: 'var(--text-secondary)',
      fontSize: '13px'
    }}>
      <div className="container" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '30px' }}>
        <div style={{ flex: 1, minWidth: '250px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '15px' }}>
            <img src="/assets/MAIN_LOGO.png" alt="CineFlash Logo" style={{ height: '55px' }} />
            <span style={{ fontSize: '20px', fontWeight: '800', color: 'white', display: 'flex', alignItems: 'center', gap: '4px' }}>
              CineFlash 🎫
            </span>
          </div>
          <p>Your premium gateway to movies and events in India. Powered by real-time seat reservation technology.</p>
        </div>
        <div style={{ display: 'flex', gap: '50px', flexWrap: 'wrap' }}>
          <div>
            <h4 style={{ color: 'white', marginBottom: '12px' }}>Browse</h4>
            <p style={{ cursor: 'pointer', marginBottom: '6px' }} onClick={() => setActiveTab('movies')}>Movies</p>
            <p style={{ cursor: 'pointer', marginBottom: '6px' }} onClick={() => setActiveTab('concerts')}>Concerts</p>
          </div>
          <div>
            <h4 style={{ color: 'white', marginBottom: '12px' }}>Legal</h4>
            <p style={{ marginBottom: '6px' }}>Terms of Service</p>
            <p style={{ marginBottom: '6px' }}>Privacy Policy</p>
          </div>
          <div>
            <h4 style={{ color: 'white', marginBottom: '12px' }}>Contact</h4>
            <p style={{ marginBottom: '6px' }}>support@cineflash.in</p>
            <p>+91 22 4567 8901</p>
          </div>
        </div>
      </div>
      <div className="container" style={{ borderTop: '1px solid rgba(255,255,255,0.04)', marginTop: '30px', paddingTop: '20px', textAlign: 'center' }}>
        Copyright 2026 © CineFlash. All Rights Reserved.
      </div>
    </footer>
  );
}
