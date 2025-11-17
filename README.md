# Require.ng MVP

A Nigerian fintech platform for sending money globally, trading crypto peer-to-peer, and managing finances with bank-level security.

## Project Structure

```
require-ng-MVP/
├── frontend/          # React + TypeScript + Vite frontend
├── backend/           # Node.js + Express backend API
├── admin/             # Next.js admin dashboard
└── k8s/               # Kubernetes deployment configs
```

## Tech Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS
- **Backend**: Node.js, Express
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Deployment**: Docker, Kubernetes

## Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn
- Supabase account (free tier works)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd require-ng-MVP
   ```

2. **Install dependencies**
   ```bash
   npm run install:all
   ```

3. **Set up environment variables**
   
   Copy `env.example` to `.env` in the root directory:
   ```bash
   cp env.example .env
   ```
   
   Copy `backend/env.example` to `backend/.env`:
   ```bash
   cp backend/env.example backend/.env
   ```
   
   Configure your Supabase credentials in `backend/.env`:
   ```env
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_KEY=your-service-key
   ```

4. **Set up Supabase**
   
   See `SUPABASE_SETUP.md` for detailed instructions on:
   - Creating a Supabase project
   - Setting up the database schema
   - Configuring authentication

5. **Start development servers**
   ```bash
   npm run dev
   ```
   
   Or start individually:
   ```bash
   npm run dev:frontend   # Frontend on http://localhost:8080
   npm run dev:backend   # Backend on http://localhost:5000
   ```

## Available Scripts

### Root Level
- `npm run dev` - Start both frontend and backend
- `npm run build` - Build frontend for production
- `npm run install:all` - Install all dependencies

### Frontend (`frontend/`)
- `npm run dev` - Start Vite dev server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

### Backend (`backend/`)
- `npm start` - Start production server
- `npm run dev` - Start with nodemon (auto-reload)
- `npm test` - Run tests

## Environment Variables

### Backend Required Variables
- `SUPABASE_URL` - Your Supabase project URL
- `SUPABASE_ANON_KEY` - Supabase anonymous key
- `SUPABASE_SERVICE_KEY` - Supabase service role key
- `MASTER_ENCRYPTION_KEY` - Encryption key (min 32 chars)
- `JWT_SECRET` - JWT secret (min 32 chars)

See `backend/env.example` for all available configuration options.

## Documentation

- **`SUPABASE_SETUP.md`** - Complete Supabase setup guide
- **`LICENSE`** - Project license

## Deployment

### Docker
```bash
docker-compose up -d
```

### Kubernetes
See `k8s/staging/` for Kubernetes deployment configurations.

## Project Status

✅ Frontend/Backend separation complete  
✅ Supabase migration complete  
✅ PostgreSQL removed  
✅ Project structure cleaned

## License

See LICENSE file for details.

