import React from 'react';
import { Plus } from 'lucide-react';

export default function AdminVenueView({
  venues,
  newVenueForm,
  setNewVenueForm,
  handleCreateVenue
}) {
  return (
    <div className="container section">
      <h2 className="section-title" style={{ marginBottom: '35px' }}>Admin Venue Layout Designer</h2>
      
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '35px' }}>
        {/* Left: Venue List */}
        <div className="glass-card" style={{ padding: '30px' }}>
          <h3 style={{ marginBottom: '20px' }}>Active Venues</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {venues.map(v => (
              <div key={v.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '16px', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
                <div>
                  <div style={{ fontWeight: '700', color: 'white' }}>{v.name}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    Grid Size: {v.rows} Rows x {v.cols} Columns ({v.rows * v.cols} Seats)
                  </div>
                </div>
                <div style={{ fontSize: '11px', display: 'flex', gap: '5px', alignItems: 'center' }}>
                  <span style={{ padding: '2px 6px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px' }}>
                    Admin Managed
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Venue Creation Form */}
        <div className="glass-card" style={{ padding: '30px' }}>
          <h3 style={{ marginBottom: '25px' }}>Add New Theater Venue</h3>
          
          <form onSubmit={handleCreateVenue}>
            <div className="form-group">
              <label className="form-label">Venue / Hall Name</label>
              <input 
                type="text" 
                className="form-input" 
                required 
                value={newVenueForm.name}
                onChange={(e) => setNewVenueForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g. CineFlash Hall 4 (Dolby Atmos)"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
              <div className="form-group">
                <label className="form-label">Number of Rows</label>
                <input 
                  type="number" 
                  className="form-input" 
                  min="2" 
                  max="15" 
                  required
                  value={newVenueForm.rows}
                  onChange={(e) => setNewVenueForm(prev => ({ ...prev, rows: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Seats per Row</label>
                <input 
                  type="number" 
                  className="form-input" 
                  min="4" 
                  max="20" 
                  required
                  value={newVenueForm.cols}
                  onChange={(e) => setNewVenueForm(prev => ({ ...prev, cols: e.target.value }))}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Premium Row Letters (comma-separated)</label>
              <input 
                type="text" 
                className="form-input" 
                required
                value={newVenueForm.premiumRows}
                onChange={(e) => setNewVenueForm(prev => ({ ...prev, premiumRows: e.target.value }))}
                placeholder="e.g. A, B"
              />
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginTop: '6px' }}>
                Rows A and B will default to Premium pricing on new event creations.
              </span>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
              <Plus size={16} />
              Add Venue
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
