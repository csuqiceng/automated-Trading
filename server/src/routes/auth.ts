import express, { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { authLimiter } from '../middleware/rateLimiter';

const router = express.Router();
const prisma = new PrismaClient();

// 生成JWT令牌
const generateToken = (userId: string): string => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not defined');
  }
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

// 用户注册
router.post('/register', asyncHandler(async (req: Request, res: Response) => {
  const { email, username, password, firstName, lastName } = req.body;

  // 验证必需字段
  if (!email || !username || !password) {
    throw new AppError('邮箱、用户名和密码为必填项', 400);
  }

  // 检查用户是否已存在
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        { email },
        { username }
      ]
    }
  });

  if (existingUser) {
    throw new AppError('邮箱或用户名已存在', 409);
  }

  // 加密密码
  const hashedPassword = await bcrypt.hash(password, 12);

  // 创建用户
  const user = await prisma.user.create({
    data: {
      email,
      username,
      password: hashedPassword,
      firstName,
      lastName,
    },
    select: {
      id: true,
      email: true,
      username: true,
      firstName: true,
      lastName: true,
      createdAt: true
    }
  });

  // 创建默认交易账户
  await prisma.account.create({
    data: {
      userId: user.id,
      accountType: 'DEMO',
      balance: 10000,
      equity: 10000,
      freeMargin: 10000,
    }
  });

  // 生成令牌
  const token = generateToken(user.id);

  res.status(201).json({
    success: true,
    message: '注册成功',
    data: {
      user,
      token
    }
  });
}));

// 用户登录
router.post('/login', authLimiter, asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError('邮箱和密码为必填项', 400);
  }

  // 查找用户
  const user = await prisma.user.findUnique({
    where: { email }
  });

  if (!user || !user.isActive) {
    throw new AppError('邮箱或密码错误', 401);
  }

  // 验证密码
  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new AppError('邮箱或密码错误', 401);
  }

  // 生成令牌
  const token = generateToken(user.id);

  // 返回用户信息（不包含密码）
  const { password: _, ...userWithoutPassword } = user;

  res.json({
    success: true,
    message: '登录成功',
    data: {
      user: userWithoutPassword,
      token
    }
  });
}));

// 验证令牌
router.post('/verify', asyncHandler(async (req: Request, res: Response) => {
  const { token } = req.body;

  if (!token) {
    throw new AppError('未提供令牌', 400);
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        isActive: true
      }
    });

    if (!user || !user.isActive) {
      throw new AppError('无效令牌', 401);
    }

    res.json({
      success: true,
      data: { user, valid: true }
    });
  } catch (error) {
    throw new AppError('无效令牌', 401);
  }
}));

export default router;