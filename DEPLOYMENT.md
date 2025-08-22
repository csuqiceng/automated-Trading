# 自动化交易系统部署指南

## 系统要求

### 硬件要求
- **CPU**: 双核 2.0GHz 或更高
- **内存**: 最少 4GB RAM，推荐 8GB
- **存储**: 最少 10GB 可用空间
- **网络**: 稳定的互联网连接

### 软件要求
- **Node.js**: 版本 18.0 或更高
- **NPM**: 版本 8.0 或更高
- **Git**: 用于代码管理
- **PM2**: 生产环境进程管理（可选）

## 部署步骤

### 1. 环境准备

#### 开发环境
```bash
# 1. 克隆项目
git clone <repository-url>
cd automated-trading

# 2. 安装后端依赖
cd server
npm install

# 3. 安装前端依赖
cd ../frontend
npm install
```

#### 生产环境
```bash
# 1. 安装 PM2（进程管理器）
npm install -g pm2

# 2. 安装项目依赖
npm install --production

# 3. 构建前端应用
cd frontend
npm run build
```

### 2. 环境变量配置

创建 `.env` 文件：

#### 后端环境变量 (`server/.env`)
```env
# 服务器配置
NODE_ENV=production
PORT=3001
FRONTEND_URL=http://localhost:3000

# JWT配置
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d

# 数据库配置（如使用真实数据库）
DATABASE_URL="file:./dev.db"

# API密钥（如连接真实交易平台）
TRADING_API_KEY=your-trading-api-key
TRADING_API_SECRET=your-trading-api-secret

# 市场数据源
MARKET_DATA_PROVIDER=mock
MARKET_DATA_API_KEY=your-market-data-api-key

# 日志级别
LOG_LEVEL=info

# 风险管理
MAX_DAILY_LOSS=1000
MAX_POSITION_SIZE=10
DEFAULT_LEVERAGE=100
```

#### 前端环境变量 (`frontend/.env.local`)
```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
NEXT_PUBLIC_WS_URL=ws://localhost:3001
NEXT_PUBLIC_APP_NAME=自动化交易系统
NEXT_PUBLIC_APP_VERSION=1.0.0
```

### 3. 数据库设置

#### 使用 SQLite（默认）
```bash
cd server
npx prisma generate
npx prisma db push
```

#### 使用 PostgreSQL（生产推荐）
```bash
# 1. 安装 PostgreSQL
# 2. 创建数据库
createdb automated_trading

# 3. 更新 DATABASE_URL
DATABASE_URL="postgresql://username:password@localhost:5432/automated_trading"

# 4. 运行迁移
npx prisma migrate deploy
```

### 4. 启动服务

#### 开发模式
```bash
# 启动后端（终端1）
cd server
npm run dev

# 启动前端（终端2）
cd frontend
npm run dev
```

#### 生产模式
```bash
# 使用 PM2 启动后端
cd server
pm2 start ecosystem.config.js

# 构建并启动前端
cd frontend
npm run build
npm start

# 或使用 PM2 启动前端
pm2 start ecosystem.config.js --env production
```

## PM2 配置

创建 `ecosystem.config.js`：

```javascript
module.exports = {
  apps: [
    {
      name: 'trading-backend',
      script: './src/index.js',
      cwd: './server',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'development',
        PORT: 3001
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 3001
      },
      log_file: './logs/app.log',
      error_file: './logs/error.log',
      out_file: './logs/out.log',
      time: true
    },
    {
      name: 'trading-frontend',
      script: 'npm',
      args: 'start',
      cwd: './frontend',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'development',
        PORT: 3000
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 3000
      }
    }
  ]
};
```

## Docker 部署

### Dockerfile (后端)
```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

RUN npx prisma generate

EXPOSE 3001

CMD ["npm", "start"]
```

### Dockerfile (前端)
```dockerfile
FROM node:18-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:18-alpine AS runner
WORKDIR /app

COPY --from=builder /app/next.config.js ./
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json

EXPOSE 3000

CMD ["npm", "start"]
```

### docker-compose.yml
```yaml
version: '3.8'

services:
  backend:
    build: ./server
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=file:./data/production.db
    volumes:
      - ./data:/app/data
    restart: unless-stopped

  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
    depends_on:
      - backend
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
    depends_on:
      - frontend
      - backend
    restart: unless-stopped
```

## 监控和日志

### 日志配置
```javascript
// 使用 Winston 进行日志管理
const winston = require('winston');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});
```

### 健康检查
```javascript
// 添加健康检查端点
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    version: process.env.npm_package_version
  });
});
```

## 安全配置

### HTTPS 配置
```javascript
const https = require('https');
const fs = require('fs');

const options = {
  key: fs.readFileSync('path/to/private-key.pem'),
  cert: fs.readFileSync('path/to/certificate.pem')
};

https.createServer(options, app).listen(443, () => {
  console.log('HTTPS Server running on port 443');
});
```

### 防火墙设置
```bash
# 只允许必要端口
sudo ufw allow 22      # SSH
sudo ufw allow 80      # HTTP
sudo ufw allow 443     # HTTPS
sudo ufw enable
```

## 备份策略

### 数据库备份
```bash
# SQLite 备份
cp ./data/production.db ./backups/production_$(date +%Y%m%d_%H%M%S).db

# PostgreSQL 备份
pg_dump automated_trading > backup_$(date +%Y%m%d_%H%M%S).sql
```

### 自动备份脚本
```bash
#!/bin/bash
# backup.sh

BACKUP_DIR="/path/to/backups"
DATE=$(date +%Y%m%d_%H%M%S)

# 创建备份目录
mkdir -p $BACKUP_DIR

# 备份数据库
cp ./data/production.db $BACKUP_DIR/db_$DATE.db

# 备份配置文件
tar -czf $BACKUP_DIR/config_$DATE.tar.gz .env ecosystem.config.js

# 删除7天前的备份
find $BACKUP_DIR -name "*.db" -mtime +7 -delete
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete

echo "Backup completed: $DATE"
```

## 性能优化

### 前端优化
- 启用 Next.js 的图像优化
- 使用 CDN 分发静态资源
- 启用 gzip 压缩
- 实施缓存策略

### 后端优化
- 使用连接池
- 实施 API 速率限制
- 启用响应缓存
- 使用负载均衡

## 故障排除

### 常见问题
1. **端口被占用**: 使用 `netstat -tulpn | grep :3001` 检查端口
2. **依赖问题**: 删除 `node_modules` 重新安装
3. **数据库连接**: 检查 DATABASE_URL 配置
4. **WebSocket 连接**: 确保防火墙允许 WebSocket 连接

### 日志查看
```bash
# PM2 日志
pm2 logs trading-backend
pm2 logs trading-frontend

# 系统日志
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log
```

## 维护计划

### 定期维护任务
- [ ] 每日：检查系统日志和错误
- [ ] 每周：数据库备份验证
- [ ] 每月：系统性能分析
- [ ] 每季度：安全审计和依赖更新

### 更新流程
1. 在测试环境验证更新
2. 创建系统备份
3. 部署到生产环境
4. 验证功能正常
5. 监控系统稳定性

---

## 联系信息

如有部署问题，请联系技术支持团队。