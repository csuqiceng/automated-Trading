const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const dotenv = require('dotenv');
const { createServer } = require('http');
const { Server } = require('socket.io');
const StrategyService = require('./services/strategyService');
const MarketDataService = require('./services/marketDataService');
const TradingService = require('./services/tradingService');

dotenv.config();

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// 初始化策略服务
const strategyService = new StrategyService();
strategyService.start();

// 初始化市场数据服务
const marketDataService = new MarketDataService();
marketDataService.start();

// 初始化交易服务
const tradingService = new TradingService();
tradingService.start();

// 连接各服务
// 市场数据 -> 策略服务
marketDataService.on('market:update', ({ symbol, data }) => {
  strategyService.updateMarketData(symbol, data);
  tradingService.updateMarketData(symbol, data);
});

// 策略信号 -> 交易服务
strategyService.engine.on('signal:generated', ({ signal, strategyId }) => {
  console.log(`📶 策略信号转交易: [${strategyId}]`, signal);
  
  // 转换策略信号为交易订单
  const orderRequest = {
    userId: 'demo_user', // 暂时使用演示用户
    accountId: 'demo_account',
    strategyId,
    symbol: signal.symbol,
    type: 'MARKET',
    side: signal.type,
    volume: signal.volume || 0.01
  };
  
  // 执行交易
  tradingService.createOrder(orderRequest);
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

// 路由配置
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);

// 用户账户API
app.get('/api/users/accounts', (req, res) => {
  const { authorization } = req.headers;
  
  if (!authorization) {
    return res.status(401).json({ success: false, message: '需要认证' });
  }
  
  // 解析token
  const token = authorization.replace('Bearer ', '');
  const jwt = require('jsonwebtoken');
  const secret = process.env.JWT_SECRET || 'your-super-secret-jwt-key';
  
  try {
    const decoded = jwt.verify(token, secret);
    const userId = decoded.userId;
    
    // 获取用户的账户信息
    const userAccount = {
      id: `account_${userId}`,
      userId: userId,
      accountType: 'DEMO',
      balance: 10000,
      equity: 10000,
      margin: 0,
      freeMargin: 10000,
      marginLevel: 0,
      currency: 'USD',
      leverage: 100,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    res.json({
      success: true,
      data: {
        accounts: [userAccount]
      }
    });
  } catch (error) {
    console.error('Token验证失败:', error);
    res.status(401).json({ success: false, message: '无效的认证令牌' });
  }
});

app.get('/api/users/profile', (req, res) => {
  const { authorization } = req.headers;
  
  if (!authorization) {
    return res.status(401).json({ success: false, message: '需要认证' });
  }
  
  const token = authorization.replace('Bearer ', '');
  const jwt = require('jsonwebtoken');
  const secret = process.env.JWT_SECRET || 'your-super-secret-jwt-key';
  
  try {
    const decoded = jwt.verify(token, secret);
    
    // 返回用户信息
    const user = {
      id: decoded.userId,
      email: 'user@example.com',
      username: '用户',
      firstName: '测试',
      lastName: '用户',
      createdAt: new Date().toISOString()
    };
    
    res.json({
      success: true,
      data: {
        user
      }
    });
  } catch (error) {
    console.error('Token验证失败:', error);
    res.status(401).json({ success: false, message: '无效的认证令牌' });
  }
});

// 简单的路由用于测试
app.get('/api/health', (req, res) => {
  res.status(200).json({ 
    status: 'ok', 
    message: '自动化交易系统后端服务运行正常',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// 交易管理API
app.post('/api/trading/orders', (req, res) => {
  const result = tradingService.createOrder(req.body);
  res.status(result.success ? 201 : 400).json(result);
});

app.get('/api/trading/orders', (req, res) => {
  const { authorization } = req.headers;
  const { status } = req.query;
  
  if (!authorization) {
    return res.status(401).json({ success: false, message: '需要认证' });
  }
  
  const token = authorization.replace('Bearer ', '');
  const jwt = require('jsonwebtoken');
  const secret = process.env.JWT_SECRET || 'your-super-secret-jwt-key';
  
  try {
    const decoded = jwt.verify(token, secret);
    const userId = decoded.userId;
    
    const result = tradingService.getUserOrders(userId, status);
    res.json(result);
  } catch (error) {
    console.error('Token验证失败:', error);
    res.status(401).json({ success: false, message: '无效的认证令牌' });
  }
});

app.delete('/api/trading/orders/:orderId', (req, res) => {
  const result = tradingService.cancelOrder(req.params.orderId);
  res.status(result.success ? 200 : 400).json(result);
});

app.get('/api/trading/positions', (req, res) => {
  const { userId, status } = req.query;
  if (!userId) {
    return res.status(400).json({ success: false, message: '需要userId参数' });
  }
  
  const result = tradingService.getUserPositions(userId, status);
  res.json(result);
});

app.delete('/api/trading/positions/:positionId', (req, res) => {
  const result = tradingService.closePosition(req.params.positionId, 'Manual');
  res.status(result.success ? 200 : 400).json(result);
});

app.put('/api/trading/positions/:positionId/sl-tp', (req, res) => {
  const { stopLoss, takeProfit } = req.body;
  const result = tradingService.setStopLossAndTakeProfit(req.params.positionId, stopLoss, takeProfit);
  res.status(result.success ? 200 : 400).json(result);
});

app.get('/api/trading/trades', (req, res) => {
  const { authorization } = req.headers;
  const { page, limit, symbol, status } = req.query;
  
  if (!authorization) {
    return res.status(401).json({ success: false, message: '需要认证' });
  }
  
  const token = authorization.replace('Bearer ', '');
  const jwt = require('jsonwebtoken');
  const secret = process.env.JWT_SECRET || 'your-super-secret-jwt-key';
  
  try {
    const decoded = jwt.verify(token, secret);
    const userId = decoded.userId;
    
    const result = tradingService.getUserTrades(userId, {
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 20,
      symbol,
      status
    });
    res.json(result);
  } catch (error) {
    console.error('Token验证失败:', error);
    res.status(401).json({ success: false, message: '无效的认证令牌' });
  }
});

app.get('/api/trading/statistics/:userId', (req, res) => {
  const result = tradingService.getTradingStatistics(req.params.userId);
  res.json(result);
});

app.get('/api/trading/risk/:userId', (req, res) => {
  const result = tradingService.getRiskExposure(req.params.userId);
  res.json(result);
});

app.get('/api/trading/orderbook', (req, res) => {
  const result = tradingService.getOrderBookSnapshot();
  res.json(result);
});

app.delete('/api/trading/positions/:userId/close-all', (req, res) => {
  const result = tradingService.closeAllPositions(req.params.userId, 'Manual Close All');
  res.json(result);
});

app.get('/api/trading-service/status', (req, res) => {
  const result = tradingService.getStatus();
  res.json(result);
});

// 设置演示账户
tradingService.setUserAccount({
  id: 'demo_account',
  userId: 'demo_user',
  accountType: 'DEMO',
  balance: 10000,
  equity: 10000,
  margin: 0,
  freeMargin: 10000,
  marginLevel: 0,
  currency: 'USD',
  leverage: 100,
  isActive: true
});

// 策略管理API
app.get('/api/strategies', (req, res) => {
  const result = strategyService.getStrategies();
  res.json(result);
});

app.get('/api/strategies/templates', (req, res) => {
  const result = strategyService.getStrategyTemplates();
  res.json(result);
});

app.post('/api/strategies', (req, res) => {
  const result = strategyService.createStrategy(req.body);
  res.status(result.success ? 201 : 400).json(result);
});

app.get('/api/strategies/:id', (req, res) => {
  const result = strategyService.getStrategy(req.params.id);
  res.status(result.success ? 200 : 404).json(result);
});

app.put('/api/strategies/:id/status', (req, res) => {
  const { status } = req.body;
  const result = strategyService.updateStrategyStatus(req.params.id, status);
  res.status(result.success ? 200 : 400).json(result);
});

app.delete('/api/strategies/:id', (req, res) => {
  const result = strategyService.deleteStrategy(req.params.id);
  res.status(result.success ? 200 : 400).json(result);
});

app.get('/api/strategies-service/status', (req, res) => {
  const result = strategyService.getStatus();
  res.json(result);
});

// 市场数据API
app.get('/api/market/quotes', (req, res) => {
  const { symbols } = req.query;
  
  let result;
  if (symbols) {
    const symbolList = symbols.split(',');
    result = marketDataService.getQuotes(symbolList);
  } else {
    result = marketDataService.getAllQuotes();
  }
  
  res.json({
    success: result.success,
    data: { quotes: result.data }
  });
});

app.get('/api/market/overview', (req, res) => {
  const result = marketDataService.getMarketOverview();
  res.json({
    success: result.success,
    data: { overview: result.data }
  });
});

app.get('/api/market/history/:symbol', (req, res) => {
  const { symbol } = req.params;
  const { timeframe, limit } = req.query;
  
  const result = marketDataService.getHistoryData(
    symbol.toUpperCase(), 
    timeframe || '1m', 
    parseInt(limit) || 100
  );
  
  res.status(result.success ? 200 : 404).json(result);
});

app.get('/api/market/datasources', (req, res) => {
  const result = marketDataService.getDataSourcesStatus();
  res.json(result);
});

app.get('/api/market-service/status', (req, res) => {
  const result = marketDataService.getServiceStatus();
  res.json(result);
});

// WebSocket 连接处理
io.on('connection', (socket) => {
  console.log('用户连接:', socket.id);

  // 订阅实时行情
  socket.on('subscribe-market', (symbols) => {
    console.log(`用户 ${socket.id} 订阅行情:`, symbols);
    socket.join('market-data');
    
    // 为每个品种订阅市场数据
    symbols.forEach(symbol => {
      marketDataService.subscribe(symbol, socket.id);
    });
    
    // 监听市场数据更新
    const marketUpdateHandler = ({ symbol, data }) => {
      if (symbols.includes(symbol)) {
        socket.emit('market-update', { symbol, ...data });
      }
    };
    
    marketDataService.on('market:update', marketUpdateHandler);
    
    // 在断开连接时清理监听器
    socket.on('disconnect', () => {
      marketDataService.removeListener('market:update', marketUpdateHandler);
      symbols.forEach(symbol => {
        marketDataService.unsubscribe(symbol, socket.id);
      });
    });
  });

  socket.on('disconnect', () => {
    console.log('用户断开连接:', socket.id);
  });
});

// 404 处理
app.use('*', (req, res) => {
  res.status(404).json({ message: '接口不存在' });
});

server.listen(PORT, () => {
  console.log(`🚀 服务器运行在端口 ${PORT}`);
  console.log(`📊 WebSocket 服务已启动`);
  console.log(`🌐 前端地址: ${process.env.FRONTEND_URL || "http://localhost:3000"}`);
  console.log(`💡 健康检查: http://localhost:${PORT}/api/health`);
});