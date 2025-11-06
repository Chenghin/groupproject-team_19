
# HK-Class Demo (MVP) - Minimal Project Demo

This demo contains a minimal frontend (Next.js) and backend (Express + Socket.IO) to showcase core MVP flows:
- Create course, import students CSV (with simple HK school detection)
- Create an activity, start/end via Socket.IO
- Students submit answers, backend aggregates by school and broadcasts updates
- Simple mocked AI endpoints for transcription and exercise generation (demo only)

## Contents
- backend/  -> Express + Socket.IO server. Run on port 4000.
- frontend/ -> Next.js frontend. Dev on port 3000.

## Quickstart (local)

Requirements: Node.js (v18+ recommended)

1. Start backend
```bash
cd backend
npm install
npm run start
# server runs on http://localhost:4000
```

2. Start frontend
```bash
cd frontend
npm install
npm run dev
# open http://localhost:3000
```

3. Demo flow
- On frontend (`/`) create a course and upload `sample_students.csv` (or your CSV)
- Click "Open room" to open the classroom page; you can open multiple browser tabs to simulate teacher/student
- Create activity -> Start -> Students submit -> Observe aggregation by school (real-time)

## Notes
- This demo uses **in-memory storage**; it's for demo only. For production, replace with Postgres + Redis.
- AI endpoints are mocked. Replace `/api/ai/*` with real AI/ASR provider for production (e.g., Whisper, cloud ASR).
- CV/SSO integration and full localization are left as extensions.

## Files created by this package (overview)
- backend/server.js         -- main backend
- backend/sample_students.csv
- frontend/pages/index.js   -- teacher UI
- frontend/pages/room.js    -- classroom & student UI
- frontend/pages/api/[...all].js -- proxy to backend in dev
- frontend/styles.css       -- basic styling

---
If you'd like, I can:
- Convert this into a Docker Compose that runs frontend+backend,
- Add a simple SQLite/Postgres migration script and sample DB seed,
- Implement real Cantonese transcription (ASR) integration (requires API key).

Enjoy — download the project zip below and run locally.
