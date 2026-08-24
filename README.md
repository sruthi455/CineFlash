# CineFlash: Ticket Booking System

CineFlash is a real-time event and movie ticket booking system. It handles high-concurrency ticket sales and ensures the booking flow is fair, smooth, and free of race conditions (like double-bookings) when many users try to purchase the same seat at once.

---

### 1. How it works (Overview)

When high-demand tickets go on sale, thousands of people might click the exact same seat at the same time. Without concurrency checks, two users could end up paying for and receiving the same seat. 

CineFlash solves this using temporary seat holds and a waitlist queue system.

#### Analogy:
Think of it like choosing a seat at a physical box office. When you pick a seat, the agent places a temporary sticky note on the seat map and starts a 10-minute timer. This reserves the seat for you while you pull out your wallet. If you pay before the timer runs out, the seat is marked as yours permanently. If the timer expires or you walk away, the agent removes the note and the seat becomes available to the next person.

```mermaid
graph TD
    A[User visits CineFlash] --> B[Select Date & Showtime]
    B --> C{Seats Available?}
    C -- Yes --> D[Select Seats]
    D --> E[Temporary Seat Hold - 2 Min Timer]
    E --> F{User Completes Payment?}
    F -- Yes --> G[Booking Confirmed + QR Code Emailed]
    F -- No/Timeout --> H[Seats Released back to Layout]
    C -- No --> I[Join Seat Waitlist Queue]
    I --> J{Booking Cancelled?}
    J -- Yes --> K[Auto-Reserve Seat for Waitlist Customer #1 - 2 Min TTL]
    K --> L{Claim within 2 Min?}
    L -- Yes --> G
    L -- No/Timeout --> M[Offer passed to Customer #2]
```

---

### 2. Tech Stack and Rationale

| Component | Technology | Rationale |
| :--- | :--- | :--- |
| **Frontend** | React (Vite) | Renders state updates instantly, making the seat map highly responsive without page reloads. |
| **Backend** | Node.js + Express | Light and fast, which makes it well-suited to handle multiple connection requests concurrently. |
| **Database** | JSON File (`database.json`) | Used as a lightweight document store for local development, meaning the project runs out of the box without configuring external databases. |
| **Messaging & Alerts** | SMTP / Transactional API | Dispatches booking updates asynchronously in the background so that checkout times remain quick. |
| **Concurrency Guard** | Queue Lock Helper | Synchronizes seat updates to make sure two threads cannot lock the same seat at once. |

---

### 3. Completed Milestones

- [x] User registration, session management, and role routing (Customers, Organizers, Admins)
- [x] Organizer dashboard to schedule shows, view revenue, and configure venue pricing
- [x] Real-time interactive seat layouts mapping available, held, and booked statuses
- [x] Temporary seat holds that release held seats if the user does not complete checkout
- [x] Protection against double-booking through sequential queue locks
- [x] Receipt creation and ticket issuance
- [x] Waitlist queuing system for full shows
- [x] Promotion algorithm that passes cancelled seats directly to waitlisted users
- [x] Automated timers that expire waitlist offers if they aren't claimed on time
- [x] Non-blocking email sender for confirmation and cancellation logs

---

### 4. Getting Started

Follow these steps to set up and run CineFlash locally:

#### Prerequisites:
You only need Node.js installed. You can get it from [nodejs.org](https://nodejs.org/).

#### 1. Clone the project:
```bash
git clone https://github.com/vijay-0553/AI-ResumeBuilder.git CineFlash
cd CineFlash
```

#### 2. Install dependencies:
```bash
npm install
```

#### 3. Set up the environment file:
Create a `.env` file in the root directory:
```env
PORT=5000
EMAIL_API_KEY=re_placeholder_key_starts_with_re_to_trigger_resend
EMAIL_FROM_ADDRESS=onboarding@resend.dev
```

#### 4. Run the project:
Start the client and server concurrently:
```bash
npm run dev
```

#### 5. Open in browser:
* **Web Client**: [http://localhost:5173](http://localhost:5173)
* **API Feed**: [http://localhost:5000/api/shows](http://localhost:5000/api/shows)

---

### 5. Configuration Variables

Copy the values below into your `.env` file to customize settings:

```env
# The port where the backend API listens
PORT=5000

# Transactional Email settings (e.g., Resend or SendGrid)
# If the key begins with 're_', it routes through Resend API
EMAIL_API_KEY=re_your_api_key
EMAIL_FROM_ADDRESS=noreply@yourdomain.com

# SMTP configuration for traditional mail relays (if API keys are not used)
# SMTP_USER=your_email@gmail.com
# SMTP_PASS=your_app_password
# SMTP_SERVICE=Gmail
```

---

### 6. Database Schema

The JSON-based database stores information across the following entities:

| Entity | Purpose |
| :--- | :--- |
| **Users** | Account credentials and access roles (`customer`, `organiser`, `admin`). |
| **Shows** | Event descriptions, schedules, seat pricing tiers, and current seat layouts. |
| **Venues** | Hall dimensions, rows/columns count, and premium seat coordinate maps. |
| **Bookings** | Issued tickets, purchase details, totals, and reference numbers. |
| **Waitlists** | Customers waiting in line for specific seating tiers. |
| **WaitlistOffers** | Pending claim offers issued to promoted waitlist users. |
| **Emails** | Sent messages, logged for view inside the mock client inbox. |

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : places
    SHOWS ||--o{ BOOKINGS : has
    SHOWS ||--o{ WAITLISTS : queue
    USERS ||--o{ WAITLISTS : waits
    SHOWS ||--o{ WAITLIST_OFFERS : issues
    USERS ||--o{ WAITLIST_OFFERS : receives
```

---

### 7. API Routes

The server handles the following key endpoints:

#### Auth Login
* **`POST /api/auth/login`**
* **Payload**:
  ```json
  {
    "name": "Vijay Kumar",
    "email": "vijay@example.com",
    "role": "customer"
  }
  ```
* **Response**:
  ```json
  {
    "id": "USR-A9F3",
    "name": "Vijay Kumar",
    "email": "vijay@example.com",
    "role": "customer"
  }
  ```

#### Fetch Show Seating Layout
* **`GET /api/shows/:showId`**
* **Response**:
  ```json
  {
    "id": "SHOW-101",
    "title": "Matti Kusthi 2",
    "seats": {
      "A1": { "status": "available", "category": "Standard" },
      "A2": { "status": "held", "userId": "USR-A9F3", "expiresAt": "2026-08-24T05:50:00.000Z" }
    }
  }
  ```

#### Hold Seating Selection
* **`POST /api/shows/:showId/hold`**
* **Payload**:
  ```json
  {
    "seats": ["A2"],
    "userId": "USR-A9F3"
  }
  ```
* **Response**:
  ```json
  {
    "message": "Seats held successfully",
    "expiresAt": "2026-08-24T05:50:00.000Z"
  }
  ```

#### Complete Reservation Checkout
* **`POST /api/shows/:showId/book`**
* **Payload**:
  ```json
  {
    "seats": ["A2"],
    "userId": "USR-A9F3",
    "userEmail": "vijay@example.com",
    "userName": "Vijay Kumar"
  }
  ```
* **Response**:
  ```json
  {
    "id": "BK-Z7X92Y",
    "showId": "SHOW-101",
    "seats": ["A2"],
    "amount": 149,
    "status": "confirmed"
  }
  ```

---

### 8. System Logic and Details

#### Seat Hold Expirations
When a seat is selected, the server changes its status to `held`, binds it to the current user, and sets an expiration timestamp (`expiresAt`). A background runner sweeps the dataset at short intervals. If a hold remains uncompleted after the expiration timestamp, the runner resets the seat to `available` so that other users can pick it.

#### Race Condition Prevention
To prevent multiple users from booking the same seat simultaneously, the backend handles seat checkouts inside a sequential queue. When a checkout request comes in, the server locks the update path, checks if the seat status is still available, completes the booking, and then releases the lock for the next thread. This ensures that even if two users click at the exact same millisecond, only one transaction can succeed.

#### Automated Waitlist Flow
If all seats in a tier are sold out, users can join a waitlist queue. If a confirmed user cancels their ticket, the seat is not released to the general public. Instead, the backend immediately promotes the first user in the waitlist queue to a pending state, holding the seat exclusively for them.

#### Offer Deadlines
Once promoted, the system generates a waitlist offer and emails a claim link to the promoted user. To prevent seats from hanging indefinitely, the offer has a 2-minute deadline. If the promoted user claims it within this window, the seat becomes a confirmed booking. If the timer expires, the offer is discarded, the hold is removed, and the seat is offered to the next user in the waitlist queue.
