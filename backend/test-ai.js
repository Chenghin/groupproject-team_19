#!/usr/bin/env node
/**
 * AI 功能测试脚本
 * 使用方法: node test-ai.js
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:4000';

// ANSI 颜色代码
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m'
};

function log(color, message) {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function testGenerateActivity() {
  log('blue', '\n🧪 测试 1: AI 生成活动内容');
  
  try {
    const response = await axios.post(`${BASE_URL}/api/ai/generate-activity`, {
      source: '机器学习是人工智能的核心技术之一。主要包括监督学习、无监督学习和强化学习三种类型。监督学习需要标注数据，无监督学习从未标注数据中发现模式，强化学习通过奖励机制学习最优策略。',
      type: 'POLL',
      courseContext: '人工智能基础'
    }, {
      timeout: 30000
    });
    
    if (response.data.success) {
      log('green', '✅ AI 生成成功！');
      console.log('生成的活动:', JSON.stringify(response.data.generated, null, 2));
      return true;
    } else {
      log('red', '❌ 生成失败');
      return false;
    }
  } catch (error) {
    log('red', `❌ 错误: ${error.response?.data?.error || error.message}`);
    if (error.message.includes('GITHUB_TOKEN')) {
      log('yellow', '💡 提示: 请在 backend/.env 文件中配置 GITHUB_TOKEN');
    }
    return false;
  }
}

async function testAnalyzeAnswers() {
  log('blue', '\n🧪 测试 2: AI 分析学生答案');
  
  try {
    const response = await axios.post(`${BASE_URL}/api/ai/analyze-answers`, {
      activityId: 'a4'  // 假设 a4 有提交数据
    }, {
      timeout: 30000
    });
    
    if (response.data.success) {
      log('green', '✅ AI 分析成功！');
      console.log('聚类结果:', JSON.stringify(response.data.analysis, null, 2));
      return true;
    } else {
      log('red', '❌ 分析失败');
      return false;
    }
  } catch (error) {
    log('red', `❌ 错误: ${error.response?.data?.error || error.message}`);
    return false;
  }
}

async function testGenerateReport() {
  log('blue', '\n🧪 测试 3: AI 生成统计报告');
  
  try {
    const response = await axios.post(`${BASE_URL}/api/ai/generate-report`, {
      activityId: 'a1',
      language: 'zh'
    }, {
      timeout: 30000
    });
    
    if (response.data.success) {
      log('green', '✅ 报告生成成功！');
      console.log('报告内容（前 500 字符）:');
      console.log(response.data.report.substring(0, 500) + '...');
      return true;
    } else {
      log('red', '❌ 报告生成失败');
      return false;
    }
  } catch (error) {
    log('red', `❌ 错误: ${error.response?.data?.error || error.message}`);
    return false;
  }
}

async function checkHealth() {
  log('blue', '\n🏥 检查后端服务状态');
  
  try {
    const response = await axios.get(`${BASE_URL}/api/health`);
    if (response.data.ok) {
      log('green', '✅ 后端服务正常运行');
      return true;
    }
  } catch (error) {
    log('red', '❌ 后端服务未启动');
    log('yellow', '💡 请先启动后端: cd backend && npm start');
    return false;
  }
}

async function runTests() {
  log('blue', '═══════════════════════════════════════');
  log('blue', '   AI 功能集成测试');
  log('blue', '═══════════════════════════════════════');
  
  // 检查服务状态
  const isHealthy = await checkHealth();
  if (!isHealthy) {
    process.exit(1);
  }
  
  // 运行测试
  const results = [];
  
  results.push(await testGenerateActivity());
  await new Promise(resolve => setTimeout(resolve, 2000)); // 等待 2 秒
  
  results.push(await testAnalyzeAnswers());
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  results.push(await testGenerateReport());
  
  // 总结
  log('blue', '\n═══════════════════════════════════════');
  const passed = results.filter(r => r).length;
  const total = results.length;
  
  if (passed === total) {
    log('green', `🎉 所有测试通过！(${passed}/${total})`);
  } else {
    log('yellow', `⚠️  部分测试失败 (${passed}/${total} 通过)`);
  }
  
  log('blue', '═══════════════════════════════════════\n');
}

// 运行测试
runTests().catch(error => {
  log('red', `严重错误: ${error.message}`);
  process.exit(1);
});
