# Stagepass — Web

Next.js frontend for **Stagepass**, an event ticket booking platform for Sri Lanka. Browse events, pick seats on a **live seat map**, pay with **PayHere**, and get **QR e-tickets** by email and in your account.

> Backend (Spring Boot, PostgreSQL, Redis, Kafka): [StagePass-Backend](https://github.com/kavindu116/StagePass-Backend)

![Next.js](https://img.shields.io/badge/Next.js-15-black) ![React](https://img.shields.io/badge/React-19-61DAFB) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6) ![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-38BDF8)

---

## Features

- **Event discovery** — search, category filters, sorting; event pages with shows, tiers and live availability.
- **Live seat map** — seats update in real time over Server-Sent Events when other people hold, release or buy them (with a polling fallback).
- **Seat holds with a countdown** — selected seats are reserved for 10 minutes while you check out.
- **Checkout + PayHere** — idempotent order creation (safe to double-click), PayHere sandbox checkout, or a local payment simulator in development.
- **Tickets** — booking confirmation page with a signed QR code per seat, PDF download, and "My Tickets" (upcoming / past).
- **Accounts** — email + password or **Continue with Google**, profile details, notification settings, password change, "sign out everywhere".

---

## How authentication works (BFF pattern)

Tokens never reach browser JavaScript. Next.js acts as a small **Backend-for-Frontend**:

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as Next.js (server)
    participant S as Spring API
    B->>N: Sign in (server action)
    N->>S: POST /api/auth/login
    S-->>N: access JWT + refresh token
    N-->>B: Set-Cookie sp_at, sp_rt (HttpOnly, SameSite=Lax)
    B->>N: GET /bff/api/orders/SP-XXXX (cookie sent automatically)
    N->>S: same request + Authorization: Bearer <access JWT>
    S-->>B: response streamed back
    Note over B,N: access cookie expired?<br/>middleware.ts refreshes it before the request runs
```

- **`middleware.ts`** refreshes an expired access token using the refresh cookie (the backend rotates it), passes the new token to the same request, and sends signed-out users from private pages to `/login?next=…`.
- **`app/bff/[...path]/route.ts`** forwards browser API calls to Spring with the Bearer token, blocks cross-site writes and `../` paths, and streams responses (JSON, PDFs, PNGs).
- **Server actions** (`lib/auth-actions.ts`, `lib/profile-actions.ts`) handle sign-in, Google sign-in, profile updates and sign-out, and set the cookies.
- `?next=` redirects only go to paths on this site (no open redirects).

---

## Tech stack

- **Next.js 15** (App Router, server components, server actions, middleware, route handlers)
- **React 19** (`useActionState`, transitions), **TypeScript** in strict mode
- **Tailwind CSS v4** with `@theme` design tokens
- **Google Identity Services** for Google Sign-In
- **EventSource (SSE)** for the live seat map

---

## Getting started

### Prerequisites
- Node.js 20+
- The [backend](https://github.com/kavindu116/StagePass-Backend) running on `http://localhost:8080`

### Setup
```bash
npm install
cp .env.local.example .env.local
npm run dev
```
Open http://localhost:3000.

Dev account (from the backend seed data): `customer@stagepass.dev` / `Stagepass123!`

### Environment variables (`.env.local`)

| Variable | Purpose |
|---|---|
| `API_URL` | Spring API, called by the Next.js server (server components, `/bff`, sign-in) |
| `NEXT_PUBLIC_API_URL` | Same API for the browser — only used for the public live seat stream |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google OAuth client ID (optional; the Google button is hidden when empty) |

For Google Sign-In, add `http://localhost:3000` and `http://localhost` to **Authorized JavaScript origins** in Google Cloud Console, and set the same client ID as `GOOGLE_CLIENT_ID` in the backend.

`NEXT_PUBLIC_*` values are read when the dev server starts, so restart `npm run dev` after changing them.

---

## Project structure

```
src
├── app
│   ├── page.tsx                     home
│   ├── events/                      list, details, seat selection (?show=)
│   ├── checkout/                    contact details, payment (?order=)
│   ├── booking/[id]/                confirmation, QR tickets, PDF download
│   ├── tickets/                     My Tickets
│   ├── profile/                     personal details, notifications, security
│   ├── login/, register/            email + Google sign-in
│   └── bff/[...path]/route.ts       authenticated proxy to the Spring API
├── components                       SeatMap, HoldTimer, CheckoutForm, PaymentForm,
│                                    AuthForm, GoogleButton, ProfileView, TicketQr, …
├── lib
│   ├── api.ts                       server-side API calls
│   ├── client-api.ts                browser-side API calls (via /bff)
│   ├── adapters.ts                  backend DTOs → UI models (Asia/Colombo time)
│   ├── session.ts                   session cookies, safe redirects
│   ├── auth-actions.ts              sign in / register / Google / sign out
│   └── profile-actions.ts           profile, notifications, password
└── middleware.ts                    token refresh + private-page guard
```

---

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server on port 3000 |
| `npm run build` | Production build |
| `npm start` | Run the production build |
| `npm run lint` | ESLint |

---

## Roadmap

- [x] Customer booking flow with live seats and PayHere
- [x] E-tickets with QR codes and PDF
- [x] Accounts, Google Sign-In, profile
- [ ] Organizer dashboard: event builder, sales reports, QR scanner
- [ ] Deployment

---

## Author

**Kavindu Lakshan** — Software Engineering undergraduate

[GitHub](https://github.com/kavindu116) · [LinkedIn](https://www.linkedin.com/in/kavindu-lakshan2003) · [Portfolio](https://kavindu116.github.io)
