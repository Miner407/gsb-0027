# 图书馆座位预约模拟系统

一个基于 React + Express + SQLite 的图书馆座位预约管理系统，支持座位预约、签到签退、黑名单限制、管理员管理等完整功能。

## 项目用途

本系统用于模拟图书馆座位预约场景，提供以下核心功能：

- **用户端**：座位浏览与预约、签到签退、预约记录管理、取消预约
- **管理端**：预约记录多维度筛选、手动标记过期预约、数据统计
- **规则引擎**：黑名单限制（单日2次超时失效后禁止预约）、重复预约拦截、签到时间窗口校验

## 快速开始

### 环境要求

- Node.js >= 18.0.0
- npm >= 9.0.0

### 安装依赖

```bash
npm install
```

### 启动开发环境

```bash
npm run dev
```

该命令会同时启动：
- 前端开发服务器 (Vite)：http://localhost:5173
- 后端 API 服务器 (Express)：http://localhost:3001

### 单独启动服务

```bash
# 仅启动前端
npm run client:dev

# 仅启动后端
npm run server:dev
```

### 生产构建

```bash
npm run build
```

构建产物将输出到 `dist/` 目录。

### 预览构建结果

```bash
npm run preview
```

## 代码质量检查

### 类型检查

```bash
npm run check
```

运行 TypeScript 类型检查，不生成编译产物。

### 代码规范检查

```bash
npm run lint
```

运行 ESLint 检查代码规范。

## 数据库

### 数据库文件位置

```
data/library.db
```

系统使用 sql.js (SQLite WebAssembly 版本) 作为嵌入式数据库，首次启动时会自动初始化数据库并创建以下表：

- `floors` - 楼层表
- `areas` - 区域表
- `seats` - 座位表
- `time_slots` - 时间段表
- `users` - 用户表
- `reservations` - 预约表

### 初始数据

系统启动时会自动初始化：
- 3个楼层（1楼、2楼、3楼）
- 6个区域（静修室、研讨室、阅览室、电子阅览室、自习室、期刊室）
- 198个座位
- 7个时间段（08:00-22:00，每2小时一段）

## 登录方式

本系统采用用户名直接登录方式，无需密码。

### 示例账号

| 用户名 | 角色 | 说明 |
|--------|------|------|
| `admin` | 管理员 | 可访问管理员页面，管理所有预约 |
| `user1` | 普通用户 | 普通预约用户 |
| `user2` | 普通用户 | 普通预约用户 |
| 任意输入 | 普通用户 | 输入任意用户名即可自动注册并登录 |

> **注意**：用户名为 `admin` 的账号拥有管理员权限，可访问 `/admin` 管理页面。

## 核心接口验证步骤

### 1. 健康检查

```bash
curl http://localhost:3001/api/health
```

预期响应：
```json
{
  "success": true,
  "message": "ok"
}
```

### 2. 用户登录

```bash
curl -X POST http://localhost:3001/api/users/login \
  -H "Content-Type: application/json" \
  -d '{"username": "testuser"}'
```

### 3. 获取楼层和区域信息

```bash
curl http://localhost:3001/api/floors
```

### 4. 获取时间段列表

```bash
curl http://localhost:3001/api/time-slots
```

### 5. 获取座位状态

```bash
curl "http://localhost:3001/api/seats?areaId=1&date=2024-01-15&timeSlotId=1"
```

### 6. 创建预约

```bash
curl -X POST http://localhost:3001/api/reservations \
  -H "Content-Type: application/json" \
  -d '{"userId": 1, "seatId": 1, "timeSlotId": 1, "date": "2024-01-15"}'
```

### 7. 获取用户预约列表

```bash
curl "http://localhost:3001/api/reservations?userId=1"
```

### 8. 签到

```bash
curl -X PUT http://localhost:3001/api/reservations/1/checkin
```

### 9. 签退

```bash
curl -X PUT http://localhost:3001/api/reservations/1/checkout
```

### 10. 取消预约

```bash
curl -X PUT http://localhost:3001/api/reservations/1/cancel
```

### 11. 管理员 - 获取所有预约（支持筛选）

```bash
curl "http://localhost:3001/api/admin/reservations?date=2024-01-15&status=pending"
```

### 12. 管理员 - 手动标记过期

```bash
curl -X PUT http://localhost:3001/api/admin/reservations/1/expire
```

## 预约状态说明

| 状态 | 说明 | 颜色标识 |
|------|------|----------|
| 空闲 (available) | 座位可预约 | 绿色 |
| 已预约 (pending) | 已预约待签到 | 蓝色 |
| 使用中 (active) | 已签到正在使用 | 橙色 |
| 已失效 (expired) | 超时未签到被标记失效 | 红色 |
| 已取消 (cancelled) | 用户主动取消 | 灰色 |

## 预约规则

1. **签到时间窗口**：开课前15分钟至开课后15分钟内可签到
2. **超时失效**：开课后15分钟未签到自动标记为失效
3. **黑名单规则**：同一用户单日累计2次超时失效后，当日无法继续预约
4. **重复预约拦截**：同一用户同一时间段只能有一个有效预约
5. **座位占用检查**：同一座位同一时间段只能被一人预约
6. **取消释放**：取消预约后座位立即恢复可预约状态

## 管理员功能

管理员访问路径：`/admin`

功能包括：
- 按日期筛选预约记录
- 按楼层筛选预约记录
- 按区域筛选预约记录
- 按状态筛选预约记录
- 按用户名筛选预约记录
- 手动标记预约为过期状态
- 查看预约详情（签到时间、签退时间等）

## 项目结构

```
gsb-0027/
├── api/                     # 后端 API
│   ├── routes/             # 路由定义
│   │   ├── auth.ts         # 认证路由（待实现）
│   │   ├── floors.ts       # 楼层路由
│   │   ├── reservations.ts # 预约路由
│   │   ├── seats.ts        # 座位路由
│   │   ├── timeslots.ts    # 时间段路由
│   │   └── users.ts        # 用户路由
│   ├── app.ts              # Express 应用配置
│   ├── db.ts               # 数据库操作封装
│   ├── index.ts            # 服务入口
│   └── server.ts           # 服务器配置
├── data/                   # 数据库文件
│   └── library.db          # SQLite 数据库
├── public/                 # 静态资源
├── src/                    # 前端源码
│   ├── components/         # 组件
│   ├── hooks/              # 自定义 Hooks
│   ├── lib/                # 工具函数
│   ├── pages/              # 页面组件
│   ├── store/              # 状态管理 (Zustand)
│   ├── App.tsx             # 应用根组件
│   ├── main.tsx            # 入口文件
│   └── index.css           # 全局样式
├── .gitignore              # Git 忽略配置
├── package.json            # 项目依赖
├── tsconfig.json           # TypeScript 配置
├── vite.config.ts          # Vite 配置
└── tailwind.config.js      # Tailwind CSS 配置
```

## 已知限制

1. **权限控制**：当前仅通过用户名 `admin` 简单识别管理员，未实现真正的角色权限体系
2. **数据持久化**：数据库文件存储在本地 `data/` 目录，多实例部署时需考虑数据同步
3. **认证机制**：未实现 Token 认证，当前仅基于用户 ID 进行简单识别
4. **并发控制**：高并发场景下座位预约可能存在竞态条件
5. **通知功能**：预约到期提醒、失效通知等功能尚未实现
6. **历史数据清理**：无自动清理过期预约数据的机制
7. **移动端适配**：当前主要针对桌面端优化，移动端体验有待提升
8. **密码安全**：用户登录无需密码，仅适用于演示和内部使用场景

## 技术栈

- **前端**：React 18 + TypeScript + Vite + Tailwind CSS + Zustand
- **后端**：Express + TypeScript + sql.js (SQLite)
- **路由**：React Router v7
- **图标**：Lucide React
- **工具库**：clsx, tailwind-merge
