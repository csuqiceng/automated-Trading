import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middleware/auth';
import { tradingLimiter } from '../middleware/rateLimiter';
import { AppError, asyncHandler } from '../middleware/errorHandler';

const router = express.Router();
const prisma = new PrismaClient();

// 获取交易历史
router.get('/trades', authenticateToken, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status, symbol } = req.query;
  
  const where: any = { userId: req.user!.id };
  if (status) where.status = status;
  if (symbol) where.symbol = symbol;

  const trades = await prisma.trade.findMany({
    where,
    include: {
      account: {
        select: { accountType: true, currency: true }
      },
      strategy: {
        select: { name: true }
      }
    },
    orderBy: { createdAt: 'desc' },
    skip: (Number(page) - 1) * Number(limit),
    take: Number(limit)
  });

  const total = await prisma.trade.count({ where });

  res.json({
    success: true,
    data: {
      trades,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    }
  });
}));

// 获取活跃订单
router.get('/orders', authenticateToken, asyncHandler(async (req, res) => {
  const { status = 'PENDING' } = req.query;

  const orders = await prisma.order.findMany({
    where: {
      userId: req.user!.id,
      status: status as string
    },
    include: {
      account: {
        select: { accountType: true, currency: true }
      },
      strategy: {
        select: { name: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  res.json({
    success: true,
    data: { orders }
  });
}));

// 创建新订单 (模拟)
router.post('/orders', 
  authenticateToken, 
  tradingLimiter, 
  asyncHandler(async (req, res) => {
    const { 
      accountId, 
      symbol, 
      type, 
      side, 
      volume, 
      price, 
      stopLoss, 
      takeProfit 
    } = req.body;

    // 验证账户归属
    const account = await prisma.account.findFirst({
      where: {
        id: accountId,
        userId: req.user!.id,
        isActive: true
      }
    });

    if (!account) {
      throw new AppError('无效的交易账户', 400);
    }

    // 创建订单
    const order = await prisma.order.create({
      data: {
        userId: req.user!.id,
        accountId,
        symbol,
        type,
        side,
        volume,
        price,
        stopLoss,
        takeProfit,
        status: 'PENDING'
      }
    });

    res.status(201).json({
      success: true,
      message: '订单创建成功',
      data: { order }
    });
  })
);

// 取消订单
router.delete('/orders/:orderId', 
  authenticateToken, 
  asyncHandler(async (req, res) => {
    const { orderId } = req.params;

    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId: req.user!.id,
        status: 'PENDING'
      }
    });

    if (!order) {
      throw new AppError('订单不存在或无法取消', 404);
    }

    await prisma.order.update({
      where: { id: orderId },
      data: { status: 'CANCELLED' }
    });

    res.json({
      success: true,
      message: '订单已取消'
    });
  })
);

export default router;