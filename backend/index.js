'use strict';
/**
 * 修正后的 index.js（Fastify + Socket.IO + multer 正确集成 + GenAI）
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
const axios = require('axios');

// Load environment variables
require('dotenv').config();

// OpenAI SDK (compatible with GitHub Models API)
const { OpenAI } = require('openai');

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

// --- AI Helper Function ---
const client = new OpenAI({
  baseURL: 'https://models.github.ai/inference',
  apiKey: process.env.GITHUB_TOKEN || ''
});

async function callLLM(messages, temperature = 1.0, topP = 1.0) {
  try {
    const response = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages,
      temperature,
      top_p: topP
    });
    return response.choices[0].message.content;
  } catch (error) {
    console.error('LLM调用失败:', error.message);
    throw new Error('AI服务暂时不可用');
  }
}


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

// Get all activities (不依赖 courses 表)
app.get('/api/activities', async (request, reply) => {
  try {
    const activities = db.prepare('SELECT * FROM activities ORDER BY created_at DESC').all();
    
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
    
    return reply.send(activities);
  } catch (err) {
    request.log.error(err);
    return reply.code(500).send({ error: 'fetch activities failed', detail: err.message });
  }
});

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
    
    // Get all activities (simplified - show all activities)
    const activities = db.prepare('SELECT * FROM activities').all();
    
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
    
    // Try to insert with course_id if column exists, otherwise without it
    try {
      const courseId = body.course_id || 'c1';
      db.prepare('INSERT INTO activities (id, code, title, type, options, course_id) VALUES (?, ?, ?, ?, ?, ?)').run(
        id, code, body.title || 'Untitled', body.type || 'POLL', options, courseId
      );
    } catch (e) {
      // Fallback: if course_id column doesn't exist
      db.prepare('INSERT INTO activities (id, code, title, type, options) VALUES (?, ?, ?, ?, ?)').run(
        id, code, body.title || 'Untitled', body.type || 'POLL', options
      );
    }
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

// ===== GenAI 功能 API =====

// 0. 通用 AI 聊天接口（用于 AI Playground）
app.post('/api/ai/chat', async (request, reply) => {
  try {
    const { messages, temperature = 1.0, topP = 1.0 } = request.body;
    
    if (!messages || !Array.isArray(messages)) {
      return reply.code(400).send({ error: '缺少 messages 参数' });
    }
    
    // 转换消息格式
    const formattedMessages = messages.map(m => ({
      role: m.role,
      content: m.content || m.text || ''
    }));
    
    const aiReply = await callLLM(formattedMessages, temperature, topP);
    
    return reply.send({ 
      success: true, 
      reply: aiReply 
    });
  } catch (err) {
    request.log.error(err);
    return reply.code(500).send({ error: 'AI聊天失败', detail: err.message });
  }
});

// 1. AI 生成活动内容（基于文本或网页链接）
app.post('/api/ai/generate-activity', async (request, reply) => {
  try {
    const { source, type, courseContext } = request.body;
    if (!source) return reply.code(400).send({ error: '请提供文本或网页链接' });

    let content = source;
    
    // 如果是网页链接，抓取内容
    if (source.startsWith('http://') || source.startsWith('https://')) {
      try {
        const response = await axios.get(source, { timeout: 10000 });
        content = response.data.substring(0, 5000); // 限制长度
      } catch (e) {
        return reply.code(400).send({ error: '无法访问该网页' });
      }
    }

    const activityType = type || 'POLL';
    const prompt = `你是一位资深教师助手。基于以下课程材料，为${activityType}类型的课堂活动生成内容。

课程背景：${courseContext || '无'}

材料内容：
${content.substring(0, 3000)}

请生成：
1. 活动标题（简洁、吸引人）
2. ${activityType === 'POLL' ? '4个投票选项' : activityType === 'QUIZ' ? '一道选择题，包含4个选项和正确答案' : activityType === 'SHORT_ANSWER' ? '一个开放式问题' : '活动描述'}

以JSON格式返回：
{
  "title": "活动标题",
  "options": ["选项1", "选项2", "选项3", "选项4"],
  "correctAnswer": "正确答案索引(仅Quiz需要)",
  "description": "活动说明"
}`;

    const aiResponse = await callLLM([
      { role: 'system', content: '你是一位专业的教育内容生成助手，善于创建互动性强的课堂活动。' },
      { role: 'user', content: prompt }
    ], 0.7);

    // 解析AI返回的JSON
    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    const generated = jsonMatch ? JSON.parse(jsonMatch[0]) : { title: '生成失败', options: [] };

    return reply.send({ 
      success: true, 
      generated,
      rawResponse: aiResponse 
    });
  } catch (err) {
    request.log.error(err);
    return reply.code(500).send({ error: 'AI生成失败', detail: err.message });
  }
});

// 2. AI 分析学生答案（聚类相似答案）
app.post('/api/ai/analyze-answers', async (request, reply) => {
  try {
    const { activityId } = request.body;
    if (!activityId) return reply.code(400).send({ error: '缺少活动ID' });

    const activity = db.prepare('SELECT * FROM activities WHERE id=?').get(activityId);
    if (!activity) return reply.code(404).send({ error: '活动不存在' });

    const submissions = db.prepare('SELECT * FROM submissions WHERE activity_id=?').all(activityId);
    if (submissions.length === 0) {
      return reply.send({ clusters: [], summary: '暂无提交数据' });
    }

    // 提取答案文本
    const answers = submissions.map(s => {
      const payload = JSON.parse(s.payload || '{}');
      return payload.text || payload.option || '';
    }).filter(Boolean);

    const prompt = `分析以下学生答案，将相似答案聚类，并生成统计报告。

问题：${activity.title}
学生答案（共${answers.length}条）：
${answers.map((a, i) => `${i + 1}. ${a}`).join('\n')}

请完成：
1. 将相似答案归为3-5个主题类别
2. 统计每个类别的答案数量
3. 生成简短的分析总结

以JSON格式返回：
{
  "clusters": [
    {"theme": "主题1", "count": 10, "examples": ["示例1", "示例2"]},
    {"theme": "主题2", "count": 5, "examples": ["示例3"]}
  ],
  "summary": "整体分析总结",
  "insights": ["洞察1", "洞察2"]
}`;

    const aiResponse = await callLLM([
      { role: 'system', content: '你是一位数据分析专家，善于从学生答案中提取主题和洞察。' },
      { role: 'user', content: prompt }
    ], 0.5);

    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    const analysis = jsonMatch ? JSON.parse(jsonMatch[0]) : { clusters: [], summary: '分析失败' };

    return reply.send({ 
      success: true, 
      analysis,
      totalSubmissions: submissions.length 
    });
  } catch (err) {
    request.log.error(err);
    return reply.code(500).send({ error: 'AI分析失败', detail: err.message });
  }
});

// 3. AI 生成统计报告
app.post('/api/ai/generate-report', async (request, reply) => {
  try {
    const { activityId, language } = request.body;
    if (!activityId) return reply.code(400).send({ error: '缺少活动ID' });

    const activity = db.prepare('SELECT * FROM activities WHERE id=?').get(activityId);
    if (!activity) return reply.code(404).send({ error: '活动不存在' });

    const submissions = db.prepare('SELECT * FROM submissions WHERE activity_id=?').all(activityId);
    
    // 统计数据
    const bySchool = {};
    const options = JSON.parse(activity.options || '[]');
    const optionCounts = {};
    
    submissions.forEach(s => {
      bySchool[s.school] = (bySchool[s.school] || 0) + 1;
      const payload = JSON.parse(s.payload || '{}');
      const opt = payload.option || payload.text || 'unknown';
      optionCounts[opt] = (optionCounts[opt] || 0) + 1;
    });

    const lang = language === 'en' ? 'English' : '中文';
    const prompt = `生成一份专业的课堂活动统计报告（使用${lang}）。

活动信息：
- 标题：${activity.title}
- 类型：${activity.type}
- 总提交数：${submissions.length}

学校分布：
${Object.entries(bySchool).map(([school, count]) => `- ${school}: ${count}人`).join('\n')}

答案分布：
${Object.entries(optionCounts).map(([opt, count]) => `- ${opt}: ${count}次`).join('\n')}

请生成包含以下部分的报告：
1. 执行摘要
2. 参与度分析
3. 跨校比较
4. 关键发现
5. 建议改进措施

使用Markdown格式。`;

    const report = await callLLM([
      { role: 'system', content: `你是一位教育数据分析师，善于撰写清晰专业的报告。请使用${lang}。` },
      { role: 'user', content: prompt }
    ], 0.6);

    return reply.send({ 
      success: true, 
      report,
      stats: { totalSubmissions: submissions.length, bySchool, optionCounts }
    });
  } catch (err) {
    request.log.error(err);
    return reply.code(500).send({ error: '报告生成失败', detail: err.message });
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
