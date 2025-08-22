import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middleware/auth';
import { AppError, asyncHandler } from '../middleware/errorHandler';

const router = express.Router();
const prisma = new PrismaClient();

// 获取用户资料
router.get('/profile', authenticateToken, asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: {
      id: true,
      email: true,
      username: true,
      firstName: true,
      lastName: true,
      avatar: true,
      createdAt: true,
      updatedAt: true
    }
  });

  if (!user) {
    throw new AppError('用户不存在', 404);
  }

  res.json({
    success: true,
    data: { user }
  });
}));

// 更新用户资料
router.put('/profile', authenticateToken, asyncHandler(async (req, res) => {
  const { firstName, lastName, avatar } = req.body;

  const updatedUser = await prisma.user.update({
    where: { id: req.user!.id },
    data: {
      firstName,
      lastName,
      avatar
    },
    select: {
      id: true,
      email: true,
      username: true,
      firstName: true,
      lastName: true,
      avatar: true,
      updatedAt: true
    }
  });

  res.json({
    success: true,
    message: '资料更新成功',
    data: { user: updatedUser }
  });
}));

// 获取用户账户信息
router.get('/accounts', authenticateToken, asyncHandler(async (req, res) => {
  const accounts = await prisma.account.findMany({
    where: { userId: req.user!.id },
    select: {
      id: true,
      accountType: true,
      balance: true,
      equity: true,
      margin: true,
      freeMargin: true,
      marginLevel: true,
      currency: true,
      leverage: true,
      isActive: true,
      createdAt: true,
      updatedAt: true
    }
  });

  res.json({
    success: true,
    data: { accounts }
  });
}));

export default router;