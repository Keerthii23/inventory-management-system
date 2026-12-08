# Inventory Management System – Backend

Node.js and Express.js API server for the Inventory Management System.

## Folder Structure

```text
backend/
├── src/
│   ├── config/        # Database and environment configuration
│   ├── controllers/   # Route handlers
│   ├── middleware/    # Custom Express middleware (404, error handler)
│   ├── models/        # Mongoose schemas and models
│   ├── routes/        # API route definitions
│   ├── utils/         # Shared helper utilities
│   └── server.js      # Express app entry point
├── .env.example       # Sample environment variables
└── package.json
```

## Installation

```bash
cd backend
npm install
```

## Environment Setup

Copy `.env.example` to `.env` and update values as needed:

```bash
cp .env.example .env
```

- `PORT`: Server port (default: `5000`)
- `NODE_ENV`: Environment mode (`development` or `production`)
- `MONGO_URI`: MongoDB connection string

## Running the Server

```bash
# Development mode (with nodemon)
npm run dev

# Production mode
npm start
```

## Health Check

- `GET /api/health` — Returns `{ "status": "ok", "message": "Inventory Management System API is running" }`
