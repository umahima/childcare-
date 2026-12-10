# Little Steps

Little Steps is a React/Vite childcare platform with an Express API and MongoDB persistence. The application provides parent/provider authentication, child profiles, provider centers and documents, booking requests with server-side slot reservations, live dashboard integrations, and admin review APIs.

## Local setup

Requirements: Node.js 20.19+ (Node.js 24 LTS recommended) and MongoDB.

```powershell
npm install
Copy-Item .env.example .env
```

In `.env`, set `MONGODB_URI` and `MONGODB_DB_NAME` for your local MongoDB. Replace the `JWT_SECRET` placeholder with a random value of at least 32 characters. To generate and write one without printing it:

```powershell
$secret = node -e "process.stdout.write(require('node:crypto').randomBytes(48).toString('base64url'))"
(Get-Content .env) -replace '^JWT_SECRET=.*$', "JWT_SECRET=$secret" | Set-Content .env
$secret = $null
```

`APP_ORIGIN` may remain empty in local development; mutating requests are then restricted to the request host. In production, set it to the exact HTTPS origin serving the app. Keep `.env`, JWT secrets, MongoDB credentials, and `private_uploads` out of source control.

Start the Vite app and API:

```powershell
npm run dev
```

Build and run the production server:

```powershell
npm run build
npm start
```

The API is served under `/api`. Provider documents are restricted to PDF, JPEG, or PNG files up to 5 MB and stored outside the static web root in `PRIVATE_UPLOAD_DIR`.

## Admin access

Create an admin account through the interactive CLI; public admin registration is intentionally unavailable:

```powershell
npm run admin:create
```

The admin dashboard's existing sample records are separate from real MongoDB user and booking records. Seed those records once if the sample dashboard needs them:

```powershell
npm run admin:seed-demo
```

Real admin review endpoints are under `/api/admin/records/*` and require the server-managed admin session. Admin demo endpoints remain clearly marked as demo data.

## Current API surface

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`
- `GET /api/centers`, `GET /api/centers/:centerId` (approved centers only)
- Parent: `/api/parent/profile`, `/api/parent/children`, `/api/parent/bookings`, `/api/parent/payments`, `/api/parent/reviews`, `/api/parent/notifications`, and `/api/parent/cctv`
- Provider: `/api/provider/profile`, `/api/provider/centers`, `/api/provider/documents`, `/api/provider/caregivers`, `/api/provider/cctv`, and `/api/provider/bookings`
- Admin real records: `/api/admin/records/overview`, `/users`, `/providers`, `/centers`, `/caregivers`, `/bookings`, `/reviews`, `/complaints`, `/policies`, `/reports`, and protected provider document retrieval

Authentication uses HttpOnly SameSite cookies, bcrypt password hashes, JWT verification, same-origin checks on mutations, and server-side role checks. A provider and center must both be approved before public discovery or booking. Booking requests reserve center capacity and unique child/time slots server-side; daily and monthly reservations use the center's published opening hours. A new request remains pending until the provider responds.

## Integration boundary

The parent, provider, and admin dashboards are connected to the live APIs. Payment records are stored locally and are not a substitute for a production payment gateway. Subscription management, external document scanning/background checks, and real payout settlement still require external providers. A saved booking is a request, not a payment or confirmed childcare service.
