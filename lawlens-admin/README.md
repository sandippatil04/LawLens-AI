# LawLens AI — Admin Dashboard (Frontend Prototype)

A standalone, frontend-only admin dashboard for LawLens AI, built with **React (JS/JSX)** and **Tailwind CSS**. All data is local mock data held in React state — there is no backend, database, or external API call anywhere in this project. It is designed so your existing **FastAPI + MySQL** backend can be wired in later without redesigning the UI.

This is an **admin-only** frontend. It does not include a lawyer dashboard, a public user-facing site, or any backend/database code.

## Getting started

```bash
npm install
npm run dev
```

Then open the printed local URL (typically `http://localhost:5173`).

**Demo login:**
- Email: `admin@lawlens.ai`
- Password: `LawLens@2026`

```bash
npm run build     # production build to /dist
npm run preview   # preview the production build locally
```

## Tech stack

- React 18 (JavaScript + JSX only — no TypeScript, no Next.js)
- React Router v6 for client-side routing
- Tailwind CSS for all styling
- Recharts for the dashboard's analytics charts
- lucide-react for icons
- Vite as the build tool

No Firebase, Supabase, database driver, or network call to any third-party API is used anywhere in this codebase.

## Project structure

```
src/
  App.jsx                 Route definitions
  main.jsx                App entry point, wraps the app in providers

  context/
    AuthContext.jsx        Admin session state (login/logout)
    ToastContext.jsx        Global toast notification system

  components/
    layout/
      AdminLayout.jsx       Shell: sidebar + navbar + page outlet
      Sidebar.jsx           Responsive, collapsible nav sidebar
      Navbar.jsx             Top bar: page title, notifications, admin menu
    common/                Reusable UI primitives (Badge, Modal, ConfirmDialog,
                            SearchInput, FilterSelect, StatCard, StarRating,
                            EmptyState, Loading, DemoBanner)

  pages/
    Login.jsx
    Dashboard.jsx           Stat cards + charts (query volume, user growth,
                            complaint breakdown)
    Users.jsx               Searchable/filterable user table + detail modal
                            (profile, activity log, legal chat history)
    Complaints.jsx          Priority/status filters, detail modal with
                            resolution notes
    Feedback.jsx            Ratings & comments, filterable by feature/rating
    Lawyers.jsx              Lawyer directory, profile + verification
                            documents, approve/reject/suspend actions
    LegalActivity.jsx        AI queries, generated documents, contract
                            analysis records (tabbed)
    Reports.jsx              Aggregate platform metrics
    Notifications.jsx        Admin notification center
    Settings.jsx              Admin profile + platform configuration toggles
    NotFound.jsx

  data/
    mockData.js             Every mock record used across the app, in one
                            place. This is the file that most directly
                            corresponds to future backend responses.

  services/                *** This is the layer to change when you
                            connect the real backend. ***
    apiClient.js            `mockRequest()` — simulates a network call with
                            latency and optional failure. Replace this (or
                            individual service functions) with real
                            `fetch()` calls to your FastAPI endpoints.
    authService.js, userService.js, complaintService.js, feedbackService.js,
    lawyerService.js, activityService.js, reportService.js,
    notificationService.js, settingsService.js

  routes/
    ProtectedRoute.jsx       Redirects to /login when not authenticated
```

## Connecting your FastAPI + MySQL backend later

Every page calls a function from `src/services/*.js` — never `mockData.js` directly. To go live:

1. In each service file, replace the body of each exported function with a real request, e.g.:
   ```js
   // before
   export function getUsers() {
     return mockRequest([...users]);
   }

   // after
   export async function getUsers() {
     const res = await fetch(`${API_BASE_URL}/api/admin/users`, {
       headers: { Authorization: `Bearer ${token}` },
     });
     if (!res.ok) throw new Error('Failed to load users');
     return res.json();
   }
   ```
2. Keep the same function names and return shapes (see the JSDoc-like comments and object shapes in `mockData.js`) so no page or component needs to change.
3. `authService.js` currently checks credentials against `mockAdmins` and stores a session in `sessionStorage`. Swap this for a real login call to your FastAPI auth endpoint (e.g. JWT-based), keeping `login()`, `logout()`, and `getSession()` with the same signatures.
4. Remove `apiClient.js`'s `mockRequest` helper once no service depends on it, or keep it around for any remaining mocked endpoints during a staged rollout.

## Demo data & sensitive information

- Every mock record is clearly synthetic (see `DEMO_DATA_NOTICE` in `src/data/mockData.js`), and every page shows a small banner reminding the admin that the data is for prototype purposes.
- Sensitive legal information — a user's AI legal chat history, complaint details, and lawyer verification documents — is only shown inside the relevant admin detail view (a modal opened from the Users, Complaints, or Lawyers tables), not in any list or summary view.

## Notes

- Suspending/reactivating a user, approving/rejecting/suspending a lawyer, updating a complaint's status and resolution notes, and saving settings all update in-memory state for the current session (see the `let` arrays inside the relevant service files). Refreshing the page resets them back to the seed data in `mockData.js`, which is expected for a frontend-only prototype.
- The sidebar collapses into an off-canvas drawer on small screens; all tables scroll horizontally on narrow viewports instead of breaking layout.
