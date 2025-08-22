# 自动化交易系统 (Automated Trading System)

一个现代化的自动化交易平台，提供策略开发、回测、实时执行和监控功能。

## 🚀 功能特性

- **策略开发**: 可视化策略编辑器，支持多种技术指标
- **实时交易**: 自动化交易执行，支持多种交易所
- **风险管理**: 内置风险控制机制，保护资金安全
- **数据分析**: 实时行情数据，历史数据回测
- **直观界面**: 现代化Web界面，实时监控面板

## 🛠️ 技术栈

- **前端**: Next.js, React, Tailwind CSS, Chart.js
- **后端**: Node.js, Express, TypeScript
- **数据库**: SQLite/PostgreSQL + Prisma ORM
- **实时通信**: Socket.io
- **认证**: JWT

## 📦 快速开始

### 环境要求
- Node.js 18+
- npm 或 yarn

### 安装依赖
```bash
npm run install:all
```

### 开发模式
```bash
# 同时启动前后端开发服务器
npm run dev

# 或者分别启动
npm run dev:frontend  # 前端 (http://localhost:3000)
npm run dev:backend   # 后端 (http://localhost:3001)
```

### 生产构建
```bash
npm run build:frontend
npm run build:backend
npm start
```

## 📁 项目结构

```
automated-Trading/
├── frontend/         # Next.js 前端应用
├── server/          # Node.js 后端服务
├── shared/          # 共享类型定义
├── docs/           # 项目文档
└── package.json    # 根配置文件
```

## 📚 文档

- [架构设计](./ARCHITECTURE.md)
- [API文档](./docs/API.md)
- [开发指南](./docs/DEVELOPMENT.md)

## 🔒 安全提醒

**⚠️ 重要**: 本系统仅供学习和测试用途。在使用真实资金进行交易前，请确保：
- 充分测试所有策略
- 设置适当的风险控制
- 了解相关法律法规

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件