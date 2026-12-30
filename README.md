# Public Infrastructure Damage Reporting System

A full-stack civic-tech platform that connects residents, municipal field authorities, and system administrators to report, triage, map, repair, and audit public infrastructure hazards.

---

## 1. Overview

Residents encounter potholes, broken streetlights, water leaks, open drains, damaged footpaths, and malfunctioning traffic signals daily. This platform replaces disconnected phone queues and untracked complaints with a role-based digital workflow featuring photo evidence, verified geolocation pins, strict repair status transitions, resolution proof, real-time notifications, citizen feedback, and immutable audit logs.

## 2. Key Features

### Citizen Portal
- Email/password registration with duplicate prevention and Google sign-in
- Citizen dashboard with live metrics (Total, Submitted, Pending, In Progress, Resolved), recent reports, and personal location map
- Issue reporting form with 9 infrastructure categories, priority selection, image validation (JPEG/PNG/WEBP, max 5 MB), live image preview, browser GPS detection (`navigator.geolocation.getCurrentPosition`), interactive Leaflet map pin placement, reverse geocoding via OpenStreetMap Nominatim, and manual coordinate entry (never uses hardcoded fallback coordinates)
- **My Reports** table with search, category/status filters, pagination, and safe withdrawal of `SUBMITTED` reports via confirmation modal
- **Issue Details** page with full description, submitted photo, resolution proof, interactive map, chronological status timeline, comments, and 1–5 star post-resolution feedback
- Real-time notifications feed and user profile management

### Authority Module
- Operations dashboard displaying live KPIs (Total, New Submissions, Under Review, Assigned, In Progress, Resolved, Rejected, High Priority, Critical, Overdue), distribution charts, map preview, and active queue
- Full issue queue with search, category/status/priority/date filters, sorting, pagination, citizen & assignee details, and quick workflow actions
- Assignment claiming, priority updates, status transitions, assignment remarks, and resolution proof photo upload
- Strict status workflow enforcement in both client service and Firestore security rules
- Dedicated **Operations Map** (`/authority/map`) with Leaflet + OpenStreetMap markers and status/category/priority filters

### Admin Console
- Administrative dashboard with real database metrics (Citizens, Authorities, Admins, Issues, Pending, In Progress, Resolved, Rejected, High/Critical priority), average satisfaction rating, triage queue, authority workload table, and charts
- **User Management**: view citizens/authorities, registration dates, activate/deactivate accounts (protected against removing or deactivating the last active admin)
- **Authority Management**: create and edit authority accounts (name, phone, department), monitor active workloads
- **Category Management**: add, edit, and activate/deactivate categories without deleting historical report records
- **Issue Management**: global search/filter/sort, inspect evidence and status history, override priority/assignment/status
- **Analytics** (`/admin/analytics`): 7 interactive Recharts visualizations powered by live Firestore data with honest empty states
- **Feedback Review** (`/admin/feedback`): average rating, star distribution, and linked report feedback
- **Audit Logs** (`/admin/audit-logs`): filterable immutable operational trail with actor, action, and date filters

## 3. Architecture Note (Backend Migration History)

Earlier drafts of this project referenced MongoDB Atlas, Mongoose, JWT, and Cloudinary. During development, the backend was intentionally migrated to **Firebase Authentication, Cloud Firestore, and Firebase Storage** with Google AI Studio's native Firebase integration. This final release preserves and hardens that live Firebase stack rather than switching back.

| Concern | Active Implementation |
| --- | --- |
| Identity & Auth | Firebase Authentication (Email/Password + Google OAuth) |
| Database | Cloud Firestore (real-time + strict security rules) |
| File / Image Storage | Firebase Storage (5 MB max, MIME-type validated) |
| Web Server & SPA Host | Express.js (`server.ts`) serving Vite in dev / `dist/` in production |
| Mapping | Leaflet + OpenStreetMap tiles + Nominatim reverse geocoding |

## 4. Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router DOM, Recharts, Lucide Icons, Leaflet
- **Backend / Services**: Node.js, Express 4, Firebase Auth, Cloud Firestore, Firebase Storage
- **Tooling**: Bun / Node 22, esbuild, TypeScript (`tsc --noEmit`), ESLint (Firebase security rules plugin)

## 5. Project Structure

```text
├── public/
│   ├── favicon.svg              # Custom civic-blue SVG emblem
│   └── openapi.json             # OpenAPI 3.1 contract + Firebase schema reference
├── src/
│   ├── api/                     # Compatibility re-exports to services/api.ts
│   ├── components/              # Reusable UI (LeafletMap, SafeImage, Modals, Badges, Skeletons)
│   ├── context/                 # AuthContext (Firebase auth state + role resolution)
│   ├── firebase/                # Firebase app initialization & typed error helpers
│   ├── hooks/                   # useGeolocation (real browser GPS + Nominatim)
│   ├── layouts/                 # PublicLayout, CitizenLayout, AuthorityLayout, AdminLayout
│   ├── pages/                   # Citizen, Authority, Admin, and public route pages
│   ├── services/                # Centralized Firestore/Auth/Storage service layer
│   ├── types/                   # Shared TypeScript interfaces
│   ├── utils/                   # Constants, workflow transition map, formatters
│   ├── App.tsx                  # Route definitions & role-based guards
│   └── main.tsx                 # React entry point
├── Dockerfile                   # Multi-stage Cloud Run container build
├── .dockerignore
├── .env.example                 # Runtime configuration template (no secrets)
├── firebase-applet-config.json  # Public Firebase Web SDK client configuration
├── firebase-blueprint.json      # Firestore collection & validation blueprint
├── firestore.rules              # Deployed Cloud Firestore security rules
├── security_spec.md             # Data access & role security specification
├── server.ts                    # Express server (health check, security headers, SPA fallback)
└── storage.rules                # Firebase Storage access rules
```

## 6. Database Schema (Cloud Firestore)

- `users/{userId}` — Profile records (`id`, `name`, `email`, `phone`, `department`, `role`, `isActive`, `createdAt`, `updatedAt`)
- `admins/{userId}` — Trusted admin role markers (admin write only)
- `authorities/{userId}` — Trusted authority role markers (admin write only)
- `categories/{categoryId}` — Issue categories (`name`, `description`, `isActive`, `createdAt`, `updatedAt`)
- `reports/{reportId}` — Submitted infrastructure damage reports with coordinates, address, HTTPS image URLs, priority, status, assignee, and resolution fields
  - `reports/{reportId}/statusHistory/{historyId}` — Append-only status transition timeline
  - `reports/{reportId}/comments/{commentId}` — Append-only remarks & discussion thread
- `feedback/{reportId}_{citizenId}` — Deterministic single rating per citizen per resolved report (1–5 stars + optional comment)
- `notifications/{notificationId}` — User-scoped notifications with real-time `onSnapshot` subscriptions
- `auditLogs/{logId}` — Immutable operational log readable by admins only

## 7. Status Workflow

Authorities follow the validated transition matrix enforced in both `src/utils/constants.ts` and `firestore.rules`:

```text
SUBMITTED ──► UNDER_REVIEW ──► ASSIGNED ──► IN_PROGRESS ──► RESOLVED
                  │                │
                  └────────────────┴──► REJECTED
```

`RESOLVED` and `REJECTED` are terminal states for authorities. Administrators retain override capability, and every transition writes a `statusHistory` record and sends a tailored citizen notification.

## 8. Security Controls

- **Role-Based Access Control (RBAC)**: Roles are enforced server-side via trusted `admins/{uid}` and `authorities/{uid}` marker documents in `firestore.rules` (never trusting client-supplied role strings).
- **Email Verification Gate**: Write operations across reports, comments, feedback, notifications, and Storage require `request.auth.token.email_verified == true`.
- **HTTPS-Only URLs & Bounds Checks**: `imageUrl` and `resolutionImageUrl` require `https://` in both `src/services/api.ts` and `firestore.rules`. Coordinates are validated as finite numbers within `[-90, 90]` and `[-180, 180]`.
- **Last Active Admin Protection**: Service layer prevents deactivating or demoting the final active administrator.
- **Safe Map Rendering**: Leaflet marker popups are constructed via DOM nodes and `textContent` rather than HTML string interpolation.
- **HTTP Hardening**: Express disables `X-Powered-By`, sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: geolocation=(self)`, and suppresses stack traces in production JSON errors.
- **Image Upload Validation**: Client and `storage.rules` enforce JPEG/PNG/WEBP MIME types and a 5 MB file size limit.

> **Recommended Production Follow-Up**: In `storage.rules`, `/resolutions/{reportId}/**` currently allows any email-verified signed-in user to upload resolution images under 5 MB. Restricting that path strictly to `AUTHORITY`/`ADMIN` roles via Firebase custom claims or Firestore cross-service rules is recommended before public production rollout.

## 9. API & Service Documentation

An OpenAPI 3.1 specification describing the Express HTTP endpoints and Firebase service contracts is served at [`/openapi.json`](public/openapi.json).

- `GET /api/health` — Returns `{ success: true, data: { status: "ok", service, backend: "firebase", services, timestamp } }`
- `ALL /api/*` — Returns HTTP `404` JSON explaining that CRUD operations run directly via Firebase SDKs

## 10. Environment Variables

See `.env.example`. No database secrets, JWT keys, or Cloudinary credentials are required.

```env
PORT=3000            # Cloud Run injects PORT=8080 automatically
NODE_ENV=development # production in deployed builds
```

Public Firebase Web SDK identifiers live in `firebase-applet-config.json` (by design for browser Firebase apps; access control is enforced by Firebase Security Rules, not config secrecy).

## 11. Local Setup

```bash
# Install dependencies (Bun recommended; matches bun.lock)
bun install

# Start development server on http://localhost:3000
bun run dev
```

Available scripts:
- `bun run dev` — Run Express + Vite middleware development server (`tsx server.ts`)
- `bun run lint` — TypeScript type check (`tsc --noEmit`)
- `bun run build` — Build React SPA (`dist/`) and bundle Express server (`dist/server.cjs`)
- `bun run start` — Start production Express server (`node dist/server.cjs`)
- `npx eslint firestore.rules --format json` — Validate Cloud Firestore security rules

## 12. Testing & Verification

Checks run before release:
- TypeScript compilation check (`tsc --noEmit`)
- Production bundle build (`vite build` + `esbuild server.ts`)
- Firestore rules static security validation (`eslint` rules plugin)
- Dependency vulnerability check (`bun audit`)
- HTTP route & header smoke checks against `/api/health`, `/api/nonexistent`, `/favicon.svg`, `/openapi.json`, and all SPA routes

Authenticated browser end-to-end tests (live email signup, email verification, Google popup login, Storage image uploads, browser GPS prompt, and cross-role transitions) should be executed manually in a live browser session with test Citizen, Authority, and Admin accounts.

## 13. Google Cloud Run Deployment

Build and deploy using the included multi-stage `Dockerfile`:

```bash
# Build & deploy directly from source to Cloud Run
gcloud run deploy public-infrastructure-reporting \
  --source . \
  --region asia-east1 \
  --allow-unauthenticated \
  --set-env-vars NODE_ENV=production
```

Post-deployment Firebase Console checklist:
1. Add your Cloud Run domain to **Firebase Authentication → Settings → Authorized domains**.
2. Confirm **Firebase Storage** is enabled and `storage.rules` are published.
3. Verify **Cloud Firestore** security rules (`firestore.rules`) are deployed.
4. Create initial `AUTHORITY` accounts from the **Admin Console → Authorities** screen (never commit or share default passwords).

## 14. Screenshots / Demo

Include screenshots of the Landing Page, Citizen Report Form (with GPS + Leaflet map), Authority Operations Map, and Admin Analytics dashboard after running your live demo accounts.

## 15. Limitations & Known Gaps

- Live authenticated E2E automation (Playwright/Cypress against Firebase Auth + Storage) is not bundled yet.
- `storage.rules` resolution upload path checks `email_verified` + size/MIME type; adding role-scoped Storage checks via custom claims is recommended for hardened multi-tenant production.
- Transitive dependency advisories remain in packages bundled by third-party dependencies (`express` -> `body-parser`/`qs`, `recharts` -> `es-toolkit`, `@google/genai` -> `ws`, `@firebase/eslint-plugin-security-rules` -> `semver`, `source-map-js`); monitor upstream updates and remove unused packages when refactoring.

## 16. Future Enhancements

- Custom Firebase Auth claims + Firestore cross-service rules for `/resolutions/**` in Firebase Storage
- Automated Playwright E2E test suite against the Firebase Local Emulator Suite
- Email/SMS/push notifications via Cloud Functions for critical hazards and overdue SLAs
- Duplicate report detection using geohash proximity clustering
- Exportable CSV/PDF monthly municipal performance reports

## 17. License

Provided for portfolio demonstration and municipal civic-tech prototyping. Add your chosen open-source license file (e.g., MIT) before publishing publicly.
