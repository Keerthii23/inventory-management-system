# Inventory Management System

A full-stack Inventory Management System built with React.js (Vite), Node.js, Express.js, and MongoDB.

## Main Objectives

- Manage inventory items, stock levels, and categories efficiently.
- Provide a clean, responsive frontend interface with React and CSS.
- Expose a structured RESTful API with Express.js and MongoDB.

## Technology Stack

- **Frontend:** React.js with Vite, CSS
- **Backend:** Node.js with Express.js
- **Database:** MongoDB (Mongoose)
- **Version Control:** Git and GitHub

## Folder Structure

```text
inventory-management-system/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── styles/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── server.js
│   └── package.json
├── .gitignore
└── README.md
```

## Installation Instructions

1. Clone the repository:
   ```bash
   git clone https://github.com/Keerthii23/inventory-management-system.git
   cd inventory-management-system
   ```

2. Install frontend dependencies:
   ```bash
   cd frontend
   npm install
   ```

3. Install backend dependencies:
   ```bash
   cd ../backend
   npm install
   ```

## Environment Configuration

Create a local backend environment file before starting the API:

```bash
cd backend
cp .env.example .env
```

Set `MONGO_URI` to your MongoDB connection string and configure `JWT_SECRET` with a unique random value of at least 32 characters. Set `CORS_ORIGIN` to the frontend origin; multiple origins can be separated by commas.

Generate a strong JWT secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

For production, use `backend/.env.production.example` as the required-variable reference. Production startup fails when the database URI, strong JWT secret, or CORS allowlist is missing.

## Docker Compose Startup

For a local containerized stack, copy the example environment file and set a strong JWT secret:

```bash
cp .env.docker.example .env
```

Then build and start MongoDB, the backend API, and the frontend:

```bash
docker compose up --build -d
```

- Frontend: `http://localhost:8080`
- Backend health check: `http://localhost:5000/api/health`

Stop the stack with `docker compose down`. Persistent MongoDB data remains in the named Docker volume; use `docker compose down -v` only when you intentionally want to delete that data.

This Compose file is a convenient single-host starting point. For production internet exposure, use a managed MongoDB deployment with authentication, TLS, backups, and a reverse proxy/HTTPS termination, and set `MONGO_URI`, `CORS_ORIGIN`, and `VITE_API_URL` to the deployment's actual values.

## Frontend Startup Instructions

From the `frontend/` directory:

```bash
npm run dev
```

Other available scripts:
- `npm run build` — Build for production
- `npm run lint` — Run ESLint checks
- `npm run preview` — Preview production build

## Backend Startup & Testing

From the `backend/` directory:

```bash
# Development mode (with nodemon)
npm run dev

# Production mode
npm start

# Run automated backend tests
npm test
```

Liveness endpoint: `GET /api/health` (API process is running). Readiness endpoint: `GET /api/ready` (MongoDB connection is established).

## Implemented Modules

- **Products**: CRUD, bulk CSV import, barcode lookup, expiry dates, batch/lot tracking, image URLs, search, filtering, sorting, and pagination.
- **Stock Operations**: Stock In, Stock Out, Stock Adjustment, Stock Transfers, Reservations, Returns, and Transaction History.
- **Procurement & Logistics**: Categories, Suppliers (with details & purchase history), Purchase Orders (printable), Goods Receiving, and Multi-Warehouse Inventory.
- **Analytics & Governance**: Live Dashboard, Analytics, Stock Movement & Valuation Reports, Supplier Performance, CSV Export, In-App Notifications, Audit Logs, System Settings, Authentication, and Role-Based Access Control (`admin` / `staff`).


## Session Expiry

The frontend validates stored sessions on startup. If an authenticated API request returns HTTP 401, the session is cleared and protected pages redirect the user to the login screen.


## Release Process

Before deploying, follow the [Release Checklist](docs/RELEASE_CHECKLIST.md). Pushing a version tag such as `v1.0.0` runs the full release validation workflow.
