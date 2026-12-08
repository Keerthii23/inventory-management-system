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

## Frontend Startup Instructions

From the `frontend/` directory:

```bash
npm run dev
```

Other available scripts:
- `npm run build` — Build for production
- `npm run lint` — Run ESLint checks
- `npm run preview` — Preview production build

## Backend Startup Instructions

From the `backend/` directory:

```bash
# Development mode (with nodemon)
npm run dev

# Production mode
npm start
```

Health check endpoint: `GET /api/health`
