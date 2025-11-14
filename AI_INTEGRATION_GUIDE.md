# GenAI 集成功能使用指南

## 🎯 功能概述

本系统集成了 GitHub Models API (基于 GPT-4o-mini)，提供以下 AI 功能：

### ✨ 核心功能
1. **AI 创建活动内容** - 基于教师提供的课程文本或网页链接自动生成活动
2. **教师编辑确认** - 可编辑 AI 生成的内容后再创建活动
3. **AI 分析学生答案** - 自动聚类相似答案、识别主题
4. **生成统计报告** - 自动生成专业的课堂活动分析报告

---

## 📦 安装配置

### 1. 后端配置

#### 安装依赖（已完成）
```bash
cd backend
npm install
# 已自动安装: openai, dotenv, axios
```

#### 配置环境变量
在 `backend/` 目录下创建 `.env` 文件：

```bash
cp .env.example .env
```

编辑 `.env` 文件，填入你的 GitHub Token：
```env
GITHUB_TOKEN=你的github_token
```

> **获取 GitHub Token**: 
> 1. 访问 https://github.com/settings/tokens
> 2. 生成新的 Personal Access Token
> 3. 或使用 GitHub Models 提供的专用 token

### 2. 前端配置
前端无需额外配置，已集成到现有页面。

---

## 🚀 使用方法

### 1️⃣ AI 创建活动

#### 通过教师仪表盘
1. 访问 `http://localhost:3000/teacher/dashboard`
2. 点击顶部紫色的 **"🪄 AI 创建"** 按钮
3. 在弹窗中：
   - 选择活动类型（Poll/Quiz/Short Answer/Word Cloud）
   - 输入课程材料（文本或网页链接）
   - 点击 **"✨ 生成活动内容"**
4. AI 生成后，可编辑标题、选项等内容
5. 点击 **"确认创建活动"** 完成

#### API 调用示例
```javascript
// POST http://localhost:4000/api/ai/generate-activity
const response = await axios.post('http://localhost:4000/api/ai/generate-activity', {
  source: "机器学习包括监督学习、无监督学习和强化学习三种类型...",
  type: "POLL",  // POLL, QUIZ, SHORT_ANSWER, WORDCLOUD
  courseContext: "人工智能基础课程"
});

// 返回格式
{
  "success": true,
  "generated": {
    "title": "你认为哪种学习类型最重要？",
    "options": ["监督学习", "无监督学习", "强化学习", "都很重要"],
    "description": "基于课程材料的投票活动"
  }
}
```

#### 支持的输入类型
- ✅ 纯文本（课程讲义、教材内容）
- ✅ 网页链接（文章URL，自动抓取内容）

---

### 2️⃣ AI 分析学生答案

#### 通过分析页面
1. 访问 `http://localhost:3000/teacher/ai-analysis`
2. 输入活动 ID（如 `a4`）
3. 选择分析类型：
   - **答案聚类分析** - 将相似答案归类
   - **生成完整报告** - 生成详细统计报告
4. 点击 **"🌟 开始分析"**

#### API 调用示例

**聚类分析：**
```javascript
// POST http://localhost:4000/api/ai/analyze-answers
const response = await axios.post('http://localhost:4000/api/ai/analyze-answers', {
  activityId: "a4"
});

// 返回格式
{
  "success": true,
  "analysis": {
    "clusters": [
      {
        "theme": "希望学到实用技能",
        "count": 15,
        "examples": ["希望能学到实用的技能", "想掌握实际应用能力"]
      },
      {
        "theme": "期待团队合作",
        "count": 8,
        "examples": ["期待与同学合作", "想要小组项目经验"]
      }
    ],
    "summary": "学生主要关注实用性和协作机会",
    "insights": ["68%的学生强调实用技能", "32%期待团队合作经验"]
  },
  "totalSubmissions": 23
}
```

**生成报告：**
```javascript
// POST http://localhost:4000/api/ai/generate-report
const response = await axios.post('http://localhost:4000/api/ai/generate-report', {
  activityId: "a1",
  language: "zh"  // 或 "en"
});

// 返回 Markdown 格式的专业报告
{
  "success": true,
  "report": "# 活动统计报告\n\n## 执行摘要\n...",
  "stats": {
    "totalSubmissions": 45,
    "bySchool": { "CUHK": 20, "PolyU": 15, "HKU": 10 }
  }
}
```

---

## 🔌 API 端点汇总

| 端点 | 方法 | 功能 | 请求参数 |
|------|------|------|----------|
| `/api/ai/generate-activity` | POST | 生成活动内容 | `source`, `type`, `courseContext` |
| `/api/ai/analyze-answers` | POST | 聚类分析答案 | `activityId` |
| `/api/ai/generate-report` | POST | 生成统计报告 | `activityId`, `language` |

---

## 📊 数据流程

```
教师输入课程材料
        ↓
  [AI 生成活动内容]
        ↓
  教师编辑确认
        ↓
  创建活动 → 学生参与
        ↓
  [AI 分析答案]
        ↓
  聚类主题 + 生成报告
```

---

## 🎨 前端集成位置

### 修改的文件（仅3个）：

1. **backend/package.json**
   - 添加依赖: `openai`, `dotenv`, `axios`

2. **backend/index.js**
   - 添加 AI 辅助函数 `callLLM()`
   - 新增 3 个 API 端点（约 200 行代码）

3. **frontend/pages/teacher/dashboard.js**
   - 添加 AI 创建按钮
   - 集成弹窗 UI（约 150 行代码）

4. **frontend/pages/teacher/ai-analysis.js** (新建)
   - 独立的 AI 分析页面

---

## ⚡ 性能与限制

### 响应时间
- AI 生成活动: 3-8 秒
- 聚类分析: 5-10 秒（取决于答案数量）
- 生成报告: 8-15 秒

### API 限制
- GitHub Models 免费额度（请查看官方文档）
- 建议实现请求缓存和频率限制

### 数据限制
- 网页抓取: 限制 5000 字符
- AI 输入: 限制 3000 字符（可调整）

---

## 🔧 故障排除

### 问题1: AI 服务不可用
**错误信息**: `AI服务暂时不可用`

**解决方案**:
1. 检查 `.env` 文件中的 `GITHUB_TOKEN` 是否正确
2. 确认网络连接
3. 查看后端日志: `console.log` 输出

### 问题2: 无法访问网页
**错误信息**: `无法访问该网页`

**解决方案**:
1. 确认 URL 格式正确（需包含 `http://` 或 `https://`）
2. 检查目标网站是否允许爬取
3. 尝试直接粘贴网页文本

### 问题3: JSON 解析失败
AI 偶尔返回格式不规范，已添加正则提取逻辑。如仍失败：
1. 调整 temperature 参数（降低随机性）
2. 增强 prompt 提示

---

## 🌟 最佳实践

### 1. 编写高质量 Prompt
- 提供明确的课程背景
- 输入结构化的材料
- 指定活动目标

### 2. 编辑 AI 输出
- 始终检查生成的标题和选项
- 确保选项无歧义
- 调整语言风格

### 3. 分析结果解读
- 结合实际情况理解聚类
- 关注异常值和少数意见
- 定期导出报告存档

---

## 📈 未来扩展

### 可添加功能
- [ ] AI 生成测验题的正确答案标注
- [ ] 支持更多语言（粤语、英语）
- [ ] 实时 AI 辅助（流式输出）
- [ ] 答案情感分析
- [ ] AI 推荐下一步教学策略
- [ ] 集成本地 LLM（如 Llama）

### 本地 LLM 集成示例
```javascript
// 替换 callLLM 函数，使用本地模型
async function callLLM(messages) {
  const response = await fetch('http://localhost:11434/api/chat', {
    method: 'POST',
    body: JSON.stringify({
      model: 'llama2',
      messages
    })
  });
  return response.json();
}
```

---

## 📝 代码示例

### 前端调用 AI 生成
```javascript
import axios from 'axios';

async function generateActivityWithAI(text, type) {
  try {
    const res = await axios.post('http://localhost:4000/api/ai/generate-activity', {
      source: text,
      type: type,
      courseContext: '数据结构与算法'
    });
    
    return res.data.generated;
  } catch (error) {
    console.error('AI生成失败:', error);
    throw error;
  }
}
```

### 后端添加新 AI 功能
```javascript
// 在 backend/index.js 中添加新端点
app.post('/api/ai/custom-feature', async (request, reply) => {
  const { input } = request.body;
  
  const prompt = `你的自定义提示词: ${input}`;
  
  const result = await callLLM([
    { role: 'system', content: '系统提示' },
    { role: 'user', content: prompt }
  ]);
  
  return reply.send({ result });
});
```

---

## ✅ 检查清单

部署前确认：
- [ ] `.env` 文件已配置 `GITHUB_TOKEN`
- [ ] 后端依赖已安装 (`npm install`)
- [ ] 前端可访问 `localhost:4000`
- [ ] 测试 AI 生成活动功能
- [ ] 测试 AI 分析功能
- [ ] 查看错误日志

---

## 📞 技术支持

如遇到问题：
1. 查看后端日志: `backend/` 目录下的终端输出
2. 检查浏览器控制台 (F12)
3. 确认 API 响应状态码

---

**最后修改**: 2025-11-13
**版本**: v1.0
**集成方式**: 最小改动（3个文件修改）
