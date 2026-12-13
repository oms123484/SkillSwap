# SkillSwap

A peer-to-peer skill exchange platform built with the MERN stack. Teach what you know, learn what you want, and connect with people who want the reverse.

**Live demo:** https://skill-swap-beryl-beta.vercel.app/

## Features

- **Authentication:** registration and login with JWT and bcrypt password hashing
- **Profiles:** bio, location, skills you can teach and skills you want to learn
- **Smart matching:** finds users who teach what you want to learn and want to learn what you teach
- **Explore:** browse skills and find teachers for each one
- **Exchange requests:** send, accept and reject requests
- **Sessions:** schedule, complete and cancel learning sessions (15 to 180 minutes)
- **Video calls:** one-to-one WebRTC calls during a scheduled session time
- **Real-time chat:** Socket.IO messaging with online status, typing indicator and delivery status
- **Reviews and ratings:** review a session and view a user's average rating
- **Security:** Helmet, CORS restriction, rate limiting on auth routes and request size limits

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, React Router, Axios, Lucide icons |
| Backend | Node.js, Express |
| Database | MongoDB with Mongoose |
| Real-time | Socket.IO, WebRTC |
| Auth | JSON Web Tokens, bcryptjs |

## Project Structure

```
SkillSwap/
├── backend/
│   ├── config/        # Database connection
│   ├── controllers/   # Request logic
│   ├── middleware/    # Auth protection
│   ├── models/        # Mongoose schemas
│   ├── routes/        # API routes
│   └── server.js      # Express and Socket.IO server
└── frontend/
    └── src/
        ├── components/
        ├── pages/
        ├── services/  # API, socket and WebRTC helpers
        └── styles/
```

## Getting Started

### Prerequisites

- A recent Node.js LTS release
- A MongoDB database (local or MongoDB Atlas)

### 1. Clone the repository

```bash
git clone https://github.com/oms123484/SkillSwap.git
cd SkillSwap
```

### 2. Set up the backend

```bash
cd backend
npm install
cp .env.example .env
```

Fill in `backend/.env`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
FRONTEND_URL=http://localhost:5173
```

Add the starter skills, then start the server:

```bash
node seedSkills.js
npm run dev
```

### 3. Set up the frontend

In a second terminal, from the project root:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

`frontend/.env` should contain:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

Open http://localhost:5173.

## API Overview

| Base route | Purpose |
|---|---|
| `/api/auth` | Register, login, profile |
| `/api/skills` | Skill list and your skills |
| `/api/matches` | Matches and teachers |
| `/api/exchanges` | Exchange requests |
| `/api/session` | Sessions |
| `/api/messages` | Chat |
| `/api/reviews` | Reviews and ratings |
| `/api/stats` | Home page statistics |

## Future Improvements

- Turn on email verification
- Add a TURN server so video calls work on restrictive networks
- Add automated tests

## Author

[oms123484](https://github.com/oms123484)
