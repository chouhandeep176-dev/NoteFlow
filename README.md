# NoteFlow

AI-powered student notes management application.

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS, Shadcn UI, TipTap, Zustand, Axios, React Hook Form, Zod, Lucide React
- **Backend:** Node.js, Express, MongoDB Atlas (Mongoose), OpenAI SDK, bcryptjs, JWT (HTTP-only cookies), Rate Limiting, Double-Submit CSRF

## Project Structure

```text
├── client/                 # React + Vite frontend
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── data/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── lib/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── store/
│   │   └── utils/
│   ├── .env.example
│   └── package.json
├── server/                 # Node.js + Express backend
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   ├── .env.example
│   └── package.json
└── README.md
```

## Getting Started

### 1. Backend Setup

```bash
cd server
npm install
cp .env.example .env   # Configure MongoDB, JWT secrets, and OAuth credentials
npm run dev
```

Default backend URL: `http://localhost:5000`

### 2. Frontend Setup

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

Default frontend URL: `http://localhost:5173`

## Authentication & Security

- **Passwords:** Hashed with `bcryptjs` (12 salt rounds).
- **Sessions:** Short-lived JWT access tokens (`15m`) + rotating refresh tokens (`1d` or `30d` with Remember Me) stored in `httpOnly`, `SameSite=Lax` cookies.
- **CSRF & Rate Limiting:** Double-submit `nf_csrf_token` + `X-CSRF-Token` header verification on all state-changing `/api` requests, plus `express-rate-limit` on `/api/auth/*`.
- **Protected API Routes:** `/api/auth/me`, `/api/notebooks`, `/api/pages`, and `/api/ai/status` require valid authentication via `requireAuth`.

### Auth Endpoints
- `GET /api/auth/csrf-token`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `POST /api/auth/refresh`
- `GET /api/auth/me` *(protected)*
- `POST /api/auth/verify-email`
- `POST /api/auth/resend-verification` *(protected)*
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `GET /api/auth/oauth/:provider` (`google`, `github`, `microsoft`)
- `GET /api/auth/oauth/:provider/callback`

## OAuth 2.0 Manual Configuration

Configure these environment variables in `server/.env` and register the corresponding callback URLs in each provider's developer console:

| Provider | Environment Variables | Authorized Redirect / Callback URL |
| --- | --- | --- |
| **Google** | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | `http://localhost:5000/api/auth/oauth/google/callback` |
| **GitHub** | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | `http://localhost:5000/api/auth/oauth/github/callback` |
| **Microsoft** | `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, `MICROSOFT_TENANT_ID` | `http://localhost:5000/api/auth/oauth/microsoft/callback` |

For production, replace `http://localhost:5000` with your deployed `SERVER_URL`.
