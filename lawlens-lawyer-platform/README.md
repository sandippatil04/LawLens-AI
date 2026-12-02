# LawLens — Lawyer Platform (Frontend)

A standalone, frontend-only React application for lawyers to manage their LawLens
presence, and for clients to discover and book them — inspired by the convenience
of marketplace apps like AstroTalk, with an original professional legal-tech look.

This is a **separate app** from the existing LawLens client-facing AI legal
assistant. It shares the same brand identity (dark navy, white, light-blue accents)
but runs independently.

## Tech stack

- React 18 + JavaScript/JSX only (no TypeScript)
- React Router v6 for navigation
- Tailwind CSS for styling
- Local mock data + React state only — **no backend, database, or external APIs**

## Getting started

```bash
npm install
npm run dev
```

Then open the printed local URL. Build for production with `npm run build`.

## Project structure

```
src/
  mockData/        Mock lawyer directory, bookings, messages, reviews — swap
                    these for real API calls when wiring up FastAPI + MySQL
  context/          AuthContext (mock lawyer session) and ToastContext
  components/
    common/         Reusable primitives: Avatar, Button, Badge, Modal, etc.
    layout/         PublicNavbar, LawyerSidebar/Topbar, DashboardLayout
    marketplace/    LawyerCard, FilterPanel (public search/filter)
    lawyer/         RequestCard, BookingCard, AvailabilityCalendar, ChatWindow
  pages/
    public/         Marketplace (search) and LawyerPublicProfile
    auth/            LawyerLogin, LawyerRegister (multi-step)
    dashboard/       Dashboard, Requests, Bookings, Availability, Messages,
                      CallScreen, Earnings, Reviews, Documents, Notifications,
                      Profile, Settings
  App.jsx           All route definitions
```

## Backend integration points (for later)

Everything reads from `src/mockData/*.js`. To connect the existing FastAPI +
MySQL backend:

1. Replace the exported arrays/objects in `mockData/` with data fetched from
   your API (e.g. React Query or plain `fetch` in a `services/` layer).
2. Replace `AuthContext`'s mock `login()`/`logout()` with real auth calls
   (JWT/session) against your backend.
3. Replace the toast-only confirmations in booking/request/document flows
   with real API mutations, keeping the same UI and toast messaging.
4. `ChatWindow` and `CallScreen` are UI shells for messaging/calls — swap in
   your real-time transport (WebSocket, WebRTC, etc.) when ready.

All simulated actions (bookings, payments, verification, calls) are clearly
labelled "Demo" in the UI so they're easy to find and replace.
