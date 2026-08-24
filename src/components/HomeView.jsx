import React from 'react';
import { ChevronRight } from 'lucide-react';

export default function HomeView({
  activeTab,
  shows,
  handleSelectShow,
  setActiveTab
}) {
  const moviesListings = shows.filter(s => s.type === 'movie').reduce((acc, show) => {
    if (!acc.some(s => s.listingId === show.listingId)) acc.push(show);
    return acc;
  }, []);

  const concertsListings = shows.filter(s => s.type === 'concert').reduce((acc, show) => {
    if (!acc.some(s => s.listingId === show.listingId)) acc.push(show);
    return acc;
  }, []);

  return (
    <div>
      {/* VIEW: HOME PAGE */}
      {activeTab === 'home' && (
        <div>
          {/* Hero Section - Edge-to-Edge */}
          <div className="hero" style={{ marginBottom: '60px' }}>
            <div className="hero-bg" style={{ backgroundImage: "url('/assets/backgroundImage.png')" }}></div>
            <div className="hero-overlay"></div>
            <div className="container hero-content">
              <span className="hero-tag">FEATURED CINEMATIC RELEASE</span>
              <h1 className="hero-title">Spider Man</h1>
              <div className="hero-meta">
                <span>Action / Sci-Fi</span>
                <span>•</span>
                <span>2026</span>
                <span>•</span>
                <span>2h 15m</span>
              </div>
              <p className="hero-desc">
                Experience the web-slinging blockbuster on CineFlash. Book your Premium Recliners now with instant waitlist support and live seating updates.
              </p>
              <div className="hero-buttons" style={{ display: 'flex', gap: '15px' }}>
                {shows.find(s => s.title === 'Matti Kusthi 2') && (
                  <button
                    className="btn btn-primary"
                    onClick={() => handleSelectShow(shows.find(s => s.title === 'Matti Kusthi 2'))}
                  >
                    Book Tickets
                    <ChevronRight size={16} />
                  </button>
                )}
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    const target = shows.find(s => s.title === 'Matti Kusthi 2');
                    if (target) handleSelectShow(target);
                  }}
                >
                  Watch Trailer
                </button>
              </div>
            </div>
          </div>

          {/* Main sections container */}
          <div className="container">
            {/* Now Showing Movies */}
            <div className="section" style={{ paddingTop: '0' }}>
              <div className="section-header">
                <div>
                  <h2 className="section-title">Now Showing</h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '6px' }}>Filter by categories and book seats instantly</p>
                </div>
                <button className="btn btn-secondary" onClick={() => setActiveTab('movies')}>View All</button>
              </div>

              <div className="grid">
                {moviesListings.map(movie => (
                  <div key={movie.id} className="item-card glass-card" onClick={() => handleSelectShow(movie)}>
                    <div className="card-img-container">
                      <img src={movie.image} alt={movie.title} className="card-img" />
                      <div className="card-rating">
                        ⭐ 8.2
                      </div>
                    </div>
                    <div className="card-info">
                      <div>
                        <h3 className="card-title">{movie.title}</h3>
                        <div className="card-meta">{movie.genres.join(' | ')}</div>
                      </div>
                      <div className="card-footer">
                        <span style={{ fontWeight: '700', color: 'white', fontSize: '15px' }}>
                          ₹149 - ₹499
                        </span>
                        <button className="btn btn-primary" style={{ padding: '6px 14px', fontSize: '12px' }}>
                          Buy Tickets
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Concerts & Events */}
            <div className="section">
              <div className="section-header">
                <div>
                  <h2 className="section-title">Live Concerts & Events</h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '6px' }}>Exclusive live musical performances near you</p>
                </div>
                <button className="btn btn-secondary" onClick={() => setActiveTab('concerts')}>View All</button>
              </div>

              <div className="grid">
                {concertsListings.map(concert => (
                  <div key={concert.id} className="item-card glass-card" onClick={() => handleSelectShow(concert)}>
                    <div className="card-img-container">
                      <img src={concert.image} alt={concert.title} className="card-img" />
                      <div className="card-rating">
                        ⭐ 9.0
                      </div>
                    </div>
                    <div className="card-info">
                      <div>
                        <h3 className="card-title">{concert.title}</h3>
                        <div className="card-meta">{concert.genres.join(' | ')}</div>
                      </div>
                      <div className="card-footer">
                        <span style={{ fontWeight: '700', color: 'white', fontSize: '15px' }}>
                          ₹149 - ₹349
                        </span>
                        <button className="btn btn-primary" style={{ padding: '6px 14px', fontSize: '12px', background: '#00b894', boxShadow: 'none' }}>
                          Get Pass
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW: MOVIES TAB */}
      {activeTab === 'movies' && (
        <div className="container section">
          <div className="section-header">
            <div>
              <h2 className="section-title">All Movies</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '6px' }}>Browse movies currently running in CineFlash theaters</p>
            </div>
          </div>

          <div className="grid">
            {moviesListings.map(movie => (
              <div key={movie.id} className="item-card glass-card" onClick={() => handleSelectShow(movie)}>
                <div className="card-img-container">
                  <img src={movie.image} alt={movie.title} className="card-img" />
                  <div className="card-rating">⭐ 8.2</div>
                </div>
                <div className="card-info">
                  <div>
                    <h3 className="card-title">{movie.title}</h3>
                    <div className="card-meta">{movie.genres.join(' | ')}</div>
                  </div>
                  <div className="card-footer">
                    <span style={{ fontWeight: '700', color: 'white' }}>₹149 - ₹499</span>
                    <button className="btn btn-primary" style={{ padding: '6px 14px', fontSize: '12px' }}>Buy Tickets</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW: CONCERTS TAB */}
      {activeTab === 'concerts' && (
        <div className="container section">
          <div className="section-header">
            <div>
              <h2 className="section-title">Live Concerts & Events</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '6px' }}>Book passes for music, tribute tours, and harmonic events</p>
            </div>
          </div>

          <div className="grid">
            {concertsListings.map(concert => (
              <div key={concert.id} className="item-card glass-card" onClick={() => handleSelectShow(concert)}>
                <div className="card-img-container">
                  <img src={concert.image} alt={concert.title} className="card-img" />
                  <div className="card-rating">⭐ 9.0</div>
                </div>
                <div className="card-info">
                  <div>
                    <h3 className="card-title">{concert.title}</h3>
                    <div className="card-meta">{concert.genres.join(' | ')}</div>
                  </div>
                  <div className="card-footer">
                    <span style={{ fontWeight: '700', color: 'white' }}>₹149 - ₹349</span>
                    <button className="btn btn-primary" style={{ padding: '6px 14px', fontSize: '12px', background: '#00b894', boxShadow: 'none' }}>Get Pass</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
