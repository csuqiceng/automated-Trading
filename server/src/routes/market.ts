import express from 'express';
import { PrismaClient } from '@prisma/client';
import { optionalAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = express.Router();
const prisma = new PrismaClient();

// 模拟市场数据 - 在真实应用中这里会连接到真实的数据源
const generateMockPrice = (basePrice: number) => {
  const change = (Math.random() - 0.5) * 0.02; // ±1% 变化
  return Number((basePrice * (1 + change)).toFixed(4));
};

// 获取实时报价
router.get('/quotes', optionalAuth, asyncHandler(async (req, res) => {
  const { symbols } = req.query;
  const symbolList = symbols ? (symbols as string).split(',') : ['EURUSD', 'GBPUSD', 'USDJPY'];

  const quotes = symbolList.map(symbol => {
    let basePrice: number;
    
    // 设置基础价格
    switch (symbol.toUpperCase()) {
      case 'EURUSD': basePrice = 1.0850; break;
      case 'GBPUSD': basePrice = 1.2650; break;
      case 'USDJPY': basePrice = 149.80; break;
      case 'USDCHF': basePrice = 0.8920; break;
      case 'AUDUSD': basePrice = 0.6520; break;
      case 'USDCAD': basePrice = 1.3580; break;
      default: basePrice = 1.0000;
    }

    const bid = generateMockPrice(basePrice);
    const ask = Number((bid + 0.0002).toFixed(4)); // 2点差价
    
    return {
      symbol: symbol.toUpperCase(),
      bid,
      ask,
      spread: Number((ask - bid).toFixed(4)),
      timestamp: new Date().toISOString()
    };
  });

  res.json({
    success: true,
    data: { quotes }
  });
}));

// 获取历史数据
router.get('/history/:symbol', optionalAuth, asyncHandler(async (req, res) => {
  const { symbol } = req.params;
  const { timeframe = '1h', limit = 100 } = req.query;

  // 在真实应用中，这里会从数据库或外部API获取历史数据
  // 这里生成模拟数据
  const history = [];
  let currentTime = new Date();
  let currentPrice = 1.0850; // 基础价格

  for (let i = Number(limit); i > 0; i--) {
    const timestamp = new Date(currentTime.getTime() - i * 60 * 60 * 1000); // 每小时一个数据点
    
    const change = (Math.random() - 0.5) * 0.01; // ±0.5% 变化
    currentPrice = Number((currentPrice * (1 + change)).toFixed(4));
    
    const high = Number((currentPrice * (1 + Math.random() * 0.003)).toFixed(4));
    const low = Number((currentPrice * (1 - Math.random() * 0.003)).toFixed(4));
    const close = generateMockPrice(currentPrice);
    
    history.push({
      timestamp: timestamp.toISOString(),
      open: currentPrice,
      high,
      low,
      close,
      volume: Math.floor(Math.random() * 1000000)
    });
    
    currentPrice = close;
  }

  res.json({
    success: true,
    data: {
      symbol: symbol.toUpperCase(),
      timeframe,
      history: history.reverse() // 按时间正序排列
    }
  });
}));

// 获取市场概览
router.get('/overview', optionalAuth, asyncHandler(async (req, res) => {
  const majorPairs = ['EURUSD', 'GBPUSD', 'USDJPY', 'USDCHF', 'AUDUSD', 'USDCAD'];
  
  const overview = majorPairs.map(symbol => {
    let basePrice: number;
    
    switch (symbol) {
      case 'EURUSD': basePrice = 1.0850; break;
      case 'GBPUSD': basePrice = 1.2650; break;
      case 'USDJPY': basePrice = 149.80; break;
      case 'USDCHF': basePrice = 0.8920; break;
      case 'AUDUSD': basePrice = 0.6520; break;
      case 'USDCAD': basePrice = 1.3580; break;
      default: basePrice = 1.0000;
    }

    const currentPrice = generateMockPrice(basePrice);
    const change = Number(((currentPrice - basePrice) / basePrice * 100).toFixed(2));
    
    return {
      symbol,
      price: currentPrice,
      change,
      changePercent: `${change >= 0 ? '+' : ''}${change}%`,
      high24h: Number((currentPrice * 1.01).toFixed(4)),
      low24h: Number((currentPrice * 0.99).toFixed(4)),
      volume24h: Math.floor(Math.random() * 10000000)
    };
  });

  res.json({
    success: true,
    data: { overview }
  });
}));

export default router;