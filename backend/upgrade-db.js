/**
 * 数据库升级脚本 - 添加课程表
 * 将活动归属到课程中
 */

const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const dbFile = path.join(__dirname, 'data', 'hk_demo.db');
const db = new Database(dbFile);

console.log('📦 开始升级数据库结构...\n');

// 1. 创建课程表
console.log('1️⃣ 创建课程表 (courses)');
db.exec(`
CREATE TABLE IF NOT EXISTS courses (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  name_en TEXT,
  teacher TEXT NOT NULL,
  teacher_en TEXT,
  department TEXT,
  course_nature TEXT,
  course_type TEXT,
  credits INTEGER DEFAULT 3,
  semester TEXT,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
`);
console.log('✅ 课程表创建完成\n');

// 2. 为 activities 表添加 course_id 字段
console.log('2️⃣ 更新活动表，添加课程关联');
try {
  db.exec(`ALTER TABLE activities ADD COLUMN course_id TEXT`);
  console.log('✅ activities 表已添加 course_id 字段\n');
} catch (e) {
  if (e.message.includes('duplicate column name')) {
    console.log('⚠️  course_id 字段已存在，跳过\n');
  } else {
    throw e;
  }
}

// 3. 插入课程数据
console.log('3️⃣ 插入课程数据');

const courses = [
  {
    id: 'c1',
    code: 'COMP5241',
    name: '互動系統設計',
    name_en: 'Interactive System Design',
    teacher: '張教授',
    teacher_en: 'Prof. Zhang',
    department: '計算機科學系',
    course_nature: '必修',
    course_type: '理論+實踐',
    credits: 3,
    semester: '2024-25 Sem 1',
    description: '本課程涵蓋互動系統的設計原理、用戶體驗設計、原型開發和評估方法。學生將學習如何設計和實現現代互動應用程序。'
  },
  {
    id: 'c2',
    code: 'COMP5348',
    name: '數據分析與可視化',
    name_en: 'Data Analysis and Visualization',
    teacher: '李博士',
    teacher_en: 'Dr. Li',
    department: '計算機科學系',
    course_nature: '選修',
    course_type: '實踐為主',
    credits: 3,
    semester: '2024-25 Sem 1',
    description: '深入學習數據分析技術、統計方法和可視化工具。使用Python和現代可視化庫創建有洞察力的數據展示。'
  },
  {
    id: 'c3',
    code: 'COMP5423',
    name: '人工智能基礎',
    name_en: 'Fundamentals of Artificial Intelligence',
    teacher: '王教授',
    teacher_en: 'Prof. Wang',
    department: '計算機科學系',
    course_nature: '必修',
    course_type: '理論+實踐',
    credits: 4,
    semester: '2024-25 Sem 1',
    description: '介紹人工智能的核心概念，包括搜索算法、機器學習、神經網絡和自然語言處理。'
  },
  {
    id: 'c4',
    code: 'COMP5567',
    name: '移動應用開發',
    name_en: 'Mobile Application Development',
    teacher: '陳博士',
    teacher_en: 'Dr. Chen',
    department: '計算機科學系',
    course_nature: '選修',
    course_type: '項目導向',
    credits: 3,
    semester: '2024-25 Sem 1',
    description: '學習iOS和Android平台的移動應用開發，包括UI設計、數據存儲、網絡通信和應用發布。'
  },
  {
    id: 'c5',
    code: 'COMP5789',
    name: '雲計算與分布式系統',
    name_en: 'Cloud Computing and Distributed Systems',
    teacher: '劉教授',
    teacher_en: 'Prof. Liu',
    department: '計算機科學系',
    course_nature: '選修',
    course_type: '理論+實踐',
    credits: 3,
    semester: '2024-25 Sem 1',
    description: '探索雲計算架構、虛擬化技術、容器化部署和分布式系統設計模式。'
  }
];

const insertCourse = db.prepare(`
  INSERT INTO courses (id, code, name, name_en, teacher, teacher_en, department, 
                       course_nature, course_type, credits, semester, description)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

// 清空旧数据
db.prepare('DELETE FROM courses').run();

courses.forEach(c => {
  insertCourse.run(
    c.id, c.code, c.name, c.name_en, c.teacher, c.teacher_en,
    c.department, c.course_nature, c.course_type, c.credits, c.semester, c.description
  );
  console.log(`✅ ${c.code} - ${c.name}`);
});

console.log('\n4️⃣ 更新活动，关联到课程');

// 将现有活动分配到不同课程
const activityCourseMapping = {
  'a1': 'c1',  // 投票 -> 互動系統設計
  'a2': 'c1',  // 测验 -> 互動系統設計
  'a3': 'c2',  // 字云 -> 數據分析與可視化
  'a4': 'c3',  // 短答 -> 人工智能基礎
  'a5': 'c4'   // 游戏 -> 移動應用開發
};

const updateActivity = db.prepare('UPDATE activities SET course_id = ? WHERE id = ?');

for (const [actId, courseId] of Object.entries(activityCourseMapping)) {
  updateActivity.run(courseId, actId);
  const act = db.prepare('SELECT title FROM activities WHERE id = ?').get(actId);
  const course = db.prepare('SELECT name FROM courses WHERE id = ?').get(courseId);
  if (act && course) {
    console.log(`✅ ${act.title} -> ${course.name}`);
  }
}

// 5. 为云计算课程添加额外活动
console.log('\n5️⃣ 为其他课程创建示例活动');

const newActivities = [
  {
    id: 'a6',
    code: 'CLOUD1',
    title: '最常用的雲平台',
    type: 'POLL',
    options: JSON.stringify(['AWS', 'Azure', 'Google Cloud', 'Alibaba Cloud']),
    course_id: 'c5',
    live: 1
  },
  {
    id: 'a7',
    code: 'AI_Q1',
    title: 'AI Quiz: 機器學習類型',
    type: 'QUIZ',
    options: JSON.stringify(['監督學習', '無監督學習', '強化學習', '以上皆是']),
    course_id: 'c3',
    live: 1
  }
];

const insertActivity = db.prepare(`
  INSERT OR REPLACE INTO activities (id, code, title, type, options, course_id, live)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

newActivities.forEach(a => {
  insertActivity.run(a.id, a.code, a.title, a.type, a.options, a.course_id, a.live);
  console.log(`✅ 创建活动: ${a.title}`);
});

// 6. 验证结果
console.log('\n📊 数据统计:');
const courseCount = db.prepare('SELECT COUNT(*) as count FROM courses').get();
const activityCount = db.prepare('SELECT COUNT(*) as count FROM activities').get();
const linkedCount = db.prepare('SELECT COUNT(*) as count FROM activities WHERE course_id IS NOT NULL').get();

console.log(`  课程数量: ${courseCount.count}`);
console.log(`  活动数量: ${activityCount.count}`);
console.log(`  已关联活动: ${linkedCount.count}`);

console.log('\n📋 课程与活动分布:');
const distribution = db.prepare(`
  SELECT c.code, c.name, COUNT(a.id) as activity_count
  FROM courses c
  LEFT JOIN activities a ON c.id = a.course_id
  GROUP BY c.id
  ORDER BY c.code
`).all();

distribution.forEach(d => {
  console.log(`  ${d.code} - ${d.name}: ${d.activity_count} 个活动`);
});

db.close();
console.log('\n✅ 数据库升级完成！');
