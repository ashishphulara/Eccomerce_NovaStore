# NovaShop — Basic E-Commerce Project (React + Node.js)

A clean, full-stack e-commerce starter project with a **React + Vite** frontend and a **Node.js + Express** REST API backend using JSON file persistence.

## Project Structure

- `backend/` — Node.js + Express REST API (`server.js`, `data/products.json`, `data/orders.json`)
- `frontend/` — React + Vite storefront (`src/App.jsx`, `src/api.js`, `src/index.css`)

## Features

- **Product Catalog**: Category filtering, keyword search, sorting (price & rating), and product detail modal.
- **Shopping Cart**: Slide-over cart drawer with `localStorage` persistence, quantity controls, and free shipping calculation ($100+ threshold).
- **Checkout & Orders**: Server-side stock validation, total calculation, order persistence in `backend/data/orders.json`, and an Order History view.

## Getting Started

### 1. Start the Backend (Port 5000)

```bash
cd backend
npm install
npm run dev
```

### 2. Start the Frontend (Port 5173)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Then open http://localhost:5173 in your browser. Vite proxies `/api/*` requests to `http://localhost:5000`.
