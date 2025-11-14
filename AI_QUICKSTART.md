# 🚀 AI 功能快速开始

## 📋 前置要求
- ✅ Node.js v18+ 已安装
- ✅ Backend 依赖已安装 (`npm install` 完成)
- ✅ 数据库已初始化 (`node init-db.js` 完成)

## ⚡ 3步开始使用

### 步骤 1: 配置 GitHub Token

编辑 `backend/.env` 文件：
```bash
GITHUB_TOKEN=你的token
```

> 获取 Token: https://github.com/settings/tokens
> 或使用 GitHub Models 提供的专用 token

### 步骤 2: 启动服务

```bash
# 终端 1 - 启动后端
cd backend
npm start

# 终端 2 - 启动前端  
cd frontend
npm run dev
```

### 步骤 3: 测试 AI 功能

**方式 1 - 网页测试:**
1. 打开 http://localhost:3000/teacher/dashboard
2. 点击紫色按钮 **"🪄 AI 创建"**
3. 输入课程材料并生成活动

**方式 2 - 脚本测试:**
```bash
cd backend
node test-ai.js
```

## 🎯 快速测试示例

### 测试 1: 生成投票活动
```bash
curl -X POST http://localhost:4000/api/ai/generate-activity \
  -H "Content-Type: application/json" \
  -d '{
    "source": "Python是一种简单易学的编程语言，适合初学者。JavaScript是Web开发的核心语言。",
    "type": "POLL",
    "courseContext": "编程入门"
  }'
```

### 测试 2: 分析答案
```bash
curl -X POST http://localhost:4000/api/ai/analyze-answers \
  -H "Content-Type: application/json" \
  -d '{"activityId": "a4"}'
```

## 📱 前端功能位置

| 功能 | 页面路径 |
|------|---------|
| AI 创建活动 | `/teacher/dashboard` → 点击 "AI 创建" 按钮 |
| AI 分析报告 | `/teacher/ai-analysis` |

## 🔧 常见问题

**Q: AI 服务不可用？**
- 检查 `.env` 中的 `GITHUB_TOKEN` 是否正确
- 确认网络连接正常

**Q: 数据库错误？**
- 运行 `node init-db.js` 初始化数据库
- 确保 `data/` 目录存在

**Q: 前端无法连接后端？**
- 确认后端运行在 `localhost:4000`
- 检查 CORS 配置

## 📚 详细文档

查看完整文档: [AI_INTEGRATION_GUIDE.md](./AI_INTEGRATION_GUIDE.md)

## ✨ 功能清单

- ✅ AI 生成 Poll 活动
- ✅ AI 生成 Quiz 活动  
- ✅ AI 生成 Short Answer 活动
- ✅ AI 生成 Word Cloud 活动
- ✅ 教师编辑 AI 输出
- ✅ AI 聚类学生答案
- ✅ AI 生成统计报告
- ✅ 支持文本和网页链接输入

---

**修改文件数**: 仅 3 个主要文件
**新增代码**: ~350 行
**集成方式**: 无侵入式，最小改动
