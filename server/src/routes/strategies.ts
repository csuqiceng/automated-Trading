import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middleware/auth';
import { AppError, asyncHandler } from '../middleware/errorHandler';

const router = express.Router();
const prisma = new PrismaClient();

// 获取用户策略列表
router.get('/', authenticateToken, asyncHandler(async (req, res) => {
  const strategies = await prisma.strategy.findMany({
    where: { userId: req.user!.id },
    select: {
      id: true,
      name: true,
      description: true,
      status: true,
      performance: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: {
          trades: true,
          orders: true
        }
      }
    },
    orderBy: { updatedAt: 'desc' }
  });

  res.json({
    success: true,
    data: { strategies }
  });
}));

// 获取策略详情
router.get('/:id', authenticateToken, asyncHandler(async (req, res) => {
  const strategy = await prisma.strategy.findFirst({
    where: {
      id: req.params.id,
      userId: req.user!.id
    }
  });

  if (!strategy) {
    throw new AppError('策略不存在', 404);
  }

  res.json({
    success: true,
    data: { strategy }
  });
}));

// 创建新策略
router.post('/', authenticateToken, asyncHandler(async (req, res) => {
  const { name, description, config } = req.body;

  if (!name || !config) {
    throw new AppError('策略名称和配置为必填项', 400);
  }

  const strategy = await prisma.strategy.create({
    data: {
      userId: req.user!.id,
      name,
      description,
      config: JSON.stringify(config),
      status: 'INACTIVE'
    }
  });

  res.status(201).json({
    success: true,
    message: '策略创建成功',
    data: { strategy }
  });
}));

// 更新策略
router.put('/:id', authenticateToken, asyncHandler(async (req, res) => {
  const { name, description, config } = req.body;
  const { id } = req.params;

  const existingStrategy = await prisma.strategy.findFirst({
    where: {
      id,
      userId: req.user!.id
    }
  });

  if (!existingStrategy) {
    throw new AppError('策略不存在', 404);
  }

  const updatedStrategy = await prisma.strategy.update({
    where: { id },
    data: {
      name,
      description,
      ...(config && { config: JSON.stringify(config) })
    }
  });

  res.json({
    success: true,
    message: '策略更新成功',
    data: { strategy: updatedStrategy }
  });
}));

// 启用/停用策略
router.patch('/:id/status', authenticateToken, asyncHandler(async (req, res) => {
  const { status } = req.body;
  const { id } = req.params;

  if (!['ACTIVE', 'INACTIVE', 'PAUSED'].includes(status)) {
    throw new AppError('无效的策略状态', 400);
  }

  const strategy = await prisma.strategy.findFirst({
    where: {
      id,
      userId: req.user!.id
    }
  });

  if (!strategy) {
    throw new AppError('策略不存在', 404);
  }

  const updatedStrategy = await prisma.strategy.update({
    where: { id },
    data: { status }
  });

  res.json({
    success: true,
    message: `策略已${status === 'ACTIVE' ? '启用' : '停用'}`,
    data: { strategy: updatedStrategy }
  });
}));

// 删除策略
router.delete('/:id', authenticateToken, asyncHandler(async (req, res) => {
  const { id } = req.params;

  const strategy = await prisma.strategy.findFirst({
    where: {
      id,
      userId: req.user!.id
    }
  });

  if (!strategy) {
    throw new AppError('策略不存在', 404);
  }

  await prisma.strategy.delete({
    where: { id }
  });

  res.json({
    success: true,
    message: '策略删除成功'
  });
}));

export default router;