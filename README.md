
# HK-Class Demo (MVP) - Minimal Project Demo

This demo contains a minimal frontend (Next.js) and backend (Express + Socket.IO) to showcase core MVP flows:
- Create course, import students CSV (with simple HK school detection)
- Create an activity, start/end via Socket.IO
- Students submit answers, backend aggregates by school and broadcasts updates
- **AI-powered activity generation and answer analysis (GitHub Models API)**

## Contents
- backend/  -> Fastify + Socket.IO server. Run on port 4000.
- frontend/ -> Next.js frontend. Dev on port 3000.

## Quickstart (local)

Requirements: Node.js (v18+ recommended)

1. **Configure AI (Optional)**
```bash
cd backend
# Create .env file and add your GitHub Token
echo "GITHUB_TOKEN=your_token_here" > .env
```

2. **Initialize Database**
```bash
cd backend
node init-db.js
# This creates sample courses and activities
```

3. **Start backend**
```bash
cd backend
npm install
npm run start
# server runs on http://localhost:4000
```

4. **Start frontend**
```bash
cd frontend
npm install
npm run dev
# open http://localhost:3000
```

5. Demo flow
- On frontend (`/`) create a course and upload `sample_students.csv` (or your CSV)
- Click "Open room" to open the classroom page; you can open multiple browser tabs to simulate teacher/student
- Create activity -> Start -> Students submit -> Observe aggregation by school (real-time)
- **Use "AI 创建" button to generate activities from course materials**

## AI Features (New)

### 1. AI Activity Generation
- Endpoint: `POST /api/ai/generate-activity`
- Input: Course text or webpage URL
- Output: Auto-generated activity with title and options
- Usage: Click "AI 创建" button in teacher dashboard

### 2. AI Answer Analysis
- Endpoint: `POST /api/ai/analyze-answers`
- Function: Cluster similar student answers into themes
- Returns: Main themes, counts, and insights

### 3. AI Report Generation
- Endpoint: `POST /api/ai/generate-report`
- Function: Generate professional reports with stats
- Output: Markdown format report

**Note**: AI features require `GITHUB_TOKEN` in `backend/.env`

## Notes
- This demo uses **SQLite database**; stored in `backend/data/hk_demo.db`
- AI integration uses GitHub Models API (compatible with OpenAI SDK)
- CV/SSO integration and full localization are left as extensions.

## Files created by this package (overview)
- backend/index.js          -- main backend (Fastify + AI)
- backend/init-db.js        -- database initialization
- backend/.env              -- environment variables (needs GITHUB_TOKEN)
- frontend/pages/index.js   -- teacher UI
- frontend/pages/student/join/index.js -- student join page
- frontend/pages/teacher/dashboard.js  -- teacher dashboard with AI
- frontend/styles.css       -- basic styling
