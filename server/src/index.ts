import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';

// 导入路由
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import tradingRoutes from './routes/trading';
import strategyRoutes from './routes/strategies';
import marketRoutes from './routes/market';

// 导入中间件
import { errorHandler } from './middleware/errorHandler';
import { rateLimiter } from './middleware/rateLimiter';

dotenv.config();

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3001;

// 中间件配置
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true
}));
app.use(compression());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// 速率限制
app.use(rateLimiter);

// API 路由
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/trading', tradingRoutes);
app.use('/api/strategies', strategyRoutes);
app.use('/api/market', marketRoutes);

// 健康检查
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// WebSocket 连接处理
io.on('connection', (socket) => {
  console.log('用户连接:', socket.id);

  // 订阅实时行情
  socket.on('subscribe-market', (symbols) => {
    console.log(`用户 ${socket.id} 订阅行情:`, symbols);
    socket.join('market-data');
  });

  // 订阅交易更新
  socket.on('subscribe-trades', (userId) => {
    console.log(`用户 ${socket.id} 订阅交易更新:`, userId);
    socket.join(`user-${userId}`);
  });

  socket.on('disconnect', () => {
    console.log('用户断开连接:', socket.id);
  });
});

// 将 io 实例添加到 app 中，供其他模块使用
app.set('io', io);

// 错误处理中间件
app.use(errorHandler);

// 404 处理
app.use('*', (req, res) => {
  res.status(404).json({ message: '接口不存在' });
});

server.listen(PORT, () => {
  console.log(`🚀 服务器运行在端口 ${PORT}`);
  console.log(`📊 WebSocket 服务已启动`);
  console.log(`🌐 前端地址: ${process.env.FRONTEND_URL || "http://localhost:3000"}`);
});

export { io };