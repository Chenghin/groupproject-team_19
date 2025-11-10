/**
 * 数据库初始化脚本
 * 插入与前端 SAMPLE_ACTIVITIES 匹配的测试数据
 */

const path = require('path');
const fs = require('fs');

// 加载 better-sqlite3
const Database = require('better-sqlite3');

// 数据库文件路径
const dbFile = path.join(__dirname, 'data', 'hk_demo.db');
if (!fs.existsSync(path.join(__dirname, 'data'))) {
  fs.mkdirSync(path.join(__dirname, 'data'));
}

const db = new Database(dbFile);

console.log('📦 开始初始化数据库...');

// 创建表结构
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

console.log('✅ 表结构创建完成');

// 清空旧数据（可选，如果想保留旧数据请注释掉）
db.prepare('DELETE FROM submissions').run();
db.prepare('DELETE FROM activities').run();
console.log('🗑️  清空旧数据');

// 插入与前端匹配的5个测试活动
const activities = [
  {
    id: 'a1',
    code: 'POLL01',
    title: '你最喜歡的程式語言',
    type: 'POLL',
    options: JSON.stringify(['Python', 'JavaScript', 'Java', 'C++']),
    live: 1
  },
  {
    id: 'a2',
    code: 'QUIZ01',
    title: '2+2等於多少？',
    type: 'QUIZ',
    options: JSON.stringify(['3', '4', '5', '22']),
    live: 1
  },
  {
    id: 'a3',
    code: 'WC001',
    title: '用一個詞描述今天的心情',
    type: 'WORDCLOUD',
    options: JSON.stringify([]),
    live: 1
  },
  {
    id: 'a4',
    code: 'SA001',
    title: '你對這門課的期望是什麼？',
    type: 'SHORT_ANSWER',
    options: JSON.stringify([]),
    live: 1
  },
  {
    id: 'a5',
    code: 'GAME1',
    title: '快速反應遊戲',
    type: 'MINI_GAME',
    options: JSON.stringify([]),
    live: 1
  }
];

const insertStmt = db.prepare(`
  INSERT INTO activities (id, code, title, type, options, live)
  VALUES (?, ?, ?, ?, ?, ?)
`);

activities.forEach(act => {
  insertStmt.run(act.id, act.code, act.title, act.type, act.options, act.live);
  console.log(`✅ 插入活动: ${act.id} - ${act.title} (${act.type})`);
});

// 插入一些测试提交数据
console.log('\n📝 插入测试提交数据...');

const submissions = [
  // Poll 投票
  { activity_id: 'a1', user_name: '张三', student_id: 'U1234567', payload: JSON.stringify({ option: 'Python' }) },
  { activity_id: 'a1', user_name: '李四', student_id: 'P123456', payload: JSON.stringify({ option: 'JavaScript' }) },
  { activity_id: 'a1', user_name: '王五', student_id: 'A1234567', payload: JSON.stringify({ option: 'Python' }) },
  
  // Quiz 测验
  { activity_id: 'a2', user_name: '赵六', student_id: 'U2345678', payload: JSON.stringify({ option: '4' }) },
  { activity_id: 'a2', user_name: '钱七', student_id: 'P234567', payload: JSON.stringify({ option: '4' }) },
  
  // Word Cloud
  { activity_id: 'a3', user_name: '孙八', student_id: 'A2345678', payload: JSON.stringify({ text: '开心' }) },
  { activity_id: 'a3', user_name: '周九', student_id: 'U3456789', payload: JSON.stringify({ text: '兴奋' }) },
  { activity_id: 'a3', user_name: '吴十', student_id: 'P345678', payload: JSON.stringify({ text: '期待' }) },
  
  // Short Answer
  { activity_id: 'a4', user_name: '郑十一', student_id: 'A3456789', payload: JSON.stringify({ text: '希望能学到实用的技能' }) },
  { activity_id: 'a4', user_name: '陈十二', student_id: 'U4567890', payload: JSON.stringify({ text: '期待与同学合作完成项目' }) },
  
  // Mini Game
  { activity_id: 'a5', user_name: '刘十三', student_id: 'P456789', payload: JSON.stringify({ action: 'join' }) },
];

// 检测学校
function detectSchool(id) {
  if (!id) return 'Unknown';
  id = id.toString().trim();
  if (/^U\d{7}$/.test(id)) return 'CUHK';
  if (/^P\d{6}$/.test(id)) return 'PolyU';
  if (/^A\d{7}$/.test(id)) return 'HKU';
  return 'Unknown';
}

const insertSubStmt = db.prepare(`
  INSERT INTO submissions (id, activity_id, user_name, school, student_id, payload)
  VALUES (?, ?, ?, ?, ?, ?)
`);

submissions.forEach((sub, idx) => {
  const id = `sub${idx + 1}`;
  const school = detectSchool(sub.student_id);
  insertSubStmt.run(id, sub.activity_id, sub.user_name, school, sub.student_id, sub.payload);
  console.log(`  ✅ ${sub.user_name} (${school}) -> ${sub.activity_id}`);
});

// 验证数据
console.log('\n📊 数据统计:');
const actCount = db.prepare('SELECT COUNT(*) as count FROM activities').get();
const subCount = db.prepare('SELECT COUNT(*) as count FROM submissions').get();
console.log(`  活动数量: ${actCount.count}`);
console.log(`  提交数量: ${subCount.count}`);

// 显示所有活动
console.log('\n📋 当前活动列表:');
const allActivities = db.prepare('SELECT id, code, title, type, live FROM activities').all();
allActivities.forEach(act => {
  const subs = db.prepare('SELECT COUNT(*) as count FROM submissions WHERE activity_id = ?').get(act.id);
  const status = act.live === 1 ? '🟢 進行中' : '⚪ 未開始';
  console.log(`  ${status} [${act.id}] ${act.title} (${act.type}) - ${subs.count} 提交`);
});

db.close();
console.log('\n✅ 数据库初始化完成！');
console.log('💡 现在可以启动后端服务器: node index.js');
