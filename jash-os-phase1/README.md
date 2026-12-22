# JASH OS — Phase 1 Foundation

A mobile-first Next.js starter for the personal academic and life-management system.

## What's included
- Responsive dashboard and collapsible mobile navigation
- Dark/light theme toggle
- Sample daily task list with working completion checkboxes
- Add-task interaction (preview state only)
- Dashboard cards for study, academics and exams
- Navigation placeholders for the planned modules
- PWA manifest starter
- Supabase SQL foundation for profiles and user preferences with row-level security

## Important current limitations
This is a Phase 1 frontend foundation, not a deployed or production-ready application.
- Dashboard tasks are sample data held in browser memory; they reset on refresh.
- Authentication UI and live Supabase connection are not yet wired.
- Calendar, timers, academic records, cloud sync, offline caching and AI are future implementation work.
- The manifest is present, but service-worker/offline installation support still needs implementation.
- No user data is sent to a server by this starter.

## Run locally
Requires Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Connect Supabase
1. Create a Supabase project.
2. Open SQL Editor and run `supabase/schema.sql`.
3. Copy `.env.example` to `.env.local`.
4. Add your Supabase project URL and anon key.
5. Authentication and data access will be connected in the next implementation step.

Never put a Supabase service-role key in browser code or commit secrets.

## Deploy
Deploy the project to Vercel or another Next.js-compatible host. Configure the same environment variables in the hosting provider. Add your deployed URL to Supabase Auth's allowed redirect URLs when authentication is implemented.
