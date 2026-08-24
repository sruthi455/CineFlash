import express from 'express';
import cors from 'cors';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import QRCode from 'qrcode';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, 'database.json');
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Serve static images directly from workspace folders
app.use('/movies', express.static(path.join(__dirname, 'MOVIE_IMAGES')));
app.use('/concerts', express.static(path.join(__dirname, 'CONCERT_IMAGES')));
app.use('/assets', express.static(path.join(__dirname, 'CineFlash-assets/assets')));

// FIFO queue-based Async Lock for atomic transactions
let isLocking = false;
const lockQueue = [];

async function acquireLock() {
  if (!isLocking) {
    isLocking = true;
    return;
  }
  return new Promise(resolve => {
    lockQueue.push(resolve);
  });
}

function releaseLock() {
  if (lockQueue.length > 0) {
    const next = lockQueue.shift();
    next();
  } else {
    isLocking = false;
  }
}

// Read database helper
async function readDB() {
  try {
    const data = await fs.readFile(DB_PATH, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    return await seedDatabase();
  }
}

// Write database helper
async function writeDB(data) {
  await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

// Seed Database with initial venues, movies, concerts, and shows
async function seedDatabase() {
  const venues = [
    {
      id: 'venue-cineflash-max',
      name: 'CineFlash MAX Theatre 1',
      rows: 8,
      cols: 10,
      categories: {
        A: 'Premium', B: 'Premium',
        C: 'Standard', D: 'Standard', E: 'Standard', F: 'Standard', G: 'Standard', H: 'Standard'
      }
    },
    {
      id: 'venue-cineflash-arena',
      name: 'CineFlash Open Arena',
      rows: 10,
      cols: 12,
      categories: {
        A: 'Premium', B: 'Premium', C: 'Premium',
        D: 'Standard', E: 'Standard', F: 'Standard', G: 'Standard', H: 'Standard', I: 'Standard', J: 'Standard'
      }
    }
  ];

  const movies = [
    { id: 'movie-spiderman', title: 'Matti Kusthi 2', type: 'movie', image: '/movies/Mati-raju.png', runtime: '2h 15m', genres: ['Action', 'Drama'], cast: 'Vishnu Vishal, Aishwarya Lekshmi', format: '2D' },
    { id: 'movie-awarapan2', title: 'Awarapan 2', type: 'movie', image: '/movies/Awarapan2.png', runtime: '2h 30m', genres: ['Action', 'Drama', 'Romance'], cast: 'Emraan Hashmi, Shreya Saran', format: '2D' },
    { id: 'movie-hushar-pittalu', title: 'Hushar Pittalu', type: 'movie', image: '/movies/Hushar_pittalu.png', runtime: '2h 5m', genres: ['Comedy', 'Drama'], cast: 'Satya, Rahul Ramakrishna', format: '2D' },
    { id: 'movie-irumudi', title: 'Irumudi', type: 'movie', image: '/movies/IRUMUDI.png', runtime: '2h 20m', genres: ['Action', 'Thriller'], cast: 'Vikram, Nayanthara', format: '2D' },
    { id: 'movie-korean-kanakaraju', title: 'Korean Kanakaraju', type: 'movie', image: '/movies/Korean_kanakaraju.png', runtime: '1h 58m', genres: ['Comedy', 'Action'], cast: 'Kanakaraju, Lee Min-ho', format: '2D' },
    { id: 'movie-vishwanath-sons', title: 'Vishwanath & Sons', type: 'movie', image: '/movies/Vishwanath&sons.png', runtime: '2h 12m', genres: ['Family', 'Drama'], cast: 'Nassar, Murali Sharma', format: '2D' }
  ];

  const concerts = [
    { id: 'concert-bandnyx', title: 'BandNYX Live', type: 'concert', image: '/concerts/BandNYX.png', runtime: '3h 0m', genres: ['Rock', 'Metal'], cast: 'BandNYX Crew', format: 'Live Event' },
    { id: 'concert-spb-lives', title: 'SPB Lives On Tribute', type: 'concert', image: '/concerts/SPB Lives On.png', runtime: '3h 30m', genres: ['Classical', 'Melody'], cast: 'SPB Charan, Singers', format: 'Live Event' },
    { id: 'concert-heritage-harmony', title: 'Heritage Harmony Fest', type: 'concert', image: '/concerts/Heritage Harmony.png', runtime: '2h 45m', genres: ['Fusion', 'Traditional'], cast: 'Classical Instrumentalists', format: 'Live Event' }
  ];

  const listings = [...movies, ...concerts];
  const shows = [];

  // Generate shows for next 7 days
  const now = new Date();
  for (let i = 0; i < 7; i++) {
    const dateStr = new Date(now.getTime() + i * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    listings.forEach((listing, index) => {
      // Alternate venues
      const venue = index % 2 === 0 ? venues[0] : venues[1];
      const times = ['09:00', '11:00', '13:00', '16:00', '20:00'];
      
      times.forEach(t => {
        shows.push({
          id: `show-${listing.id}-${dateStr}-${t.replace(':', '')}`,
          listingId: listing.id,
          title: listing.title,
          type: listing.type,
          image: listing.image,
          runtime: listing.runtime,
          genres: listing.genres,
          cast: listing.cast,
          format: listing.format,
          venueId: venue.id,
          venueName: venue.name,
          dateTime: `${dateStr}T${t}:00Z`,
          pricing: {
            Premium: listing.format === '3D' ? 499 : 349,
            Standard: listing.format === '3D' ? 249 : 149
          },
          seats: {} // Maps "seatName" -> { status: "held" | "booked", userId, expiresAt }
        });
      });
    });
  }

  // Load existing DB content if exists to preserve user sessions, bookings, and SMTP configuration
  let existingDB = null;
  try {
    const fileData = await fs.readFile(DB_PATH, 'utf-8');
    existingDB = JSON.parse(fileData);
  } catch (err) {
    // Ignore
  }

  const initialDB = {
    users: existingDB?.users || [
      { id: 'org-1', name: 'Super Organizer', email: 'organizer@cineflash.in', role: 'organiser' },
      { id: 'admin-1', name: 'Super Admin', email: 'admin@cineflash.in', role: 'admin' }
    ],
    venues: existingDB?.venues || venues,
    shows, // Regenerated fresh for active dates
    bookings: existingDB?.bookings || [],
    waitlists: existingDB?.waitlists || [],
    waitlistOffers: existingDB?.waitlistOffers || [],
    emails: existingDB?.emails || [],
    smtpSettings: existingDB?.smtpSettings || {}
  };

  await writeDB(initialDB);
  return initialDB;
}

// Mail service helper (supports Resend/SendGrid API and real NodeMailer fallback + mock UI logging)
async function sendNotificationEmail(toEmail, subject, htmlBody) {
  const db = await readDB();
  const mailId = randomUUID();
  const emailLog = {
    id: mailId,
    to: toEmail,
    subject,
    html: htmlBody,
    sentAt: new Date().toISOString()
  };
  
  db.emails = db.emails || [];
  db.emails.unshift(emailLog);
  await writeDB(db);

  console.log(`[CineFlash Mail] Sent to: ${toEmail} | Subject: ${subject}`);

  // Background Async Email Dispatch (Non-blocking)
  (async () => {
    try {
      const fromAddr = process.env.EMAIL_FROM_ADDRESS || 'cineflash@resend.dev';
      
      // 1. Resend API
      if (process.env.EMAIL_API_KEY && process.env.EMAIL_API_KEY.startsWith('re_')) {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.EMAIL_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from: fromAddr,
            to: toEmail,
            subject: subject,
            html: htmlBody
          })
        });
        if (response.ok) {
          console.log(`[CineFlash Resend] Sent email successfully to ${toEmail}`);
          return;
        } else {
          const errText = await response.text();
          console.error(`[CineFlash Resend Error] ${errText}`);
        }
      }

      // 2. SendGrid API
      if (process.env.SENDGRID_API_KEY) {
        const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.SENDGRID_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            personalizations: [{ to: [{ email: toEmail }] }],
            from: { email: fromAddr, name: 'CineFlash' },
            subject: subject,
            content: [{ type: 'text/html', value: htmlBody }]
          })
        });
        if (response.ok) {
          console.log(`[CineFlash SendGrid] Sent email successfully to ${toEmail}`);
          return;
        } else {
          const errText = await response.text();
          console.error(`[CineFlash SendGrid Error] ${errText}`);
        }
      }

      // 3. Fallback: SMTP / NodeMailer
      const smtp = db.smtpSettings;
      let transportConfig = null;

      if (smtp && smtp.host && smtp.user && smtp.pass) {
        transportConfig = {
          host: smtp.host,
          port: parseInt(smtp.port) || 587,
          secure: smtp.secure === 'true' || smtp.port == 465,
          auth: { user: smtp.user, pass: smtp.pass }
        };
      } else if (process.env.SMTP_USER && process.env.SMTP_PASS) {
        transportConfig = {
          service: process.env.SMTP_SERVICE || 'Gmail',
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        };
      }

      if (transportConfig) {
        const transporter = nodemailer.createTransport(transportConfig);
        const fromEmail = transportConfig.auth.user;
        await transporter.sendMail({
          from: `"CineFlash" <${fromEmail}>`,
          to: toEmail,
          subject,
          html: htmlBody
        });
        console.log(`[CineFlash SMTP] Successfully sent real email to ${toEmail}`);
      }
    } catch (err) {
      console.error('[CineFlash Background Email Error]', err.message);
    }
  })();
}

// Seed the DB on start
await seedDatabase();

// -------------------------------------------------------------
// ROUTES
// -------------------------------------------------------------

// Get all email logs (for mock inbox)
app.get('/api/emails', async (req, res) => {
  const db = await readDB();
  res.json(db.emails || []);
});

// Clear mock emails
app.delete('/api/emails', async (req, res) => {
  const db = await readDB();
  db.emails = [];
  await writeDB(db);
  res.json({ message: 'Mock inbox cleared' });
});

// Get SMTP Settings
app.get('/api/smtp-settings', async (req, res) => {
  const db = await readDB();
  res.json(db.smtpSettings || {});
});

// Update SMTP Settings
app.post('/api/smtp-settings', async (req, res) => {
  const { host, port, user, pass, secure } = req.body;
  const db = await readDB();
  db.smtpSettings = { host, port, user, pass, secure };
  await writeDB(db);
  res.json({ message: 'SMTP settings updated successfully' });
});

// Authentication
app.post('/api/auth/login', async (req, res) => {
  const { email, name, role } = req.body;
  if (!email || !name) {
    return res.status(400).json({ error: 'Name and email are required' });
  }
  const db = await readDB();
  let user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    user = { id: randomUUID(), name, email, role: role || 'customer' };
    db.users.push(user);
    await writeDB(db);
  } else if (role && user.role !== role) {
    // Update role if explicitly changing on login for mock purposes
    user.role = role;
    await writeDB(db);
  }
  res.json(user);
});

// Get Venues
app.get('/api/venues', async (req, res) => {
  const db = await readDB();
  res.json(db.venues);
});

// Create Venue (Admin)
app.post('/api/venues', async (req, res) => {
  const { name, rows, cols, categories } = req.body;
  if (!name || !rows || !cols || !categories) {
    return res.status(400).json({ error: 'Missing venue parameters' });
  }
  const db = await readDB();
  const newVenue = {
    id: `venue-${randomUUID()}`,
    name,
    rows: parseInt(rows),
    cols: parseInt(cols),
    categories
  };
  db.venues.push(newVenue);
  await writeDB(db);
  res.status(201).json(newVenue);
});

// Browse Shows
app.get('/api/shows', async (req, res) => {
  const db = await readDB();
  const now = new Date();
  
  // Return active shows, filter out past ones for convenience
  const activeShows = db.shows.map(show => {
    // Process status for seats dynamically to ensure safety
    const seats = { ...show.seats };
    const cleanedSeats = {};
    Object.keys(seats).forEach(seatNum => {
      const seat = seats[seatNum];
      if (seat.status === 'held' && new Date(seat.expiresAt) < now) {
        // Hold expired, omit from busy seat layout (treated as available)
      } else {
        cleanedSeats[seatNum] = seat;
      }
    });

    return {
      ...show,
      seats: cleanedSeats
    };
  });

  res.json(activeShows);
});

// Create Show (Organizer)
app.post('/api/shows', async (req, res) => {
  const { title, type, image, runtime, genres, cast, format, venueId, dateTime, pricing } = req.body;
  if (!title || !type || !venueId || !dateTime || !pricing) {
    return res.status(400).json({ error: 'Missing required show listing parameters' });
  }
  const db = await readDB();
  const venue = db.venues.find(v => v.id === venueId);
  if (!venue) {
    return res.status(400).json({ error: 'Venue not found' });
  }

  const newShow = {
    id: `show-${randomUUID()}`,
    listingId: `list-${randomUUID()}`,
    title,
    type,
    image: image || (type === 'movie' ? '/movies/Mati-raju.png' : '/concerts/BandNYX.png'),
    runtime: runtime || '2h',
    genres: genres || ['Drama'],
    cast: cast || 'Various',
    format: format || '2D',
    venueId: venue.id,
    venueName: venue.name,
    dateTime,
    pricing,
    seats: {}
  };

  db.shows.push(newShow);
  await writeDB(db);
  res.status(201).json(newShow);
});

// Get Show details
app.get('/api/shows/:id', async (req, res) => {
  const { id } = req.params;
  const db = await readDB();
  const show = db.shows.find(s => s.id === id);
  if (!show) {
    return res.status(404).json({ error: 'Show not found' });
  }

  const venue = db.venues.find(v => v.id === show.venueId);
  
  // Clean expired holds on the fly
  const now = new Date();
  const cleanedSeats = {};
  Object.keys(show.seats).forEach(seatNum => {
    const seat = show.seats[seatNum];
    if (seat.status === 'held' && new Date(seat.expiresAt) < now) {
      // Hold expired
    } else {
      cleanedSeats[seatNum] = seat;
    }
  });

  res.json({
    ...show,
    seats: cleanedSeats,
    venueLayout: venue
  });
});

// Hold Seats API (with Concurrency Protection & 10 Min TTL)
app.post('/api/bookings/hold', async (req, res) => {
  await acquireLock();
  try {
    const { showId, seats, userId } = req.body; // seats: Array of seat numbers e.g. ["A1", "A2"]
    if (!showId || !seats || !seats.length || !userId) {
      return res.status(400).json({ error: 'Missing hold details' });
    }

    const db = await readDB();
    const show = db.shows.find(s => s.id === showId);
    if (!show) {
      return res.status(404).json({ error: 'Show not found' });
    }

    const now = new Date();
    const holdTTL = 10 * 60 * 1000; // 10 minutes hold
    const expiresAt = new Date(now.getTime() + holdTTL).toISOString();

    // Verify all seats are available
    for (const seatNum of seats) {
      const currentSeat = show.seats[seatNum];
      if (currentSeat) {
        const isHeld = currentSeat.status === 'held' && new Date(currentSeat.expiresAt) > now;
        const isBooked = currentSeat.status === 'booked';
        if (isHeld || isBooked) {
          return res.status(409).json({ error: `Seat ${seatNum} is already held or booked. Please choose another seat.` });
        }
      }
    }

    // Place holds
    seats.forEach(seatNum => {
      show.seats[seatNum] = {
        status: 'held',
        userId,
        heldAt: now.toISOString(),
        expiresAt
      };
    });

    await writeDB(db);
    res.json({ message: 'Seats held successfully', expiresAt, seats });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    releaseLock();
  }
});

// Release Seats (Abandon Checkout)
app.post('/api/bookings/release-hold', async (req, res) => {
  await acquireLock();
  try {
    const { showId, seats, userId } = req.body;
    if (!showId || !seats || !seats.length || !userId) {
      return res.status(400).json({ error: 'Missing release details' });
    }

    const db = await readDB();
    const show = db.shows.find(s => s.id === showId);
    if (!show) {
      return res.status(404).json({ error: 'Show not found' });
    }

    seats.forEach(seatNum => {
      const currentSeat = show.seats[seatNum];
      if (currentSeat && currentSeat.status === 'held' && currentSeat.userId === userId) {
        delete show.seats[seatNum];
      }
    });

    await writeDB(db);
    res.json({ message: 'Holds released successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    releaseLock();
  }
});

// Confirm Booking & Email Ticket QR
app.post('/api/bookings/confirm', async (req, res) => {
  await acquireLock();
  try {
    const { showId, seats, userId, userEmail, userName } = req.body;
    if (!showId || !seats || !seats.length || !userId || !userEmail) {
      return res.status(400).json({ error: 'Missing confirm details' });
    }

    const db = await readDB();
    const show = db.shows.find(s => s.id === showId);
    if (!show) {
      return res.status(404).json({ error: 'Show not found' });
    }

    const venue = db.venues.find(v => v.id === show.venueId);
    const now = new Date();

    // Verify holds are active for this user
    for (const seatNum of seats) {
      const currentSeat = show.seats[seatNum];
      if (!currentSeat || currentSeat.status !== 'held' || currentSeat.userId !== userId) {
        return res.status(400).json({ error: `Hold expired or invalid for seat ${seatNum}` });
      }
    }

    // Determine pricing per seat category
    let totalAmount = 0;
    const seatCategories = {};
    
    seats.forEach(seatNum => {
      const rowLetter = seatNum.charAt(0);
      const category = venue?.categories[rowLetter] || 'Standard';
      const price = show.pricing[category] || 149;
      totalAmount += price;
      seatCategories[seatNum] = category;
    });

    const bookingId = `BK-${randomUUID().slice(0, 8).toUpperCase()}`;

    // Generate QR Code containing booking details
    const qrData = JSON.stringify({
      bookingId,
      showTitle: show.title,
      dateTime: show.dateTime,
      seats,
      venue: show.venueName,
      amount: `₹${totalAmount}`
    });

    const qrCodeBase64 = await QRCode.toDataURL(qrData);

    // Book seats permanently
    seats.forEach(seatNum => {
      show.seats[seatNum] = {
        status: 'booked',
        userId,
        bookedAt: now.toISOString(),
        category: seatCategories[seatNum]
      };
    });

    // Create booking record
    const booking = {
      id: bookingId,
      userId,
      userEmail,
      userName: userName || 'Customer',
      showId,
      showTitle: show.title,
      showDateTime: show.dateTime,
      venueName: show.venueName,
      seats,
      amount: totalAmount,
      qrCode: qrCodeBase64,
      status: 'confirmed',
      createdAt: now.toISOString()
    };

    db.bookings.push(booking);
    await writeDB(db);

    // Send confirmation email
    const showDateFormatted = new Date(show.dateTime).toLocaleDateString('en-IN', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    const emailHTML = `
      <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #1a1a2e; border-radius: 12px; background: #0f0f1e; color: #ffffff;">
        <div style="text-align: center; margin-bottom: 20px;">
          <img src="/assets/MAIN_LOGO.png" alt="CineFlash" style="max-height: 50px;" />
          <h2 style="color: #e50914; margin-top: 10px;">Booking Confirmed!</h2>
          <p style="color: #8a8a9d;">Your tickets are ready. Show this QR code at the entrance.</p>
        </div>
        <hr style="border: 0; border-top: 1px solid #2a2a3d; margin: 20px 0;" />
        <div style="background: #16162a; padding: 15px; border-radius: 8px;">
          <h3 style="margin-top: 0; color: #ffffff;">${show.title}</h3>
          <p><strong>Showtime:</strong> ${showDateFormatted}</p>
          <p><strong>Venue:</strong> ${show.venueName}</p>
          <p><strong>Seats:</strong> ${seats.join(', ')}</p>
          <p><strong>Amount Paid:</strong> ₹${totalAmount}</p>
          <p><strong>Booking Ref:</strong> ${bookingId}</p>
        </div>
        <div style="text-align: center; margin-top: 25px;">
          <img src="${qrCodeBase64}" alt="QR Ticket Code" style="border: 4px solid white; border-radius: 8px; width: 200px; height: 200px;" />
        </div>
        <hr style="border: 0; border-top: 1px solid #2a2a3d; margin: 25px 0;" />
        <p style="font-size: 12px; color: #8a8a9d; text-align: center;">
          Need to cancel? You can cancel up to 2 hours before showtime directly from your booking profile.
        </p>
      </div>
    `;

    await sendNotificationEmail(userEmail, `CineFlash Ticket Confirmation: ${show.title}`, emailHTML);

    res.status(201).json(booking);
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    releaseLock();
  }
});

// Join Waitlist API
app.post('/api/waitlist/join', async (req, res) => {
  await acquireLock();
  try {
    const { showId, category, userId, userEmail, userName } = req.body;
    if (!showId || !category || !userId || !userEmail) {
      return res.status(400).json({ error: 'Missing waitlist details' });
    }

    const db = await readDB();
    const show = db.shows.find(s => s.id === showId);
    if (!show) {
      return res.status(404).json({ error: 'Show not found' });
    }

    // Find or create waitlist entry for this category
    let wl = db.waitlists.find(w => w.showId === showId && w.category === category);
    if (!wl) {
      wl = { showId, category, queue: [] };
      db.waitlists.push(wl);
    }

    // Check if user is already in queue
    const alreadyQueued = wl.queue.some(q => q.userId === userId);
    if (alreadyQueued) {
      return res.status(400).json({ error: 'You are already on the waitlist for this category' });
    }

    wl.queue.push({
      userId,
      userEmail,
      userName: userName || 'Customer',
      joinedAt: new Date().toISOString()
    });

    await writeDB(db);

    const emailHTML = `
      <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #1a1a2e; border-radius: 12px; background: #0f0f1e; color: #ffffff;">
        <h2 style="color: #ff9f43; text-align: center;">Waitlisted for ${show.title}</h2>
        <p>Hi ${userName || 'Customer'},</p>
        <p>You have successfully joined the waitlist for the <strong>${category}</strong> category.</p>
        <p>If another customer cancels their booking, the seat will be automatically offered to the waitlist queue. Keep an eye on your email for a time-limited booking link!</p>
        <div style="background: #16162a; padding: 15px; border-radius: 8px; margin-top: 15px;">
          <p><strong>Event:</strong> ${show.title}</p>
          <p><strong>Category:</strong> ${category}</p>
          <p><strong>Queue Position:</strong> #${wl.queue.length}</p>
        </div>
      </div>
    `;

    await sendNotificationEmail(userEmail, `CineFlash Waitlist Joined: ${show.title}`, emailHTML);

    res.json({ message: 'Successfully joined waitlist', position: wl.queue.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    releaseLock();
  }
});

// Cancel Booking & Reallocate via Waitlist
app.post('/api/bookings/cancel', async (req, res) => {
  await acquireLock();
  try {
    const { bookingId } = req.body;
    if (!bookingId) {
      return res.status(400).json({ error: 'Booking ID is required' });
    }

    const db = await readDB();
    const bookingIndex = db.bookings.findIndex(b => b.id === bookingId);
    if (bookingIndex === -1) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const booking = db.bookings[bookingIndex];
    if (booking.status === 'cancelled') {
      return res.status(400).json({ error: 'Booking is already cancelled' });
    }

    booking.status = 'cancelled';

    const show = db.shows.find(s => s.id === booking.showId);
    if (!show) {
      return res.status(404).json({ error: 'Show not found' });
    }

    // Cancel seats on show layout
    const releasedSeats = [...booking.seats];
    const seatCategories = {};
    const venue = db.venues.find(v => v.id === show.venueId);

    releasedSeats.forEach(seatNum => {
      const rowLetter = seatNum.charAt(0);
      const category = venue?.categories[rowLetter] || 'Standard';
      seatCategories[seatNum] = category;
      
      // Free the seat
      delete show.seats[seatNum];
    });

    await writeDB(db);

    // Send cancellation notification to booking customer
    const emailHTML = `
      <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #1a1a2e; border-radius: 12px; background: #0f0f1e; color: #ffffff;">
        <h2 style="color: #ff3333; text-align: center;">Booking Cancelled</h2>
        <p>Hi ${booking.userName},</p>
        <p>Your booking <strong>${booking.id}</strong> has been cancelled successfully as requested.</p>
        <p>A refund of <strong>₹${booking.amount}</strong> will be credited to your account within 3-5 business days.</p>
        <hr style="border:0; border-top: 1px solid #2a2a3d; margin: 20px 0;" />
        <p style="font-size: 12px; color: #8a8a9d; text-align: center;">Thank you for using CineFlash.</p>
      </div>
    `;

    await sendNotificationEmail(booking.userEmail, `CineFlash Cancellation Acknowledgement: ${show.title}`, emailHTML);

    // Process waitlist promotion for each released seat
    for (const seatNum of releasedSeats) {
      const category = seatCategories[seatNum];
      const wl = db.waitlists.find(w => w.showId === show.id && w.category === category);
      
      if (wl && wl.queue.length > 0) {
        // Shift the first person off the waitlist
        const nextCustomer = wl.queue.shift();
        
        // Place a temporary waitlist offer for this customer (Offer TTL: 2 minutes)
        const offerId = `OF-${randomUUID().slice(0, 6).toUpperCase()}`;
        const offerTTL = 2 * 60 * 1000; // 2 minutes
        const expiresAt = new Date(Date.now() + offerTTL).toISOString();

        // Lock seat on show map as "held" for this waitlisted user
        show.seats[seatNum] = {
          status: 'held',
          userId: nextCustomer.userId,
          heldAt: new Date().toISOString(),
          expiresAt,
          isWaitlistOffer: true,
          offerId
        };

        const offer = {
          id: offerId,
          showId: show.id,
          showTitle: show.title,
          seat: seatNum,
          userId: nextCustomer.userId,
          userEmail: nextCustomer.userEmail,
          userName: nextCustomer.userName,
          expiresAt
        };

        db.waitlistOffers.push(offer);
        await writeDB(db);

        // Send offer notification email
        const offerHTML = `
          <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #1a1a2e; border-radius: 12px; background: #0f0f1e; color: #ffffff;">
            <h2 style="color: #10ac84; text-align: center;">Waitlist Promotion: Ticket Available!</h2>
            <p>Hi ${nextCustomer.userName},</p>
            <p>Good news! A seat in category <strong>${category}</strong> has opened up for <strong>${show.title}</strong>.</p>
            <div style="background: #16162a; padding: 15px; border-radius: 8px; text-align: center; margin: 20px 0;">
              <p style="margin-top:0;"><strong>Seat Offered:</strong> ${seatNum} (${category})</p>
              <p>You have exactly <strong>2 minutes</strong> to complete this booking before the offer expires and goes to the next person in line.</p>
              <a href="http://localhost:5173/claim-seat?offerId=${offerId}" style="display: inline-block; padding: 12px 24px; background: #e50914; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: bold; margin-top: 10px;">
                Complete Booking Now
              </a>
            </div>
            <p style="font-size: 12px; color: #8a8a9d; text-align: center;">Note: This link will expire after 2 minutes.</p>
          </div>
        `;

        await sendNotificationEmail(nextCustomer.userEmail, `CineFlash Waitlist Offer: Book ${show.title} Now!`, offerHTML);
      }
    }

    res.json({ message: 'Booking cancelled and waitlist reallocation processed successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    releaseLock();
  }
});

// Claim Waitlist Offer API
app.post('/api/waitlist/claim', async (req, res) => {
  await acquireLock();
  try {
    const { offerId, userEmail, userName } = req.body;
    if (!offerId || !userEmail) {
      return res.status(400).json({ error: 'Missing claim details' });
    }

    const db = await readDB();
    const offerIndex = db.waitlistOffers.findIndex(o => o.id === offerId);
    if (offerIndex === -1) {
      return res.status(404).json({ error: 'Offer not found or already expired.' });
    }

    const offer = db.waitlistOffers[offerIndex];
    if (new Date(offer.expiresAt) < new Date()) {
      db.waitlistOffers.splice(offerIndex, 1);
      await writeDB(db);
      return res.status(400).json({ error: 'Offer has expired.' });
    }

    const show = db.shows.find(s => s.id === offer.showId);
    if (!show) {
      return res.status(404).json({ error: 'Show not found' });
    }

    const venue = db.venues.find(v => v.id === show.venueId);
    const seatNum = offer.seat;
    const rowLetter = seatNum.charAt(0);
    const category = venue?.categories[rowLetter] || 'Standard';
    const price = show.pricing[category] || 149;

    const bookingId = `BK-${randomUUID().slice(0, 8).toUpperCase()}`;

    // Generate QR Code containing booking details
    const qrData = JSON.stringify({
      bookingId,
      showTitle: show.title,
      dateTime: show.dateTime,
      seats: [seatNum],
      venue: show.venueName,
      amount: `₹${price}`
    });

    const qrCodeBase64 = await QRCode.toDataURL(qrData);

    // Book seat permanently
    show.seats[seatNum] = {
      status: 'booked',
      userId: offer.userId,
      bookedAt: new Date().toISOString(),
      category
    };

    // Create booking record
    const booking = {
      id: bookingId,
      userId: offer.userId,
      userEmail,
      userName: userName || offer.userName,
      showId: show.id,
      showTitle: show.title,
      showDateTime: show.dateTime,
      venueName: show.venueName,
      seats: [seatNum],
      amount: price,
      qrCode: qrCodeBase64,
      status: 'confirmed',
      createdAt: new Date().toISOString()
    };

    db.bookings.push(booking);
    
    // Remove waitlist offer
    db.waitlistOffers.splice(offerIndex, 1);
    
    await writeDB(db);

    // Send confirmation email
    const showDateFormatted = new Date(show.dateTime).toLocaleDateString('en-IN', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    const emailHTML = `
      <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #1a1a2e; border-radius: 12px; background: #0f0f1e; color: #ffffff;">
        <div style="text-align: center; margin-bottom: 20px;">
          <img src="/assets/MAIN_LOGO.png" alt="CineFlash" style="max-height: 50px;" />
          <h2 style="color: #10ac84; margin-top: 10px;">Booking Confirmed! (Waitlist Claimed)</h2>
          <p style="color: #8a8a9d;">Your tickets are ready. Show this QR code at the entrance.</p>
        </div>
        <hr style="border: 0; border-top: 1px solid #2a2a3d; margin: 20px 0;" />
        <div style="background: #16162a; padding: 15px; border-radius: 8px;">
          <h3 style="margin-top: 0; color: #ffffff;">${show.title}</h3>
          <p><strong>Showtime:</strong> ${showDateFormatted}</p>
          <p><strong>Venue:</strong> ${show.venueName}</p>
          <p><strong>Seats:</strong> ${seatNum}</p>
          <p><strong>Amount Paid:</strong> ₹${price}</p>
          <p><strong>Booking Ref:</strong> ${bookingId}</p>
        </div>
        <div style="text-align: center; margin-top: 25px;">
          <img src="${qrCodeBase64}" alt="QR Ticket Code" style="border: 4px solid white; border-radius: 8px; width: 200px; height: 200px;" />
        </div>
      </div>
    `;

    await sendNotificationEmail(userEmail, `CineFlash Ticket Confirmation: ${show.title}`, emailHTML);

    res.status(201).json(booking);
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    releaseLock();
  }
});

// Customer Bookings History (enhanced to return confirmed, cancelled, waitlist entries, and waitlist offers)
app.get('/api/bookings/user/:userId', async (req, res) => {
  const { userId } = req.params;
  const db = await readDB();
  
  // 1. Confirmed & Cancelled Bookings
  const userBookings = db.bookings.filter(b => b.userId === userId).map(b => ({
    ...b,
    type: 'booking'
  }));

  // 2. Active Waitlist entries
  const userWaitlists = [];
  if (db.waitlists) {
    db.waitlists.forEach(wl => {
      const position = wl.queue.findIndex(q => q.userId === userId);
      if (position !== -1) {
        const show = db.shows.find(s => s.id === wl.showId);
        userWaitlists.push({
          id: `WL-${wl.showId}-${wl.category}`,
          userId,
          userEmail: wl.queue[position].userEmail,
          userName: wl.queue[position].userName,
          showId: wl.showId,
          showTitle: show?.title || 'Event',
          showDateTime: show?.dateTime || '',
          venueName: show?.venueName || '',
          seats: [`Waitlist (${wl.category})`],
          amount: show?.pricing[wl.category] || 0,
          status: 'waitlist',
          queuePosition: position + 1,
          createdAt: wl.queue[position].joinedAt,
          type: 'waitlist'
        });
      }
    });
  }

  // 3. Active Waitlist Offers
  const userOffers = [];
  if (db.waitlistOffers) {
    const activeOffers = db.waitlistOffers.filter(o => o.userId === userId);
    activeOffers.forEach(offer => {
      const show = db.shows.find(s => s.id === offer.showId);
      userOffers.push({
        id: offer.id,
        userId,
        userEmail: offer.userEmail,
        userName: offer.userName,
        showId: offer.showId,
        showTitle: offer.showTitle,
        showDateTime: offer.expiresAt, // offer expiration
        venueName: show?.venueName || 'Pending Claim',
        seats: [`Seat ${offer.seat}`],
        amount: show?.pricing[show.seats[offer.seat]?.category || 'Standard'] || 0,
        status: 'offered',
        expiresAt: offer.expiresAt,
        type: 'offer'
      });
    });
  }

  // Combine them all
  const combined = [...userBookings, ...userWaitlists, ...userOffers];
  res.json(combined);
});

// Organizer Dashboard Analytics
app.get('/api/organiser/dashboard', async (req, res) => {
  const db = await readDB();
  
  // Total confirmed bookings and revenue
  const confirmedBookings = db.bookings.filter(b => b.status === 'confirmed');
  const totalRevenue = confirmedBookings.reduce((sum, b) => sum + b.amount, 0);

  // Revenue per show
  const showRevenueMap = {};
  confirmedBookings.forEach(b => {
    showRevenueMap[b.showId] = (showRevenueMap[b.showId] || 0) + b.amount;
  });

  const showStats = db.shows.map(show => {
    const revenue = showRevenueMap[show.id] || 0;
    const filledSeats = Object.values(show.seats).filter(s => s.status === 'booked').length;
    const totalSeats = db.venues.find(v => v.id === show.venueId)?.rows * db.venues.find(v => v.id === show.venueId)?.cols || 80;

    return {
      showId: show.id,
      title: show.title,
      dateTime: show.dateTime,
      revenue,
      filledSeats,
      totalSeats
    };
  });

  res.json({
    totalBookings: confirmedBookings.length,
    totalRevenue,
    showStats
  });
});

// -------------------------------------------------------------
// TTL EXPIRY SCHEDULER
// -------------------------------------------------------------

async function runScheduler() {
  await acquireLock();
  try {
    const db = await readDB();
    const now = new Date();
    let dbUpdated = false;

    // 1. Release expired seat holds
    db.shows.forEach(show => {
      Object.keys(show.seats).forEach(seatNum => {
        const seat = show.seats[seatNum];
        if (seat.status === 'held' && new Date(seat.expiresAt) < now) {
          // If this was a waitlist offer hold, clean it up specifically below
          if (seat.isWaitlistOffer) {
            return;
          }
          delete show.seats[seatNum];
          dbUpdated = true;
          console.log(`[Scheduler] Released expired hold on seat ${seatNum} for show ${show.title}`);
        }
      });
    });

    // 2. Process expired waitlist offers
    const expiredOffers = db.waitlistOffers.filter(offer => new Date(offer.expiresAt) < now);
    for (const offer of expiredOffers) {
      dbUpdated = true;
      console.log(`[Scheduler] Waitlist offer ${offer.id} expired for user ${offer.userName}`);

      // Remove offer from database list
      db.waitlistOffers = db.waitlistOffers.filter(o => o.id !== offer.id);

      // Free hold on show layout
      const show = db.shows.find(s => s.id === offer.showId);
      if (show) {
        delete show.seats[offer.seat];

        // Find the seat category
        const venue = db.venues.find(v => v.id === show.venueId);
        const rowLetter = offer.seat.charAt(0);
        const category = venue?.categories[rowLetter] || 'Standard';

        // Check if there is another customer in the waitlist queue for this category
        const wl = db.waitlists.find(w => w.showId === show.id && w.category === category);
        if (wl && wl.queue.length > 0) {
          const nextCustomer = wl.queue.shift();
          
          const newOfferId = `OF-${randomUUID().slice(0, 6).toUpperCase()}`;
          const offerTTL = 2 * 60 * 1000; // 2 minutes
          const newExpiresAt = new Date(Date.now() + offerTTL).toISOString();

          // Lock seat on show layout
          show.seats[offer.seat] = {
            status: 'held',
            userId: nextCustomer.userId,
            heldAt: new Date().toISOString(),
            expiresAt: newExpiresAt,
            isWaitlistOffer: true,
            offerId: newOfferId
          };

          const newOffer = {
            id: newOfferId,
            showId: show.id,
            showTitle: show.title,
            seat: offer.seat,
            userId: nextCustomer.userId,
            userEmail: nextCustomer.userEmail,
            userName: nextCustomer.userName,
            expiresAt: newExpiresAt
          };

          db.waitlistOffers.push(newOffer);

          const emailHTML = `
            <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #1a1a2e; border-radius: 12px; background: #0f0f1e; color: #ffffff;">
              <h2 style="color: #10ac84; text-align: center;">Waitlist Promotion: Ticket Available!</h2>
              <p>Hi ${nextCustomer.userName},</p>
              <p>The previous waitlist customer did not respond, and a seat in category <strong>${category}</strong> has now been offered to you for <strong>${show.title}</strong>!</p>
              <div style="background: #16162a; padding: 15px; border-radius: 8px; text-align: center; margin: 20px 0;">
                <p style="margin-top:0;"><strong>Seat Offered:</strong> ${offer.seat} (${category})</p>
                <p>You have exactly <strong>2 minutes</strong> to complete this booking before the offer expires and goes to the next person in line.</p>
                <a href="http://localhost:5173/claim-seat?offerId=${newOfferId}" style="display: inline-block; padding: 12px 24px; background: #e50914; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: bold; margin-top: 10px;">
                  Complete Booking Now
                </a>
              </div>
            </div>
          `;

          await sendNotificationEmail(nextCustomer.userEmail, `CineFlash Waitlist Offer: Book ${show.title} Now!`, emailHTML);
        }
      }
    }

    if (dbUpdated) {
      await writeDB(db);
    }
  } catch (err) {
    console.error('[Scheduler Error]', err.message);
  } finally {
    releaseLock();
  }
}

// Start Scheduler loop every 5 seconds
setInterval(runScheduler, 5000);

// Serve static built files in production
app.use(express.static(path.join(__dirname, 'dist')));
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`[CineFlash Backend] Running on http://localhost:${PORT}`);
});
