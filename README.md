# agri-ews — FarmerXential Frontend

Next.js App Router frontend for **FarmerXential**, an agricultural early warning system. It renders
a public marketing site plus an authenticated dashboard for agricultural extension teams: farmer and
user administration, risk/vulnerability triage, crop-health and GIS views, weather, reports, and
role/permission management.

This repository is the frontend only. It talks to a Kotlin **Spring WebFlux** backend mounted at
`/api/v1`, which in turn fronts Postgres/Redis and a separate FastAPI ML inference service.

- Backend base path: `/api/v1`
- Current backend host: `https://34-142-56-214.sslip.io` — a temporary `sslip.io` name that resolves
  to a raw IP (`34.142.56.214`). Not a branded domain; see `.env.local` for the notes on moving to
  a real one.

---

## Architecture

### System context

```mermaid
flowchart LR
  subgraph Browser
    UI["React 19 client components"]
    WS["WebSocket client<br/>socket.service.ts"]
  end

  subgraph Vercel["Next.js 16 (Vercel)"]
    RSC["Server Components<br/>+ Route Handlers"]
    PROXY["/api/proxy/*<br/>catch-all forwarder"]
    AUTHR["/api/auth/login<br/>/api/auth/logout<br/>/api/auth/session/refresh"]
  end

  subgraph Backend["Kotlin Spring WebFlux — /api/v1"]
    API["REST controllers"]
    WSH["WebSocket handler<br/>/notifications"]
  end

  PG[("Postgres")]
  REDIS[("Redis<br/>sessions / presence")]
  ML["FastAPI ML service<br/>(argotech-ai)"]

  UI -->|"same-origin fetch"| PROXY
  UI -->|"login / logout / refresh"| AUTHR
  RSC -->|"direct HTTPS, token from cookie"| API
  PROXY -->|"HTTPS"| API
  AUTHR -->|"HTTPS"| API
  WS -.->|"wss, subprotocol auth"| WSH

  API --> PG
  API --> REDIS
  API --> ML
  WSH --> REDIS
```

Two distinct paths reach the backend:

| Path | Used by | Base URL |
| --- | --- | --- |
| `/api/proxy/*` | All browser-side services (`src/lib/services/index.ts` sets `baseUrl = "/api/proxy"` when `window` exists) | same-origin |
| Direct HTTPS | Server Components and Route Handlers (`src/lib/server/api.ts`) | `NEXT_PUBLIC_API_URL_DEMO` / `API_URL` |
| `wss://…/notifications` | `socketService` only — never goes through the proxy | `NEXT_PUBLIC_SOCKET_URL_DEMO` |

### The proxy route

`src/app/api/proxy/[...path]/route.ts` is a catch-all (`GET/POST/PUT/PATCH/DELETE`) that forwards to
`${API_URL || NEXT_PUBLIC_API_URL_DEMO || http://127.0.0.1:8080/api/v1}/<path><search>`.

What it actually does, precisely:

- **Does not mint or attach auth itself.** The `Authorization: Bearer …` and `X-Tenant` headers are
  added client-side by `AuthInterceptor` and simply pass through. The proxy strips `cookie` from the
  forwarded request and `set-cookie` from the response, along with the other hop-by-hop headers
  (`host`, `connection`, `content-length`, `accept-encoding`, `content-encoding`,
  `transfer-encoding`).
- Reads request bodies as `arrayBuffer()`, not `text()`, so multipart/binary uploads are not
  corrupted by UTF-8 decoding.
- Returns `502 {success:false, message}` if the upstream fetch throws.

The point is origin hiding and same-origin requests: the browser's network tab only ever sees
`/api/proxy/*`. Because it deliberately drops cookies, the two backend calls that *require* a
`refreshToken` cookie (`/auth/logout`, `/auth/refresh`) have their own dedicated route handlers
instead — see `src/app/api/auth/`.

### Login and authenticated requests

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant L as POST /api/auth/login
  participant P as /api/proxy/*
  participant K as Kotlin API (/api/v1)

  B->>L: { email, password, remember }
  L->>K: POST /auth/login (X-Tenant, User-Agent, X-Forwarded-For)
  K-->>L: { data: { token } } + Set-Cookie refreshToken
  L->>L: createSession() → encrypt (jose HS256)<br/>httpOnly chunked cookies: session, session_refresh
  L-->>B: { success, accessToken, refreshToken }
  B->>B: AuthRepository.setTokens() → sessionStorage (per tab)
  B->>P: GET /api/proxy/auth/me<br/>Authorization: Bearer …, X-Tenant
  P->>K: GET /api/v1/auth/me (cookie header stripped)
  K-->>P: { success, data: user }
  P-->>B: same body, set-cookie stripped
```

On `401`, `AuthInterceptor` calls `onUnauthorized()` → `POST /api/auth/session/refresh` with this
tab's own refresh token (12s timeout), stores the rotated pair, and retries the original request
exactly once. A second `401` marks the session dead and dispatches `auth:logout`. A `403` is
deliberately **not** treated as a session failure — it propagates so `PermissionGuard`/snackbars can
handle it.

Tokens live in `sessionStorage` (`agri_access_token`, `agri_refresh_token`) rather than
`localStorage`, so two browser tabs can hold two different signed-in users. The httpOnly cookies are
a parallel server-side copy used to hydrate Server Components.

### WebSocket lifecycle

```mermaid
sequenceDiagram
  autonumber
  participant G as AuthGuard
  participant S as socketService
  participant K as Kotlin /notifications
  participant R as Redis presence

  G->>S: connect(token, "/notifications") once isAuthed flips true
  S->>K: new WebSocket(wsUrl, ["access_token", jwt])
  Note over S,K: JWT rides Sec-WebSocket-Protocol,<br/>never the URL (no leak into logs/history)
  K->>K: CookieOrHeaderBearerTokenResolver validates JWT
  K->>R: SET presence key (90s TTL)
  K-->>S: onopen
  loop every 30s while connected
    K->>R: refresh presence TTL (server-side heartbeat)
  end
  K-->>S: { status, jobId, tenantId, taskType, result, error }
  S->>S: dispatch → "predictionStatus", plus<br/>"predictionCompleted" when status ≈ completed/success,<br/>plus a listener named after the raw status
  K-->>S: onclose
  S->>S: scheduleReconnect (see state chart)
```

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Connecting: connect(token)
  Connecting --> Open: onopen (connectedAt = now)
  Open --> Closed: onclose
  Connecting --> Closed: handshake rejected
  Closed --> Backoff: not manuallyClosed
  Backoff --> Connecting: after min(1000 * 2^n, 30000) ms
  Backoff --> GaveUp: n >= 6 consecutive failures
  GaveUp --> Connecting: explicit connect() resets n
  Open --> Idle: disconnect()
  note right of Open
    A session shorter than 2000ms
    counts as a FAILED attempt, so
    n is not reset by a socket the
    server opens then immediately closes.
  end note
```

The backend is a plain WebFlux `WebSocketHandler` — **not** Socket.IO. `socket.io-client` is still in
`package.json` but is not imported anywhere in `src/`. Inbound messages are not consumed by the
server, so `socketService.emit()` is a logged no-op kept for API compatibility.

Presence: the 90s TTL / 30s heartbeat is maintained server-side. The frontend just polls
`/admin-dashboard/online` and `/admin-dashboard/online/users` on a 15s `refetchInterval` (paused on
query error).

### Data fetching

```mermaid
flowchart TB
  C["Component<br/>(client)"] --> G{"useRBAC /<br/>PermissionGuard"}
  G -->|denied| F["fallback / hidden"]
  G -->|allowed| H["TanStack Query hook<br/>src/lib/queries/**"]
  H <--> QC[("QueryClient cache<br/>staleTime 5m · gcTime 30m<br/>retry: false")]
  H --> SVC["Service class<br/>DashboardApiService · AuthApiService · FarmerService"]
  SVC --> HC["HttpClient"]

  subgraph Interceptors["Interceptor chain (registered in this order)"]
    I1["AuthInterceptor<br/>Bearer + X-Tenant, 401 refresh+retry-once, 403 passthrough"]
    I2["CacheInterceptor<br/>GET only, 5m TTL, max 100, in-flight dedupe"]
    I3["RetryInterceptor<br/>exp. backoff + shared 15s 502 cooldown"]
    I4["NotificationInterceptor<br/>snackbar on non-GET success message"]
  end

  HC --> Interceptors --> PX["/api/proxy/*"] --> API["Kotlin /api/v1"]
  SVC --> EH["ErrorHandler.handle()<br/>→ typed ApiError subclasses"]
  QC --> QE["QueryCache.onError → notistack snackbar"]
```

Query retries are **off** at the TanStack level (`retry: false`) on purpose — retry lives in
`RetryInterceptor` so it is not applied twice.

---

## Tech stack

| Area | Choice | Version |
| --- | --- | --- |
| Framework | Next.js (App Router) | `^16.2.6` |
| UI runtime | React / React DOM | `^19.2.6` |
| Language | TypeScript (`strict: true`) | `^5` |
| Styling | Tailwind CSS + PostCSS + Autoprefixer | `^3.4.1` |
| Server state | `@tanstack/react-query` | `^5.101.0` |
| Client state | `zustand` | `^5.0.14` |
| HTTP | Custom `HttpClient` over `fetch` (`axios` is a dependency but the app layer uses the custom client) | — |
| Realtime | Native `WebSocket` | — |
| 2D maps | `leaflet` + `react-leaflet` | `^1.9.4` / `^5.0.0` |
| Vector maps | `react-simple-maps` | `^3.0.0` |
| 3D globe | `cesium` + `resium` | `^1.143.0` / `^1.24.0` |
| Charts | `recharts` | `^2.12.7` |
| Forms / validation | `formik`, `yup`, `zod` | — |
| Icons | `lucide-react` | `^0.400.0` |
| Animation | `framer-motion` | `^12.42.2` |
| Notifications | `notistack` | `^3.0.2` |
| Session crypto | `jose` (HS256 JWE-signed cookies) | `^6.2.3` |
| Dates | `date-fns` | `^3.6.0` |
| EXIF | `exifr` (GPS extraction from farm photos) | `^7.1.3` |

`bcryptjs` and `axios` are declared dependencies; grep before assuming either is on a hot path.

---

## Getting started

### Prerequisites

- Node.js 18.18+ (Next.js 16 requirement; no `engines` field is pinned in `package.json`)
- npm or yarn (both `package-lock.json` and `yarn.lock` are committed)
- A reachable backend at `/api/v1` — the live host, or a local Kotlin backend on
  `http://127.0.0.1:8080/api/v1`

### Environment variables

There is **no** `.env.example` in the repo. The variables below are every one referenced from `src/`,
`scripts/`, and `next.config.js`. `.env` and `.env*.local` are gitignored.

| Variable | Scope | Used by | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_API_URL_DEMO` | public | proxy route, auth routes, `HttpClient` fallback, `server/api.ts`, media URLs | The primary backend base URL, including `/api/v1`. Despite the name it is the value actually used everywhere. |
| `NEXT_PUBLIC_API_URL` | public | `server/api.ts`, media URL fallback | Secondary fallback for the backend base URL. |
| `API_URL` | server | `/api/proxy`, `/api/auth/logout`, `/api/auth/session/refresh`, `server/api.ts` | Server-only override, checked *before* the public vars. Use this to keep the real backend origin out of the client bundle. |
| `NEXT_PUBLIC_SOCKET_URL_DEMO` | public | `socket.service.ts` | WebSocket base; `http`→`ws` is substituted and `/notifications` appended. |
| `NEXT_PUBLIC_TENANT` | public | `/api/proxy`, auth routes, `server/api.ts` | Tenant slug sent as the `X-Tenant` header (e.g. `farmerxential-org`). The proxy sets this server-side; a client-supplied value is ignored. |
| `NEXT_PUBLIC_SITE_URL` | public | `HttpClient` URL-resolution fallback | Last-resort base when resolving a relative URL server-side. |
| `SESSION_SECRET` | server | `src/lib/session.ts`, `src/proxy.ts` | HS256 key for the encrypted `session` / `session_refresh` cookies. **Required in production — the app now throws rather than sign or verify a session without it.** In development it falls back to a fixed dev-only string. See the note below. |
| `NODE_ENV` | both | `src/lib/session.ts` | Drives the `secure` cookie flag. |

Minimal `.env.local` for local development:

```bash
NEXT_PUBLIC_API_URL_DEMO=https://34-142-56-214.sslip.io/api/v1
NEXT_PUBLIC_API_URL=https://34-142-56-214.sslip.io/api/v1
NEXT_PUBLIC_SOCKET_URL_DEMO=https://34-142-56-214.sslip.io/api/v1
NEXT_PUBLIC_TENANT=farmerxential-org
SESSION_SECRET=<a-long-random-string>
```

To point at a local backend instead, swap all three URLs to `http://127.0.0.1:8080/api/v1`.

> **`SESSION_SECRET` is now a hard requirement in production.** It previously defaulted to a
> placeholder string that is committed to this repository, which means anyone who has read the
> source could forge a session cookie for any user — so any environment that has been running
> without it has been signing sessions with a public key. Generate one per environment
> (`openssl rand -base64 48`) and set it before the next deploy; a production build without it
> will fail every login with *"SESSION_SECRET is not set"* rather than silently accepting forged
> cookies. Rotating it invalidates every existing session, which is the desired effect here.

### Install and run

```bash
npm install     # postinstall copies Cesium assets into public/cesium
npm run dev     # http://localhost:3000
npm run build
npm start
```

| Script | Command | Notes |
| --- | --- | --- |
| `dev` | `next dev` | |
| `build` | `next build` | |
| `start` | `next start` | Serves the production build |
| `lint` | `next lint` | **Broken** — see Known issues |
| `postinstall` | `node scripts/copy-cesium.mjs` | Copies `node_modules/cesium/Build/Cesium/{Assets,Workers,ThirdParty,Widgets}` → `public/cesium`, which is gitignored and must exist for the globe to render (`CESIUM_BASE_URL="/cesium"`) |

There is no test script and no test framework configured.

---

## Project structure

```
src/
  app/
    layout.tsx                  root layout; reads the session cookie, injects the pre-paint theme script
    providers.tsx               QueryClient, notistack, ThemeProvider, SessionProvider, AuthGuard
    page.tsx                    public landing page (server component, JSON-LD)
    login/ register/            public auth pages
    actions/auth.ts             "use server" login/logout server actions
    api/
      proxy/[...path]/route.ts  catch-all backend forwarder
      auth/login/route.ts       login + session cookie creation
      auth/logout/route.ts      forwards refreshToken as a Cookie so the backend can revoke
      auth/session/refresh/route.ts  per-tab token rotation
    dashboard/                  authenticated app (see routing map)
  components/
    auth/                       AuthGuard, PermissionGuard, RoleGuard, login/register forms
    providers/SessionProvider.tsx
    admin-dashboard/farmers/    farmer composer, farm mapper (Leaflet), profile modals
    landing/                    marketing sections
    ui/                         shared primitives (Button, Card, Pagination, ShimmerLoader, …)
    theme/                      ThemeProvider + ThemeToggle (class-based dark mode)
    notification/ dialog-box/ nav/ crops/ farmers/
  lib/
    core/                       HttpClient, interceptors, ErrorHandler, useRBAC
    services/                   API service classes + socketService + DI factory
    queries/                    TanStack Query hooks and query-key factory
    hooks/                      ML pipeline hooks (useMlHealth, usePredictionJob, usePredictionPipeline)
    repositories/ storage/      AuthRepository (sessionStorage), StorageRepository
    server/api.ts               per-request server-side API clients
    session.ts cookie-chunks.ts encrypted, chunked httpOnly session cookies
    constants/permissions.ts    RESOURCES × ACTIONS permission strings
  types/ styles/ validation/ data/
scripts/copy-cesium.mjs
```

---

## Routing map

Every `page.tsx` under `src/app`, walked from the filesystem.

| Route | Rendering | Notes |
| --- | --- | --- |
| `/` | Server | Public landing page with metadata + JSON-LD |
| `/login` | Client | |
| `/register` | Client | |
| `/dashboard` | Server | Admin home; sections wrapped in `RoleGuard` (`ADMIN`/`SUPER_ADMIN`), data prefetched via `getServerDashboardApi()` |
| `/dashboard/users` | Client | User Management hub. Tabs: **Directory**, **Roles & Permissions**, **Online Now**, **Audit Logs**, **Regions & Specialties**. Deep-linkable via `?tab=` |
| `/dashboard/farmers` | Server | `redirect()` → `/dashboard/users?tab=directory` (farmers were consolidated into the Directory) |
| `/dashboard/admin/reviews` | Client | Pending farmer verification queue (approve/reject) |
| `/dashboard/crop-health` | Client | Crop Health & GIS hub; Recharts + dynamically imported Leaflet map |
| `/dashboard/globe` | Client | Cesium/Resium Sentinel-2 globe, `dynamic(..., { ssr: false })`, behind `PermissionGuard resource="sentinelearth"` |
| `/dashboard/map` | Server | Nigeria risk map; fetches regions/alerts/weather/crop-health concurrently |
| `/dashboard/weather` | Server | Regional weather window |
| `/dashboard/weather/[regionId]` | Server | **Dynamic** — per-region weather detail |
| `/dashboard/alerts` | Client | Currently renders from `src/lib/data` fixtures, not the API |
| `/dashboard/reports` | Client | Summary / interventions / extension-worker reports + export |
| `/dashboard/tenants` | Client | Tenant administration (sidebar entry is `superAdminOnly`) |
| `/dashboard/settings` | Client | System settings + self-service active sessions |
| `/dashboard/profile` | Client | The signed-in user's own profile, from `/auth/me` |

Route handlers: `/api/proxy/[...path]` (**dynamic** catch-all), `/api/auth/login`, `/api/auth/logout`,
`/api/auth/session/refresh`.

Supporting files: `src/app/dashboard/layout.tsx` (sidebar + header shell, `robots: noindex`) and
`src/app/dashboard/error.tsx`.

---

## Data fetching and state

- **Server state** is TanStack Query v5. Defaults are set once in `src/app/providers.tsx`:
  `staleTime: 5m`, `gcTime: 30m`, `retry: false`, `refetchOnWindowFocus: false`,
  `refetchOnReconnect: false`, and a global `QueryCache.onError` that pipes `ErrorHandler.handle()`
  messages into a notistack snackbar.
- **Query keys.** `src/lib/queries/query-keys.ts` is a partial factory covering `auth`, `alerts`,
  `dashboard`, `farmers`. It is not universal: most admin hooks in
  `src/lib/queries/dashboard/dashboard.ts` use inline literal arrays such as
  `["admin", "users", status, role, page, …]`, `["admin", "roles"]`, `["admin", "audit-logs", params]`.
  Invalidation targets those literals directly. Follow the existing prefix (`["admin", …]`) when
  adding hooks rather than inventing a new namespace.
- **Common patterns.** `staleTime: 5 * 60 * 1000` for reference data (stats, weather, crop health,
  regions, specialties, crops); `30 * 1000` for tenant lists; `placeholderData: (prev) => prev` to
  avoid list flicker across pagination; `refetchInterval: (query) => query.state.error ? false : 15000`
  for presence and session views so a failing endpoint stops polling.
- **Services.** `src/lib/services/index.ts` is a lazy singleton DI factory
  (`getHttpClient`, `getAuthApiService`, `getDashboardApiService`, `getFarmerService`,
  `getAuthRepository`, `getStorageRepository`) that self-initialises on import in the browser.
  Server-side code must use `src/lib/server/api.ts` instead — it builds a **fresh** client per
  request so per-user state (`isSessionDead`, in-memory tokens) cannot leak across concurrent
  Server Actions.
- **Client state** is local `useState` plus `zustand` for the notification store
  (`src/lib/notifications/notification.store.ts`).
- **Errors.** `ErrorHandler.handle()` normalises everything into typed subclasses (`ApiError`,
  `ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`,
  `ServerError`, `TimeoutError`, `NetworkError`).

Backend surfaces consumed (from `src/lib/services/*`): `/auth/*`, `/admin-dashboard/*` (stats,
users, roles, permissions, modules, sessions, online, audit-logs, regions, specialties, crops,
tenants-manage, settings, reports, interventions, weather-today, crop-health, active-alerts,
farmers/{id}/review), `/farmers/pagination`, `/files`, and `/ml/*` (`health`, `coldstart/predict`,
`farmers/{id}/predict`, `crop-health/predict`, `predictions/status/{jobId}`).

---

## Auth and RBAC

There is **no `middleware.ts`** in this repo. Route protection is client-side plus server-side data
gating:

1. `src/app/layout.tsx` reads the encrypted session cookie server-side and passes the tokens into
   `Providers`.
2. `SessionProvider` seeds `AuthRepository` from those tokens, runs the `/auth/me` query, exposes
   `{ user, isLoading, isAuthenticated }` via `useSession()`, and redirects between public routes
   (`/`, `/login`, `/register`) and `/dashboard`.
3. `AuthGuard` re-checks `/auth/me` for non-public routes, redirects to `/login?clear=1` on failure,
   applies a 15s hard timeout so the "Authenticating…" screen can never hang, and opens the
   notifications WebSocket once (keyed on a stable `isAuthed` boolean, not the `user` object).
4. Server Components fetch through `getServerDashboardApi()`, which reads the httpOnly cookie — so an
   unauthenticated request gets no data regardless of what the client does.

`useRBAC()` (`src/lib/core/useRBAC.ts`) provides:

| API | Behaviour |
| --- | --- |
| `hasRole(roles)` | Case-insensitive match against `user.roles[].name`. `SUPER_ADMIN` always returns `true`. |
| `hasPermission(resource, action)` | Flattens `role.permissions[].name` (also accepts `rolePermissions`). Grants on exact `resource:action`, on `resource:manage`, or on `*:*`. `SUPER_ADMIN` short-circuits to `true`. |
| `useCreatableRoles()` | Which roles the current user may create: admins get all of `ASSIGNABLE_ROLES`; `farmers:create` → `FARMER`; `users:create` → `EXTENSION_WORKER`, `OFFICE_USER`. |

Guard components:

- `<PermissionGuard resource="users" action="read">` — for surfaces whose `resource:action`
  permissions are actually seeded (users, roles, farmers, settings, audit).
- `<RoleGuard roles={['ADMIN','SUPER_ADMIN']}>` — for surfaces the backend gates by role
  (`/admin-dashboard/*` is `@PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")`). Use this, not
  `PermissionGuard`, for the dashboard home sections.

Permission vocabulary lives in `src/lib/constants/permissions.ts`:
`RESOURCES = users, roles, permissions, farmers, crops, alerts, reports, map, settings` ×
`ACTIONS = create, read, update, delete, manage, review`. Note that some guards in the codebase use
resources outside that list (e.g. `sentinelearth`, `audit`).

All of this is **UI affordance only** — the backend re-authorises every request.

---

## Realtime

| Aspect | Detail |
| --- | --- |
| Transport | Native browser `WebSocket` (no Socket.IO) |
| URL | `NEXT_PUBLIC_SOCKET_URL_DEMO` with `http`→`ws`, plus `/notifications` |
| Auth | Subprotocols `["access_token", <jwt>]`, i.e. the `Sec-WebSocket-Protocol` header. Never a query param. |
| Message shape | `{ status, jobId, tenantId, taskType, result, error }`, tenant-filtered server-side from the JWT |
| Dispatch | Every message → `"predictionStatus"`; `status` ≈ `completed`/`success` → `"predictionCompleted"`; plus a listener named after the literal `status` value |
| Reconnect | `min(1000 · 2^n, 30_000)` ms, max 6 consecutive failures; a session under 2000 ms counts as a failure so a rejecting server is not hammered |
| Teardown | `useLogoutMutation` calls `socketService.disconnect()`; navigation never drops the socket |
| Outbound | `emit()` is a no-op — the handler consumes no inbound messages |

ML jobs use it as the result channel: `POST /ml/...` returns a `jobId`, progress and the final result
arrive over the socket. `usePredictionJob` attaches its listener *before* enqueuing and buffers
events so a fast completion cannot be missed, with a 45s timeout as a last-resort guard against an
infinite spinner.

---

## Styling conventions

- Tailwind with `darkMode: 'class'`. Content globs cover `src/pages`, `src/components`, `src/app`.
- **Prefer the semantic tokens** over raw palette colours. They are CSS variables (RGB channel
  triplets) defined for `:root` and `.dark` in `src/app/globals.css` and exposed through
  `rgb(var(--x) / <alpha-value>)`, so opacity utilities like `bg-surface/70` keep working in both
  themes:

  | Token | Meaning |
  | --- | --- |
  | `app` | page background |
  | `surface` | cards / panels |
  | `subtle` | muted fills: inputs, table headers, hover |
  | `line`, `line-strong` | borders |
  | `content`, `muted`, `faint` | primary / secondary / tertiary text |
  | `primary{,-strong,-fg,-soft}` | brand |
  | `success`, `warning`, `critical` (+ `-soft`) | status |

  Using these makes new UI dark-aware for free. The fixed `earth` / `forest` / `harvest` / `alert`
  scales remain for chart and severity colours.
- Fonts are a native system stack (`sans`, `display`, `body`, `mono`) — no webfont round-trip.
- Theme is applied before first paint by an inline script in `src/app/layout.tsx` reading
  `localStorage.theme`, falling back to `prefers-color-scheme`, so there is no flash of the wrong
  theme. `suppressHydrationWarning` on `<html>` is deliberate.
- Heavy map/globe components are loaded with `next/dynamic` and `ssr: false`.

---

## Build and deploy

Deployed on **Vercel**.

| Branch | Deployment |
| --- | --- |
| `master` | Production |
| any other branch | Preview |

There is no `vercel.json`; `next.config.js` contains only `reactStrictMode: true` — no rewrites, no
image domains, no custom headers. All backend routing is done by the `/api/proxy` route handler at
runtime, so it follows whatever `API_URL` / `NEXT_PUBLIC_API_URL_DEMO` the deployment environment
sets.

Set the environment variables from the table above in the Vercel project — in particular
`SESSION_SECRET`, which otherwise silently falls back to a hardcoded development value, and
`API_URL` if you want the real backend origin kept out of the client bundle.

`postinstall` runs on Vercel too, so `public/cesium` is populated during the build (the directory is
gitignored).

---

## Troubleshooting / known issues

**`npm run lint` fails.** `package.json` still declares `"lint": "next lint"`, but `next lint` was
removed in Next.js 16 and this repo is on `16.2.6` — there is no `next-lint` CLI in the installed
package. There is also no ESLint config file of any kind in the repo, even though `eslint` and
`eslint-config-next` are devDependencies. So there is currently **no working lint setup**. Fixing it
means adding an `eslint.config.mjs` (flat config) and changing the script to invoke `eslint`
directly. Until then, `npx tsc --noEmit -p tsconfig.json` is the only static check available.

**No tests.** No test runner, no test files, no `test` script.

**Globe renders blank / 404s on `/cesium/*`.** `public/cesium` is gitignored and produced by
`postinstall`. Run `npm install` (or `node scripts/copy-cesium.mjs`) after a fresh clone.

**Stuck on "Authenticating…".** Should be impossible for longer than 15s — `AuthGuard` tears the
session down and redirects to `/login?clear=1`. If it happens, the backend is unreachable or the
refresh route is failing; check the browser console and the `/api/auth/session/refresh` response.

**Repeated 502s from `/api/proxy`.** `RetryInterceptor` keeps a module-level 15s cooldown after any
502, during which every other request fails fast rather than retrying. That is expected behaviour
when the backend is down, not a client bug.

**Logged in as the wrong user in one tab.** Tokens are per-tab in `sessionStorage` by design; the
httpOnly cookie is browser-wide and only used to hydrate the server render. `/api/auth/logout` and
`/api/auth/session/refresh` deliberately take the refresh token from the request body (this tab's)
rather than the shared cookie.

**Type mismatches on dashboard pages.** `src/lib/queries/dashboard/dashboard.ts` documents that
several dashboard queries are typed `any` because the Kotlin response shapes differ from the field
names some page components still read (notably `useActiveAlerts`, whose `critical` split is
currently hardcoded to `[]`). Treat those pages' field access as unverified until reconciled with the
backend DTOs.

---

## Contributing conventions

- **Path alias**: import from `@/*` (mapped to `src/*`). No deep relative chains.
- **Adding an API call**: add the method to the relevant service in `src/lib/services/`, wrap the
  call in `try/catch` and rethrow via `ErrorHandler.handle(error)`, unwrap the backend envelope
  (`response.data.data`), then expose it as a hook in `src/lib/queries/`. Components should not call
  services directly.
- **Server vs client clients**: never import `getDashboardApiService()` (the browser singleton) into
  a Server Component or Route Handler — use `getServerDashboardApi()` / `getServerAuthApi()`, which
  build a fresh per-request client.
- **Query keys**: extend `query-keys.ts` when the domain already lives there; otherwise follow the
  existing `["admin", <area>, …params]` literal convention and invalidate the same prefix in
  mutation `onSuccess`.
- **Authorisation in UI**: `RoleGuard` for role-gated surfaces, `PermissionGuard` for
  permission-gated ones. Do not mix conventions on the same surface.
- **Styling**: semantic Tailwind tokens first; add new tokens to `globals.css` (both `:root` and
  `.dark`) and `tailwind.config.js` together.
- **Heavy client-only libraries** (Cesium, Leaflet) go behind `next/dynamic` with `ssr: false`.
- **Before pushing**: `npx tsc --noEmit -p tsconfig.json` and `npm run build`. `npm run lint` does not
  work — see Known issues.
- **Never commit** `.env`, `.env.local`, or `public/cesium` (all gitignored).
