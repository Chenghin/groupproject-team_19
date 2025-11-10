'use strict';
/**
 * 修正后的 index.js（Fastify + Socket.IO + multer 正确集成）
 * 替换你当前 backend/index.js 即可。
 */

const path = require('path');
const fs = require('fs');
const Fastify = require('fastify');
const cors = require('@fastify/cors');
const staticPlugin = require('@fastify/static');
const multer = require('multer');
const { parse } = require('csv-parse/sync');
const { v4: uuidv4 } = require('uuid');

// --- 简单 DB: better-sqlite3 或其他已在项目中安装的替代方案 ---
// 为了最小改动，假设你已安装 better-sqlite3 并且项目目录里有 data/
const Database = (() => {
  try {
    return require('better-sqlite3');
  } catch (e) {
    console.error('better-sqlite3 未安装或加载失败。请确保已 npm install better-sqlite3，或改用其它 DB 实现。');
    process.exit(1);
  }
})();

const dbFile = path.join(__dirname, 'data', 'hk_demo.db');
if (!fs.existsSync(path.join(__dirname, 'data'))) fs.mkdirSync(path.join(__dirname, 'data'));
const db = new Database(dbFile);

// 创建表（若不存在）
db.exec(`
CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY,
  code TEXT,
  title TEXT,
  type TEXT,
  options TEXT,
  payload TEXT,
  live INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  activity_id TEXT,
  user_name TEXT,
  school TEXT,
  student_id TEXT,
  payload TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
`);

// --- Fastify app ---
const app = Fastify({ logger: true });

// Register plugins first (before creating HTTP server)
app.register(cors, { origin: true });

// uploads 目录与静态文件
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
app.register(staticPlugin, { root: uploadDir, prefix: '/uploads/' });

// multer 实例（用于在路由内处理 multipart）
const upload = multer({ dest: uploadDir });

// Socket.IO setup - wait for Fastify to be ready
let io;
app.ready().then(() => {
  io = require('socket.io')(app.server, { 
    cors: { origin: '*' } 
  });

  io.on('connection', (socket) => {
    app.log.info('socket connected', socket.id);
    socket.on('join', ({ room }) => { socket.join(room); });
    socket.on('leave', ({ room }) => { socket.leave(room); });
    socket.on('disconnect', () => {});
  });
});

// helper: detect school by student id pattern
function detectSchool(id) {
  if (!id) return 'Unknown';
  id = id.toString().trim();
  if (/^U\d{7}$/.test(id)) return 'CUHK';
  if (/^P\d{6}$/.test(id)) return 'PolyU';
  if (/^A\d{7}$/.test(id)) return 'HKU';
  return 'Unknown';
}

// --- Routes ---

// Get all courses
app.get('/api/courses', async (request, reply) => {
  try {
    const courses = db.prepare('SELECT * FROM courses ORDER BY code').all();
    return reply.send(courses);
  } catch (err) {
    request.log.error(err);
    return reply.code(500).send({ error: 'fetch courses failed', detail: err.message });
  }
});

// Get course by id with activities
app.get('/api/courses/:id', async (request, reply) => {
  try {
    const id = request.params.id;
    const course = db.prepare('SELECT * FROM courses WHERE id=?').get(id);
    if (!course) return reply.code(404).send({ error: 'course not found' });
    
    // Get activities for this course
    const activities = db.prepare('SELECT * FROM activities WHERE course_id=?').all(id);
    
    // Add stats to each activity
    activities.forEach(act => {
      const subs = db.prepare('SELECT * FROM submissions WHERE activity_id=?').all(act.id);
      act.options = JSON.parse(act.options || '[]');
      const counts = {};
      act.options.forEach(o => counts[o] = 0);
      subs.forEach(s => {
        const payload = JSON.parse(s.payload || '{}');
        const opt = payload.option || payload.text || 'unknown';
        if (!(opt in counts)) counts[opt] = 0;
        counts[opt]++;
      });
      act.stats = { counts, submissions: subs.length };
    });
    
    course.activities = activities;
    return reply.send(course);
  } catch (err) {
    request.log.error(err);
    return reply.code(500).send({ error: 'fetch course failed', detail: err.message });
  }
});

// Create activity
app.post('/api/activities', async (request, reply) => {
  try {
    const body = request.body || {};
    const id = uuidv4().slice(0, 8);
    const code = Math.random().toString(36).slice(2, 7).toUpperCase();
    const options = Array.isArray(body.options)
      ? JSON.stringify(body.options)
      : JSON.stringify((body.options || '').toString().split(',').map(s => s.trim()).filter(Boolean));
    db.prepare('INSERT INTO activities (id, code, title, type, options) VALUES (?, ?, ?, ?, ?)').run(
      id, code, body.title || 'Untitled', body.type || 'POLL', options
    );
    const act = db.prepare('SELECT * FROM activities WHERE id=?').get(id);
    return reply.code(201).send(act);
  } catch (err) {
    request.log.error(err);
    return reply.code(500).send({ error: 'create activity failed', detail: err.message });
  }
});

// Get activity (with computed stats)
app.get('/api/activities/:id', async (request, reply) => {
  try {
    const id = request.params.id;
    const act = db.prepare('SELECT * FROM activities WHERE id=?').get(id);
    if (!act) return reply.code(404).send({ error: 'not found' });

    const subs = db.prepare('SELECT * FROM submissions WHERE activity_id=?').all(id);
    const options = JSON.parse(act.options || '[]');
    const counts = {};
    options.forEach(o => counts[o] = 0);
    const bySchool = {};
    subs.forEach(s => {
      const payload = JSON.parse(s.payload || '{}');
      const opt = payload.option || payload.text || 'unknown';
      if (!(opt in counts)) counts[opt] = 0;
      counts[opt]++;
      const sch = s.school || 'Unknown';
      bySchool[sch] = (bySchool[sch] || 0) + 1;
    });
    act.stats = { counts, bySchool, submissions: subs.length };
    act.options = JSON.parse(act.options || '[]');
    return reply.send(act);
  } catch (err) {
    request.log.error(err);
    return reply.code(500).send({ error: 'fetch activity failed', detail: err.message });
  }
});

// Start activity
app.post('/api/activities/:id/start', async (request, reply) => {
  const id = request.params.id;
  db.prepare('UPDATE activities SET live=1 WHERE id=?').run(id);
  const act = db.prepare('SELECT * FROM activities WHERE id=?').get(id);
  if(io) io.to(id).emit('activity:start', { id: act.id, title: act.title });
  return reply.send({ ok: true });
});

// Stop activity
app.post('/api/activities/:id/stop', async (request, reply) => {
  const id = request.params.id;
  db.prepare('UPDATE activities SET live=0 WHERE id=?').run(id);
  if(io) io.to(id).emit('activity:stop', { id });
  return reply.send({ ok: true });
});

// Submit answer
app.post('/api/activities/:id/submit', async (request, reply) => {
  try {
    const id = request.params.id;
    const body = request.body || {};
    const sid = uuidv4();
    const payload = JSON.stringify(body.payload || { option: body.option, text: body.text });
    const school = body.school || detectSchool(body.student_id);
    db.prepare('INSERT INTO submissions (id, activity_id, user_name, school, student_id, payload) VALUES (?, ?, ?, ?, ?, ?)')
      .run(sid, id, body.user_name || null, school, body.student_id || null, payload);
    const subs = db.prepare('SELECT * FROM submissions WHERE activity_id=?').all(id);
    if(io) io.to(id).emit('submission:update', { counts: subs.length });
    return reply.send({ ok: true, id: sid });
  } catch (err) {
    request.log.error(err);
    return reply.code(500).send({ error: 'submit failed', detail: err.message });
  }
});

// SSE stream for large-screen (all activities)
app.get('/api/activities/stream/all', async (request, reply) => {
  reply.raw.setHeader('Content-Type', 'text/event-stream');
  reply.raw.setHeader('Cache-Control', 'no-cache');
  const send = () => {
    const acts = db.prepare('SELECT * FROM activities').all().map(a => {
      const subs = db.prepare('SELECT * FROM submissions WHERE activity_id=?').all(a.id);
      return { id: a.id, code: a.code, title: a.title, stats: subs.length };
    });
    reply.raw.write('data: ' + JSON.stringify({ time: Date.now(), activities: acts }) + '\\n\\n');
  };
  const iv = setInterval(send, 1200);
  request.raw.on('close', () => { clearInterval(iv); });
});

// ---- CSV import route: 使用 multer 中间件但在路由内部以原生 req/res 调用 ----
app.post('/api/import/students', async (request, reply) => {
  try {
    // 执行 multer 单文件处理（fieldName: 'file'）
    await new Promise((resolve, reject) => {
      upload.single('file')(request.raw, reply.raw, (err) => {
        if (err) return reject(err);
        resolve();
      });
    });

    const file = request.raw.file;
    if (!file) return reply.code(400).send({ error: 'no file uploaded' });

    const raw = fs.readFileSync(file.path);
    const records = parse(raw, { columns: true, skip_empty_lines: true });
    const parsed = records.map(r => {
      const id = (r.student_id || r.id || '').toString().trim();
      const school = detectSchool(id);
      return { name: r.name || r.fullname || null, student_id: id, school };
    });

    return reply.send({ parsed });
  } catch (err) {
    request.log.error(err);
    return reply.code(500).send({ error: 'upload failed', detail: err.message || String(err) });
  }
});

// ---- AI transcribe stub route: 同样用 multer 在路由内处理上传 ----
app.post('/api/ai/transcribe', async (request, reply) => {
  try {
    await new Promise((resolve, reject) => {
      upload.single('audio')(request.raw, reply.raw, (err) => {
        if (err) return reject(err);
        resolve();
      });
    });

    const file = request.raw.file;
    if (!file) return reply.code(400).send({ error: 'no audio uploaded' });

    // demo stub: 若要接真实 ASR，请把 file.path 的音频放入 ASR 服务或队列处理
    return reply.send({
      text: '（示例轉寫）我想問關於第3題',
      text_en: '(Example) I want to ask about question 3.'
    });
  } catch (err) {
    request.log.error(err);
    return reply.code(500).send({ error: 'transcribe failed', detail: err.message || String(err) });
  }
});

// health
app.get('/api/health', async (request, reply) => {
  return reply.send({ ok: true, time: Date.now() });
});

// start server
const PORT = process.env.PORT || 4000;
app.listen({ port: PORT, host: '0.0.0.0' }, (err, address) => {
  if (err) {
    app.log.error(err);
    process.exit(1);
  }
  app.log.info(`Server listening on ${address}`);
});
