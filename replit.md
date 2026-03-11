# Casino Management System

## Overview
A comprehensive casino management system with a main launcher for selecting applications (Rezeption, Cage, Table, Setup). Each application has its own sub-modules. Table and cage names are configurable in the backoffice/setup.

## Architecture
- **Frontend**: React + TypeScript + Vite + Tailwind CSS + shadcn/ui
- **Backend**: Express.js with session-based auth
- **Database**: PostgreSQL with Drizzle ORM
- **Routing**: wouter (frontend), Express (backend)
- **State Management**: TanStack Query v5

## Key Features
- **Main Launcher**: Central hub to select Rezeption, Cage, Table, or Setup applications
- **Cage App**: Transaction tracking (IN/OUT), shift management, back office config
- **Setup**: Configurable workstations (Cage names, Table names) via backoffice
- **Login**: Username/password authentication (default: admin/admin)
- **i18n**: English/German language toggle throughout

## Application Structure
- **Rezeption** → Coming soon placeholder
- **Cage** → Sub-menu: Cage 01, Cage 02, Main Cage, Petty Cash (configurable)
- **Table** → Sub-menu: Table 01, Table 02, Table 03 (names configurable in setup)
- **Setup** → Slot Setup, Table Setup, Cage Setup, Rezeption Setup, Bonus Configuration

## File Structure
- `shared/schema.ts` - DB schema (users, transaction_types, transactions, shifts, workstations)
- `shared/i18n.ts` - EN/DE translations
- `server/db.ts` - Database connection
- `server/storage.ts` - Storage layer (DatabaseStorage)
- `server/routes.ts` - API routes with session auth + seed data
- `client/src/App.tsx` - Main app with routing
- `client/src/lib/i18n-context.tsx` - Language context provider
- `client/src/lib/auth-context.tsx` - Auth context provider
- `client/src/pages/launcher.tsx` - Main launcher/dashboard
- `client/src/pages/login.tsx` - Login page
- `client/src/pages/cage.tsx` - Cage transaction view (parameterized by cageId)
- `client/src/pages/shifts.tsx` - Shift management (parameterized by cageId)
- `client/src/pages/backoffice.tsx` - Transaction type management
- `client/src/pages/setup-workstations.tsx` - Workstation CRUD (tables, cages)
- `client/src/pages/coming-soon.tsx` - Placeholder for unbuilt modules
- `client/src/components/app-layout.tsx` - Sidebar layout for cage app
- `client/src/components/language-toggle.tsx` - EN/DE toggle
- `client/src/components/transaction-dialog.tsx` - Transaction entry dialog

## API Endpoints
- POST /api/auth/login, GET /api/auth/me, POST /api/auth/logout
- GET/POST /api/transaction-types, PATCH/DELETE /api/transaction-types/:id
- GET/POST /api/transactions
- GET/POST /api/shifts, GET /api/shifts/active, PATCH /api/shifts/:id
- GET/POST /api/workstations, PATCH/DELETE /api/workstations/:id

## Routes (Frontend)
- / - Main launcher
- /cage/:cageId - Cage app (e.g., /cage/cage-01, /cage/main-cage)
- /cage/:cageId/shifts - Shift management for cage
- /cage/:cageId/backoffice - Transaction type config for cage
- /setup/tables - Table workstation setup
- /setup/cages - Cage workstation setup
- /rezeption, /table/:tableId, /setup/slots, /setup/rezeption, /setup/bonus - Coming soon

## Default Data
- Admin user: admin/admin
- 4 cage workstations: Cage 01, Cage 02, Main Cage, Petty Cash
- 3 table workstations: Table 01, Table 02, Table 03
- 18 pre-seeded transaction types
