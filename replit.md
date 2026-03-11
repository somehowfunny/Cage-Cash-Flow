# Casino Cage Management System

## Overview
A casino cage management application for tracking all financial transactions in/out of the cage. Supports multi-language (EN/DE), shift management, and configurable transaction types.

## Architecture
- **Frontend**: React + TypeScript + Vite + Tailwind CSS + shadcn/ui
- **Backend**: Express.js with session-based auth
- **Database**: PostgreSQL with Drizzle ORM
- **Routing**: wouter (frontend), Express (backend)
- **State Management**: TanStack Query v5

## Key Features
- Login with username/password (default: admin/admin)
- English/German language toggle
- Cage transaction view: IN (left) / OUT (right) split layout
- Transaction types: Cash, Credit Card, Cashless, Ticket In/Out, Credit/Fill between cages, Jeton operations
- Shift management: Open/Close shifts, counting, confirmation, handover
- Back Office: CRUD for transaction types (define IN/OUT types)
- Fixed or Floating opening/closing inventory

## File Structure
- `shared/schema.ts` - Database schema (users, transaction_types, transactions, shifts)
- `shared/i18n.ts` - EN/DE translations
- `server/db.ts` - Database connection
- `server/storage.ts` - Storage layer (DatabaseStorage)
- `server/routes.ts` - API routes with session auth + seed data
- `client/src/App.tsx` - Main app with auth routing
- `client/src/lib/i18n-context.tsx` - Language context provider
- `client/src/lib/auth-context.tsx` - Auth context provider
- `client/src/pages/login.tsx` - Login page
- `client/src/pages/cage.tsx` - Main cage transaction view
- `client/src/pages/shifts.tsx` - Shift management
- `client/src/pages/backoffice.tsx` - Transaction type management
- `client/src/components/app-layout.tsx` - Sidebar layout
- `client/src/components/language-toggle.tsx` - EN/DE toggle
- `client/src/components/transaction-dialog.tsx` - Transaction entry dialog

## API Endpoints
- POST /api/auth/login - Login
- GET /api/auth/me - Current user
- POST /api/auth/logout - Logout
- GET/POST /api/transaction-types - List/Create transaction types
- PATCH/DELETE /api/transaction-types/:id - Update/Delete
- GET/POST /api/transactions - List/Create transactions
- GET/POST /api/shifts - List/Create shifts
- GET /api/shifts/active - Get active shift
- PATCH /api/shifts/:id - Update shift

## Default Data
- Admin user: admin/admin
- 18 pre-seeded transaction types covering all required categories
