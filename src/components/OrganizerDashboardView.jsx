import React from 'react';
import { Plus } from 'lucide-react';

export default function OrganizerDashboardView({
  dashboardStats,
  newShowForm,
  setNewShowForm,
  venues,
  handleCreateShow
}) {
  return (
    <div className="container section">
      <h2 className="section-title" style={{ marginBottom: '35px' }}>Organiser Analytics & Listings</h2>
      
      {dashboardStats && (
        <div>
          {/* Stat boxes */}
          <div className="dashboard-grid">
            <div className="glass-card stat-card">
              <span className="stat-label">Total Bookings</span>
              <span className="stat-value">{dashboardStats.totalBookings}</span>
            </div>
            <div className="glass-card stat-card" style={{ borderLeft: '3px solid #2ed573' }}>
              <span className="stat-label">Total Revenue</span>
              <span className="stat-value">₹{dashboardStats.totalRevenue}</span>
            </div>
            <div className="glass-card stat-card" style={{ borderLeft: '3px solid #ff7f50' }}>
              <span className="stat-label">Active Listings</span>
              <span className="stat-value">{dashboardStats.showStats.length}</span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '30px', flexWrap: 'wrap' }}>
            
            {/* Left: Show Revenue Table */}
            <div className="glass-card dashboard-table-card">
              <h3 style={{ marginBottom: '20px' }}>Shows & Revenue Summary</h3>
              <table className="table">
                <thead>
                  <tr>
                    <th>Show / Event</th>
                    <th>Date</th>
                    <th>Tickets Sold</th>
                    <th>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboardStats.showStats.map(stat => (
                    <tr key={stat.showId}>
                      <td style={{ fontWeight: '600' }}>{stat.title}</td>
                      <td>{new Date(stat.dateTime).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</td>
                      <td>{stat.filledSeats} / {stat.totalSeats}</td>
                      <td style={{ fontWeight: '700', color: 'white' }}>₹{stat.revenue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Right: Create Listing Form */}
            <div className="glass-card" style={{ padding: '25px' }}>
              <h3 style={{ marginBottom: '20px' }}>Create Event Listing</h3>
              
              <form onSubmit={handleCreateShow}>
                <div className="form-group">
                  <label className="form-label">Event Title</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    required 
                    value={newShowForm.title}
                    onChange={(e) => setNewShowForm(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g. BandNYX Tribute"
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div className="form-group">
                    <label className="form-label">Type</label>
                    <select 
                      className="form-input"
                      value={newShowForm.type}
                      onChange={(e) => setNewShowForm(prev => ({ ...prev, type: e.target.value }))}
                    >
                      <option value="movie">Movie</option>
                      <option value="concert">Concert / Event</option>
                    </select>
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Format</label>
                    <select 
                      className="form-input"
                      value={newShowForm.format}
                      onChange={(e) => setNewShowForm(prev => ({ ...prev, format: e.target.value }))}
                    >
                      <option value="2D">2D</option>
                      <option value="3D">3D</option>
                      <option value="Live Event">Live Event</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Select Venue</label>
                  <select 
                    className="form-input"
                    value={newShowForm.venueId}
                    onChange={(e) => setNewShowForm(prev => ({ ...prev, venueId: e.target.value }))}
                  >
                    {venues.map(v => (
                      <option key={v.id} value={v.id}>{v.name}</option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div className="form-group">
                    <label className="form-label">Premium Ticket (INR)</label>
                    <input 
                      type="number" 
                      className="form-input" 
                      min="149" 
                      max="499"
                      value={newShowForm.premiumPrice}
                      onChange={(e) => setNewShowForm(prev => ({ ...prev, premiumPrice: e.target.value }))}
                    />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Standard Ticket (INR)</label>
                    <input 
                      type="number" 
                      className="form-input" 
                      min="149" 
                      max="499"
                      value={newShowForm.standardPrice}
                      onChange={(e) => setNewShowForm(prev => ({ ...prev, standardPrice: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Show Date & Time</label>
                  <input 
                    type="datetime-local" 
                    className="form-input" 
                    required 
                    value={newShowForm.dateTime}
                    onChange={(e) => setNewShowForm(prev => ({ ...prev, dateTime: e.target.value }))}
                  />
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                  <Plus size={16} />
                  Publish Listing
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
