/**
 * 测试后端 API 是否正常工作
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
  console.log('🧪 开始测试后端 API...\n');

  // Test 1: Health check
  try {
    console.log('1️⃣ 测试健康检查: GET /api/health');
    const health = await testAPI('/api/health');
    console.log('   ✅ 状态:', health.status);
    console.log('   📦 数据:', JSON.stringify(health.data));
  } catch (e) {
    console.log('   ❌ 失败:', e.message);
  }

  console.log('');

  // Test 2: Get activities
  const activityIds = ['a1', 'a2', 'a3', 'a4', 'a5'];
  for (const id of activityIds) {
    try {
      console.log(`2️⃣ 测试获取活动: GET /api/activities/${id}`);
      const result = await testAPI(`/api/activities/${id}`);
      console.log(`   ✅ 状态: ${result.status}`);
      console.log(`   📦 活动: ${result.data.title} (${result.data.type})`);
      console.log(`   📊 提交: ${result.data.stats.submissions} 人次`);
    } catch (e) {
      console.log(`   ❌ 失败: ${e.message}`);
    }
    console.log('');
  }

  console.log('✅ 测试完成！');
}

runTests();
