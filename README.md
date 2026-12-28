# Public Infrastructure Asset Monitoring System (PIAMS)

A full-stack municipal infrastructure monitoring and complaint management web application built for the Department of Computer Science & Engineering Community Project.

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Lucide Icons, Recharts, Leaflet (OpenStreetMap), Axios, Socket.IO Client
- **Backend:** Node.js, Express.js, REST API, JWT Authentication, bcryptjs, Socket.IO, Multer, Cloudinary (optional with local `/uploads` fallback), PDFKit
- **Database:** MongoDB with Mongoose

## Project Structure

```
Comm Project/
├── backend/
│   ├── scripts/
│   │   ├── seed.js              # Realistic sample assets, complaints, users, logs
│   │   └── createAdmin.js       # Secure administrator bootstrap CLI
│   ├── src/
│   │   ├── config/              # Environment, MongoDB, Cloudinary config
│   │   ├── controllers/         # Business logic for each resource
│   │   ├── middleware/          # JWT auth, RBAC, Multer upload, validation, errors
│   │   ├── models/              # User, Asset, Complaint, Notification, ActivityLog, Counter
│   │   ├── routes/              # Express route definitions
│   │   ├── services/            # Socket.IO, Notifications, ID gen, Duplicate detection, Logs
│   │   ├── utils/               # Constants, CSV exporter
│   │   ├── app.js               # Express app configuration
│   │   └── server.js            # HTTP + Socket.IO server entry point
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/          # Layout shell, common UI widgets, Leaflet maps
│   │   ├── context/             # AuthContext, SocketContext, ToastContext
│   │   ├── pages/               # Landing, Auth, Citizen, Admin, Worker, Shared pages
│   │   ├── services/            # Axios API client
│   │   ├── utils/               # Constants and formatters
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env.example
│   └── package.json
├── API_DOCS.md
└── README.md
```

## Prerequisites

- **Node.js** 18+ (tested on Node 26)
- **MongoDB** — either:
  - Local MongoDB Community Server running at `mongodb://127.0.0.1:27017/piams`, OR
  - Free **MongoDB Atlas** cloud connection string (`mongodb+srv://...`)

## Installation & Setup

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env`:
- Set `MONGO_URI` to your local MongoDB or MongoDB Atlas connection string.
- Set `JWT_SECRET` to a long random string (32+ characters).
- Optional: fill in `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`. If left blank, uploaded photographs are securely stored locally in `backend/uploads/` and served at `/uploads/...`.

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
```

(Default `.env` points to `http://localhost:5000/api` and `http://localhost:5000` for Socket.IO.)

### 3. Seed Sample Development Data

```bash
cd backend
npm run seed
```

> **Note:** `npm run seed` refuses to run when `NODE_ENV=production`. For production or custom admin creation, use the secure admin bootstrap command below.

#### Development Sample Accounts Created by `seed.js`

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@piams.local` | `Piams@123` |
| Field Worker (Electrical) | `ramesh.worker@piams.local` | `Piams@123` |
| Field Worker (Roads & Water) | `suresh.worker@piams.local` | `Piams@123` |
| Citizen | `ananya.citizen@piams.local` | `Piams@123` |
| Citizen | `vikram.citizen@piams.local` | `Piams@123` |

### 4. Creating an Administrator Account Securely

For non-seeded setups or production deployments, never hardcode admin credentials:

```bash
cd backend
npm run create-admin
```

The CLI prompts for Name, Email, Password (min. 8 characters), and Phone (or reads `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_PHONE` from your environment).

## Running the Application

Open two terminals:

**Terminal 1 — Backend API & Socket.IO Server (port 5000):**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend Vite Dev Server (port 5173):**
```bash
cd frontend
npm run dev
```

Open **http://localhost:5173** in your browser.

Health check endpoint: **http://localhost:5000/api/health**

## End-to-End College Demonstration Walkthrough

1. **Citizen Registration:** Click **Register**, create a new citizen account, and verify redirect to the Citizen Dashboard.
2. **Submit Complaint:** Open **Report Issue**, report *"Damaged streetlight near library gate"*, select **Streetlights**, pick **High** severity, drop a pin on the interactive Leaflet map, upload a photo, optionally link `AST-SL-0001`, and submit. Note the generated Ticket ID (e.g., `CMP-2026-0008`).
3. **Admin Real-Time Alert:** Log in as Administrator (`admin@piams.local`) in another browser window/incognito tab. Notice the real-time Socket.IO notification badge and toast.
4. **Verify Complaint:** Open **Complaints**, click **Review →** on the new ticket, inspect details/photos/duplicates, and click **Verify**.
5. **Assign Field Worker:** Go to **Task Assignment**, pick `Ramesh Kumar`, set priority and deadline, add instructions, and click **Confirm Assignment**. Status automatically updates to **Assigned**.
6. **Worker Receives & Starts:** Log in as `ramesh.worker@piams.local`. Check the notification dropdown, click **Accept Work Order**, then update status to **In Progress** with notes.
7. **Upload Proof & Resolve:** Upload a before photo and an after repair proof photo, enter repair notes, select **Resolved**, and submit.
8. **Compare Before/After & Verify Resolution:** Citizen and Admin immediately see the **Resolved** status, complete activity timeline, updated asset maintenance history, and the interactive **Before & After Repair Comparison** slider.
9. **Export Report:** As Admin, open **Reports & Export** and download filtered **CSV** and **PDF** reports.

## Security Measures

- **JWT authentication** (`verifyToken`) protects all non-public endpoints.
- **Role-Based Access Control** (`authorize(...)`) enforced strictly on backend routes and controllers (citizens can only see/create their own complaints; workers can only view/update tasks assigned to them; only admins manage assets, users, verifications, and assignments).
- **Public registration** always creates a `citizen` account regardless of request payload.
- **Password hashing** via `bcryptjs` (cost factor 10); password hashes excluded from Mongoose queries and JSON responses.
- **Image upload validation** restricts uploads to JPEG/PNG/WebP and 5 MB max per file.
- **Rate limiting** on `/api/auth`, **Helmet** security headers, and **input validation** via `express-validator`.
