# selfin

Personal finance management system (Self Fin) for tracking accounts, income, expenses, monthly budgets, categories, loans/liabilities, reports, and Nepal-focused financial planning tools in NPR with AD / Bikram Sambat (BS) calendar support.

## Tech Stack

- **Frontend:** React 18, React Router 6, Vite 5, Tailwind CSS 3, Axios, Recharts, jsPDF (`jspdf-autotable`), `nepali-date-converter`
- **Backend:** PHP 8 (PDO, sessions, REST-style endpoints under `backend/api/`)
- **Database:** MySQL (`pfms` schema in `backend/database.sql`)

## Local Setup

1. **Database:** Import `backend/database.sql` into MySQL to create the `pfms` database and tables.
2. **Environment:** Create a `.env` file with your local database credentials (`DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`). Do **not** commit `.env` files.
3. **Backend API:** Serve `backend/` through XAMPP Apache at `http://localhost/pfms/backend/api` (or set `VITE_API_PROXY` and `VITE_API_BASE` in `frontend/.env`).
4. **Frontend:**
   ```bash
   pnpm install
   pnpm dev
   ```
   Or from `frontend/`:
   ```bash
   npm install
   npm run dev
   ```
5. **Production build:**
   ```bash
   pnpm build
   ```
