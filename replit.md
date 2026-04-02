# AccidentWatch — Real-Time Accident Detection & Emergency Response

## Overview

Full-stack accident detection and emergency response system with:
- Real-time dashboard with live stats, incident tracking, and alert management
- OpenCV-based Python AI service for video motion detection
- OpenStreetMap integration (no API key needed) for nearby facilities
- Simulated alert system (SMS/call/system alerts logged to DB)
- PostgreSQL database with Drizzle ORM

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Frontend**: React + Vite + TailwindCSS v4 + shadcn/ui
- **Maps**: react-leaflet + OpenStreetMap (free, no API key)
- **Charts**: Recharts
- **AI Detection**: Python 3.11 + OpenCV + Flask
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts/
├── api-server/           # Express 5 API (incidents, cameras, alerts, facilities, dashboard)
├── dashboard/            # React+Vite frontend (dashboard, incidents, cameras, alerts, map)
└── detection-service/    # Python OpenCV accident detection service
lib/
├── api-spec/             # OpenAPI spec + Orval codegen config
├── api-client-react/     # Generated React Query hooks
├── api-zod/              # Generated Zod schemas
└── db/                   # Drizzle ORM schema + DB connection
```

## Database Tables

- `cameras` — camera sources (RTSP, YouTube, IP, demo)
- `incidents` — detected accidents with location, severity, status, timestamps
- `alerts` — sent alerts (sms/call/system) per incident
- `timeline_events` — incident lifecycle events (detected → notified → acknowledged → resolved)

## Key Features

- **Dashboard**: Live stats (active incidents, cameras, alerts), 7-day trend chart, recent incidents feed
- **Incidents page**: Filterable list with severity/status filters
- **Incident detail**: Status timeline stepper, send alerts, nearby hospitals/police (OpenStreetMap Overpass API), event log
- **Cameras**: Live YouTube feed embeds, RTSP placeholder, toggle active/offline, simulate accident detection
- **Alert Log**: Full history of SMS/call/system alerts by incident
- **Live Map**: OpenStreetMap with camera pins (blue) and active incident pins (red + circle), click for popups
- **AI Detection**: Python service using OpenCV MOG2 background subtractor — detects collision spikes and sudden stops, reports via API

## Workflows

- `artifacts/api-server: API Server` — Express backend
- `artifacts/dashboard: web` — React frontend (Vite dev server)
- `AI Detection Service` — Python OpenCV detection service (port 5001)

## Development Commands

```bash
# API codegen (after spec changes)
pnpm --filter @workspace/api-spec run codegen

# DB schema push
pnpm --filter @workspace/db run push

# API server dev
pnpm --filter @workspace/api-server run dev

# Dashboard dev
pnpm --filter @workspace/dashboard run dev

# Check detection service status
curl http://localhost:5001/status
```
