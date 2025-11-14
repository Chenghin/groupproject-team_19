# 项目启动指南

## ✅ 当前状态

- **后端服务：** ✅ 运行中 (http://localhost:4000)
- **前端服务：** ✅ 运行中 (http://localhost:3000)
- **数据库：** ✅ SQLite (backend/data/hk_demo.db)
- **AI 服务：** ✅ GitHub Models API (gpt-4o-mini)

---

## 🚀 启动项目

### 方法 1：手动启动（推荐用于调试）

```bash
# 终端 1 - 启动后端
cd backend
node index.js

# 终端 2 - 启动前端
cd frontend
npm run dev
```

### 方法 2：后台启动

```bash
# 启动后端（后台运行）
cd backend
nohup node index.js > backend.log 2>&1 &

# 启动前端（后台运行）
cd frontend
npm run dev > frontend.log 2>&1 &
```

### 检查服务状态

```bash
# 检查后端
curl http://localhost:4000/api/activities

# 检查前端
curl http://localhost:3000

# 查看后端日志
tail -f backend/backend.log

# 查看前端日志
tail -f frontend/frontend.log
```

---

## 🔧 Network Error 问题解决

### 问题：生成题目时出现 "Network Error"

**原因：** 后端服务未运行或前端无法连接到后端

**解决步骤：**

1. **检查后端是否运行：**
   ```bash
   curl http://localhost:4000/api/activities
   ```
   
   如果没有响应，启动后端：
   ```bash
   cd backend && node index.js
   ```

2. **检查前端是否运行：**
   ```bash
   curl http://localhost:3000
   ```
   
   如果没有响应，启动前端：
   ```bash
   cd frontend && npm run dev
   ```

3. **测试 AI API：**
   ```bash
   curl -X POST http://localhost:4000/api/ai/chat \
     -H "Content-Type: application/json" \
     -d '{"messages":[{"role":"user","content":"测试"}],"temperature":0.5}'
   ```
   
   预期输出：
   ```json
   {"success":true,"reply":"测试成功！..."}
   ```

4. **检查 GITHUB_TOKEN：**
   ```bash
   cd backend
   cat .env
   ```
   
   确保 `GITHUB_TOKEN` 存在且有效

---

## 📍 访问地址

### 前端页面

- **首页：** http://localhost:3000
- **教师后台：** http://localhost:3000/teacher/dashboard
- **AI Playground：** http://localhost:3000/ai/playground
- **学生加入：** http://localhost:3000/student/join
- **报告页面：** http://localhost:3000/reports

### 后端 API

- **活动列表：** http://localhost:4000/api/activities
- **课程列表：** http://localhost:4000/api/courses
- **AI 生成活动：** POST http://localhost:4000/api/ai/generate-activity
- **AI 分析答案：** POST http://localhost:4000/api/ai/analyze-answers
- **AI 生成报告：** POST http://localhost:4000/api/ai/generate-report
- **AI 聊天：** POST http://localhost:4000/api/ai/chat
- **AI 转录：** POST http://localhost:4000/api/ai/transcribe

---

## 🧪 测试 AI 功能

### 1. 测试 AI Playground

1. 访问：http://localhost:3000/ai/playground
2. 切换到 **Chat** 工具
3. 输入任意问题，点击 **Send**
4. 应该看到 AI 回复

### 2. 测试教师后台 AI 创建活动

1. 访问：http://localhost:3000/teacher/dashboard
2. 点击右上角 **"AI 创建"** 按钮
3. 选择活动类型（投票/测验/简答题/词云）
4. 粘贴课程材料或输入链接
5. 点击 **"生成活动内容"**
6. 编辑标题、选项、描述
7. 点击 **"确认创建"**

### 3. 测试 AI 分析答案

1. 在活动列表中找到有学生提交的活动
2. 点击右侧 **"分析"** 按钮
3. 查看聚类主题和统计

### 4. 测试 AI 生成报告

1. 在活动列表中找到任意活动
2. 点击右侧 **"报告"** 按钮
3. 查看完整报告

---

## 🐛 常见问题

### Q1: "Network Error" 错误

**A:** 检查后端是否运行：
```bash
ps aux | grep "node index.js" | grep -v grep
```

如果没有进程，重启后端：
```bash
cd backend && node index.js
```

### Q2: 端口被占用

**A:** 停止占用端口的进程：
```bash
# 后端端口 4000
lsof -ti:4000 | xargs kill -9

# 前端端口 3000
lsof -ti:3000 | xargs kill -9
```

### Q3: AI 调用失败

**A:** 检查 GITHUB_TOKEN：
1. 打开 `backend/.env`
2. 确认 `GITHUB_TOKEN` 存在
3. 测试 token：
   ```bash
   curl -X POST http://localhost:4000/api/ai/chat \
     -H "Content-Type: application/json" \
     -d '{"messages":[{"role":"user","content":"hi"}]}'
   ```

### Q4: 数据库错误

**A:** 检查数据库文件：
```bash
ls -lh backend/data/hk_demo.db
```

如果缺失，重新初始化：
```bash
cd backend
node init-db.js
```

---

## 📊 查看日志

### 后端日志
```bash
tail -f backend/backend.log
```

### 前端日志
```bash
tail -f frontend/frontend.log
```

### 实时查看所有日志
```bash
# 终端 1
cd backend && tail -f backend.log

# 终端 2
cd frontend && tail -f frontend.log
```

---

## 🛑 停止服务

### 停止后端
```bash
pkill -f "node index.js"
```

### 停止前端
```bash
pkill -f "next dev"
```

### 停止所有服务
```bash
pkill -f "node index.js"
pkill -f "next dev"
```

---

## 📝 开发建议

1. **开发时使用方法 1（手动启动）**：可以直接看到错误信息
2. **生产环境使用方法 2（后台启动）**：服务在后台稳定运行
3. **定期检查日志**：发现问题及时修复
4. **测试 AI 功能前**：确保后端正常运行

---

## ✅ 验证清单

启动项目后，检查以下项目：

- [ ] 后端运行：`curl http://localhost:4000/api/activities`
- [ ] 前端运行：访问 http://localhost:3000
- [ ] AI 聊天：测试 `/api/ai/chat`
- [ ] 教师后台：访问 http://localhost:3000/teacher/dashboard
- [ ] AI Playground：访问 http://localhost:3000/ai/playground
- [ ] AI 创建活动：点击 "AI 创建" 按钮
- [ ] AI 分析答案：点击活动的 "分析" 按钮
- [ ] AI 生成报告：点击活动的 "报告" 按钮

全部通过则项目启动成功！🎉
