/**
 * 测试课程 API
 */

const http = require('http');

function testAPI(path) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 4000,
      path: path,
      method: 'GET'
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          resolve({ status: res.statusCode, data: data });
        }
      });
    });

    req.on('error', (e) => {
      reject(e);
    });

    req.end();
  });
}

async function runTests() {
  console.log('🧪 测试课程 API...\n');

  // Test 1: Get all courses
  try {
    console.log('1️⃣ 测试获取所有课程: GET /api/courses');
    const result = await testAPI('/api/courses');
    console.log(`   ✅ 状态: ${result.status}`);
    console.log(`   📦 课程数量: ${result.data.length}`);
    result.data.forEach(c => {
      console.log(`      - ${c.code}: ${c.name} (${c.teacher})`);
    });
  } catch (e) {
    console.log(`   ❌ 失败: ${e.message}`);
  }

  console.log('');

  // Test 2: Get course details
  const courseIds = ['c1', 'c2', 'c3'];
  for (const id of courseIds) {
    try {
      console.log(`2️⃣ 测试获取课程详情: GET /api/courses/${id}`);
      const result = await testAPI(`/api/courses/${id}`);
      console.log(`   ✅ 状态: ${result.status}`);
      console.log(`   📚 课程: ${result.data.name}`);
      console.log(`   👨‍🏫 教师: ${result.data.teacher}`);
      console.log(`   🎯 活动数: ${result.data.activities?.length || 0}`);
      if (result.data.activities) {
        result.data.activities.forEach(a => {
          console.log(`      - ${a.title} (${a.type}) - ${a.stats.submissions} 提交`);
        });
      }
    } catch (e) {
      console.log(`   ❌ 失败: ${e.message}`);
    }
    console.log('');
  }

  console.log('✅ 测试完成！');
}

runTests();
