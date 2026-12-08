# MediSlot Clinic Appointment Booking System (ITUE301 - Set B)

A full-stack clinic appointment booking platform built with **React (Vite)**, **Express.js**, and **MongoDB (Mongoose)**.

---

## Project Structure

```
.
├── backend/
│   ├── events/appointmentEvents.js
│   ├── listeners/reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── notFound.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   ├── utils/cache.js
│   ├── .env.example
│   ├── package.json
│   ├── seed.js
│   └── server.js
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── AppointmentCard.jsx
    │   │   ├── NavBar.jsx
    │   │   └── ProtectedRoute.jsx
    │   ├── context/AuthContext.jsx
    │   ├── pages/
    │   │   ├── BookAppointmentPage.jsx
    │   │   ├── DoctorPanel.jsx
    │   │   ├── LoginPage.jsx
    │   │   └── MyAppointmentsPage.jsx
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── .env.example
    └── package.json
```

---

## MongoDB Setup

1. Start MongoDB locally on port `27017` (or use a MongoDB Atlas connection string).
2. Configure `backend/.env` using `backend/.env.example`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=replace_with_a_strong_secret_key
   ```
3. Seed sample doctors (including 1 unavailable doctor) and default test accounts:
   ```bash
   cd backend
   npm run seed
   ```
   - Default Doctor: `doctor@medislot.com` / `password123`
   - Default Patient: `patient@medislot.com` / `password123`

---

## Backend Run Instructions

```bash
cd backend
npm install
npm start
# or: node server.js
```

The API runs on `http://localhost:5000` (or the `PORT` configured in `.env`).

---

## Frontend Run Instructions

1. Configure `frontend/.env` using `frontend/.env.example`:
   ```env
   VITE_API_URL=http://localhost:5000
   ```
2. Install dependencies and start Vite dev server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
3. Build for production:
   ```bash
   npm run build
   ```

---

## Task 2: Lazy Loading & Bundle Size Measurement

`DoctorPanel` is lazy-loaded via `React.lazy` and `Suspense` in `frontend/src/App.jsx`.

| Build State | Main JS Bundle (`index-*.js`) | Separate `DoctorPanel` Chunk |
| --- | --- | --- |
| Before lazy loading | _Run static import build to record_ | None |
| After lazy loading (`npm run build`) | `275.11 kB` (gzip: `87.22 kB`) | `DoctorPanel-*.js` (`0.42 kB`, gzip: `0.30 kB`) |

---

## Task 3: Richardson Maturity Model

**Level Reached: Level 2 (Resources + HTTP Verbs + HTTP Status Codes)**

1. Endpoints are modeled around plural resource nouns (`/api/v1/doctors`, `/api/v1/appointments`) rather than RPC-style action URLs.
2. Standard HTTP methods (`GET`, `POST`, `PATCH`) and semantically accurate status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`) are used consistently, without Level 3 HATEOAS hypermedia links.

---

## Task 5(b): Cache Response-Time Evidence (`GET /api/v1/doctors`)

Record 3 `X-Cache: MISS` and 3 `X-Cache: HIT` response times in Postman:

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| 1 | _record in Postman_ | _record in Postman_ |
| 2 | _record in Postman_ | _record in Postman_ |
| 3 | _record in Postman_ | _record in Postman_ |
| **Average** | _avg ms_ | _avg ms_ |

**Interpretation:** Cache hits are served directly from in-memory `node-cache` without a MongoDB round-trip or query serialization, significantly reducing response latency compared to cache misses.

---

## Task 5(d): Scaling Analysis (3 Instances Behind a Load Balancer)

With 3 stateless backend instances behind a load balancer, in-memory `node-cache` becomes inconsistent across instances (invalidating cache on instance A leaves stale doctor data on instances B and C), and an in-process `EventEmitter` only executes listeners inside the instance that handled the request (losing or duplicating background jobs on crashes/restarts). Furthermore, the application-level `findOne` slot-clash check has a race condition: two concurrent requests on different instances can both read "no clash" and double-book the same doctor/slot. To keep the API truly stateless, replace `node-cache` with a shared **Redis** cache, replace the in-process `EventEmitter` with a persistent message queue/broker (e.g., **BullMQ/Redis** or **RabbitMQ**), and enforce slot uniqueness at the database layer using a **MongoDB unique partial index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` where `status != 'cancelled'`.
