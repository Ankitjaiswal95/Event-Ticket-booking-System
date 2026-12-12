# Evently - Event Ticket Booking System

A production-oriented React and Express event ticket booking platform backed by MongoDB, with JWT authentication, role-based authorization, event discovery, atomic ticket booking, cancellation, and an administration dashboard.

## Features

- User registration and login with bcrypt password hashing
- JWT authentication and protected API routes
- Admin and user roles
- Create, read, update, and delete events
- Search by name, venue, category, date range, and price range
- Additional-seat management
- Multiple-ticket bookings with original-price storage
- Seat availability checks and overselling prevention
- Booking cancellation with automatic seat restoration
- Responsive React/Tailwind interface
- Jest/Supertest backend tests and React Testing Library frontend tests

## Technology Stack

**Frontend:** React, React Router, Axios, Context API, Tailwind CSS, Vite  
**Backend:** Node.js, Express.js, MongoDB, Mongoose, JWT, bcrypt.js
**Testing:** Jest, Supertest, Vitest, React Testing Library

## Project Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── utils/
│   │   └── __tests__/
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── test/
│   │   ├── api.js
│   │   └── App.jsx
│   ├── .env.example
│   └── package.json
└── prompts/
    └── development-chat.md
```

## Prerequisites

- Node.js 20 or newer
- npm
- A MongoDB Atlas cluster (or a MongoDB replica set)

## Installation

```powershell
cd C:\Event-Ticket-booking-System\backend
npm install
Copy-Item .env.example .env

cd ..\frontend
npm install
Copy-Item .env.example .env
```

## Environment Setup

### Backend `.env`

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/<database-name>?retryWrites=true&w=majority
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173
```

Set `MONGO_URI` to the connection string for your MongoDB database. For Atlas, get it from **Connect → Drivers** and replace the username, password, and database name. Add your current IP address to the Atlas project's **Network Access** allowlist. Keep the URI private and only in the backend `.env`.

The application creates its collections and indexes through Mongoose. Booking and cancellation use MongoDB transactions, so use Atlas or a local replica set; a standalone local MongoDB server does not support these operations. The existing Supabase data is not transferred automatically.

### Frontend `.env`

```env
VITE_API_URL=http://localhost:5000/api
```

Use a long, unique random value for `JWT_SECRET`.

## Running the Application

Start the backend after configuring MongoDB:

```powershell
cd C:\Event-Ticket-booking-System\backend
npm run dev
```

In a second terminal:

```powershell
cd C:\Event-Ticket-booking-System\frontend
npm run dev
```

Open `http://localhost:5173`.

## API Documentation

### Authentication

| Method | Endpoint | Access | Body |
|---|---|---|---|
| POST | `/api/auth/register` | Public | `name`, `email`, `password` |
| POST | `/api/auth/login` | Public | `email`, `password` |

### Events

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/events` | Admin | Create event |
| GET | `/api/events` | Public | Upcoming events |
| GET | `/api/events/search` | Public | Filter events |
| GET | `/api/events/:id` | Public | Event details |
| PUT | `/api/events/:id` | Admin | Update event |
| DELETE | `/api/events/:id` | Admin | Delete event |
| POST | `/api/events/:id/add-seats` | Admin | Add seats |
| POST | `/api/events/:id/book` | Authenticated | Book tickets |

Search query parameters: `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice`.

### Bookings

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/bookings/me` | Authenticated | Logged-in user's bookings |
| POST | `/api/bookings/:id/cancel` | Booking owner | Cancel and restore seats |

Send protected requests with:

```http
Authorization: Bearer <JWT>
```

Example booking body:

```json
{ "quantity": 2 }
```

## Testing

Backend:

```powershell
cd backend
npm test
```

Frontend:

```powershell
cd frontend
npm test
npm run build
```

MongoDB transactions keep seat allocation, booking creation, cancellation, and seat restoration atomic.

## Screenshots

Add screenshots in `docs/screenshots/` after running the application. Suggested captures:

- Event dashboard
- Event details and booking confirmation
- My bookings
- Admin event management
- Mobile responsive view

## Deployment

1. Build the frontend with `npm run build`.
2. Deploy `frontend/dist` to a static host.
3. Set `VITE_API_URL` to the production API URL.
4. Deploy the backend to Node hosting.
5. Set backend environment variables securely.
6. Configure `MONGO_URI` and `JWT_SECRET` in the backend hosting environment.
7. Configure CORS to the exact frontend origin.

## My AI Usage

Copilot AI assisted with requirements analysis, project scaffolding, clean MERN architecture, test-first implementation, frontend integration, documentation, debugging, and conventional commit preparation. All generated code and configuration should be reviewed and tested against the target environment before deployment.
