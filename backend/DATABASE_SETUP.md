# 数据库配置说明

## ✅ 配置完成

### 数据库信息
- **类型**: SQLite (better-sqlite3)
- **位置**: `backend/data/hk_demo.db`
- **状态**: ✅ 已创建并初始化

### 表结构

#### 1. activities 表（活动表）
```sql
CREATE TABLE activities (
  id TEXT PRIMARY KEY,           -- 活动ID
  code TEXT,                     -- 活动代码
  title TEXT,                    -- 活动标题
  type TEXT,                     -- 活动类型 (POLL/QUIZ/WORDCLOUD/SHORT_ANSWER/MINI_GAME)
  options TEXT,                  -- 选项 (JSON 字符串)
  payload TEXT,                  -- 额外数据
  live INTEGER DEFAULT 0,        -- 活动状态 (0=未开始, 1=进行中)
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### 2. submissions 表（提交记录表）
```sql
CREATE TABLE submissions (
  id TEXT PRIMARY KEY,           -- 提交ID
  activity_id TEXT,              -- 关联的活动ID
  user_name TEXT,                -- 用户姓名
  school TEXT,                   -- 学校 (CUHK/PolyU/HKU)
  student_id TEXT,               -- 学生ID
  payload TEXT,                  -- 提交内容 (JSON 字符串)
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 测试数据

已插入 **5个活动**（与前端 SAMPLE_ACTIVITIES 完全匹配）：

| ID | Code | 标题 | 类型 | 状态 | 提交数 |
|----|------|------|------|------|--------|
| a1 | POLL01 | 你最喜歡的程式語言 | POLL | 🟢 进行中 | 3 |
| a2 | QUIZ01 | 2+2等於多少？ | QUIZ | 🟢 进行中 | 2 |
| a3 | WC001 | 用一個詞描述今天的心情 | WORDCLOUD | 🟢 进行中 | 3 |
| a4 | SA001 | 你對這門課的期望是什麼？ | SHORT_ANSWER | 🟢 进行中 | 2 |
| a5 | GAME1 | 快速反應遊戲 | MINI_GAME | 🟢 进行中 | 1 |

已插入 **11条提交记录**，涵盖三所学校（CUHK/PolyU/HKU）的测试用户。

## 后端服务器

### 启动状态
✅ **后端已启动**
- **端口**: 4000
- **地址**: http://localhost:4000
- **日志**: Server listening on 4000

### API 端点

#### 活动相关
- `POST /api/activities` - 创建活动
- `GET /api/activities/:id` - 获取活动详情（含统计）
- `POST /api/activities/:id/start` - 开始活动
- `POST /api/activities/:id/stop` - 结束活动
- `POST /api/activities/:id/submit` - 提交答案

#### 其他
- `GET /api/health` - 健康检查
- `POST /api/import/students` - 导入学生CSV
- `POST /api/ai/transcribe` - AI 语音转文字
- `GET /api/activities/stream/all` - SSE 实时流

### Socket.IO 事件
- `join` - 加入房间
- `leave` - 离开房间
- `activity:start` - 活动开始广播
- `activity:stop` - 活动结束广播
- `submission:update` - 提交更新广播

## 学校识别规则

后端自动根据学生ID识别学校：
- `U#######` (7位数字) → **CUHK** (中文大学)
- `P######` (6位数字) → **PolyU** (理工大学)
- `A#######` (7位数字) → **HKU** (香港大学)
- 其他 → **Unknown**

## 使用说明

### 初始化数据库（重置数据）
```bash
cd backend
node init-db.js
```

### 启动后端服务器
```bash
cd backend
node index.js
```

### 测试 API
```bash
# 健康检查
curl http://localhost:4000/api/health

# 获取活动详情
curl http://localhost:4000/api/activities/a1

# 提交答案
curl -X POST http://localhost:4000/api/activities/a1/submit \
  -H "Content-Type: application/json" \
  -d '{"user_name":"测试用户","student_id":"U9999999","payload":{"option":"Python"}}'
```

## 与前端集成

### 前端配置
前端 `pages/student/join/index.js` 已配置为连接后端：
- **axios**: 用于 HTTP 请求（`/api/activities/:id`）
- **socket.io-client**: 用于实时通信

### 连接测试
1. 后端运行在 `http://localhost:4000` ✅
2. 前端运行在 `http://localhost:3000`
3. 访问 `http://localhost:3000/student/join` 即可测试

## 文件清单

### 后端文件
- ✅ `backend/index.js` - 主服务器文件（已存在）
- ✅ `backend/init-db.js` - 数据库初始化脚本（新建）
- ✅ `backend/data/hk_demo.db` - SQLite 数据库文件（自动生成）
- ✅ `backend/package.json` - 依赖配置（已存在）

### 前端文件
- ✅ `frontend/pages/student/join/index.js` - 学生参与页面（已修改）

## 注意事项

1. **端口占用**: 确保 4000 端口未被占用
2. **跨域配置**: 后端已启用 CORS (`origin: true`)
3. **数据持久化**: SQLite 数据保存在 `backend/data/hk_demo.db`
4. **重置数据**: 重新运行 `node init-db.js` 会清空并重新插入测试数据
5. **Socket.IO**: 前后端 Socket.IO 版本需匹配（当前都是 4.7.2）

## 验证清单

- ✅ 数据库创建成功
- ✅ 表结构正确
- ✅ 测试数据插入成功（5活动 + 11提交）
- ✅ 后端服务器启动成功（端口 4000）
- ✅ 依赖安装完成
- ✅ 与前端数据结构匹配

---

**状态**: 🟢 全部完成，可以开始测试！
