const request = require('supertest');
const express = require('express');

// 模拟Express应用进行测试
const createTestApp = () => {
  const app = express();
  app.use(express.json());
  
  // 引入认证路由
  const authRoutes = require('../src/routes/auth');
  app.use('/api/auth', authRoutes);
  
  return app;
};

describe('API Integration Tests', () => {
  let app;

  beforeEach(() => {
    app = createTestApp();
  });

  describe('认证API', () => {
    describe('POST /api/auth/register', () => {
      test('应该成功注册新用户', async () => {
        const userData = {
          email: 'newuser@test.com',
          password: 'Test123456',
          name: '新用户'
        };

        const response = await request(app)
          .post('/api/auth/register')
          .send(userData)
          .expect(201);

        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe('注册成功');
        expect(response.body.data.user.email).toBe(userData.email);
        expect(response.body.data.user.name).toBe(userData.name);
        expect(response.body.data.token).toBeDefined();
        expect(response.body.data.user.password).toBeUndefined(); // 密码不应该返回
      });

      test('应该拒绝重复的邮箱', async () => {
        const userData = {
          email: 'duplicate@test.com',
          password: 'Test123456',
          name: '用户1'
        };

        // 先注册一次
        await request(app)
          .post('/api/auth/register')
          .send(userData)
          .expect(201);

        // 再次尝试注册相同邮箱
        const response = await request(app)
          .post('/api/auth/register')
          .send(userData)
          .expect(409);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe('邮箱已存在');
      });

      test('应该拒绝缺少必需字段的请求', async () => {
        const incompleteData = {
          email: 'incomplete@test.com'
          // 缺少password
        };

        const response = await request(app)
          .post('/api/auth/register')
          .send(incompleteData)
          .expect(400);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe('邮箱和密码为必填项');
      });
    });

    describe('POST /api/auth/login', () => {
      beforeEach(async () => {
        // 为登录测试预先注册一个用户
        await request(app)
          .post('/api/auth/register')
          .send({
            email: 'logintest@test.com',
            password: 'Test123456',
            name: '登录测试用户'
          });
      });

      test('应该成功登录有效用户', async () => {
        const loginData = {
          email: 'logintest@test.com',
          password: 'Test123456'
        };

        const response = await request(app)
          .post('/api/auth/login')
          .send(loginData)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe('登录成功');
        expect(response.body.data.user.email).toBe(loginData.email);
        expect(response.body.data.token).toBeDefined();
        expect(response.body.data.user.password).toBeUndefined();
      });

      test('应该拒绝错误的密码', async () => {
        const loginData = {
          email: 'logintest@test.com',
          password: 'WrongPassword'
        };

        const response = await request(app)
          .post('/api/auth/login')
          .send(loginData)
          .expect(401);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe('邮箱或密码错误');
      });

      test('应该拒绝不存在的用户', async () => {
        const loginData = {
          email: 'nonexistent@test.com',
          password: 'Test123456'
        };

        const response = await request(app)
          .post('/api/auth/login')
          .send(loginData)
          .expect(401);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe('邮箱或密码错误');
      });

      test('应该拒绝缺少字段的请求', async () => {
        const incompleteData = {
          email: 'logintest@test.com'
          // 缺少password
        };

        const response = await request(app)
          .post('/api/auth/login')
          .send(incompleteData)
          .expect(400);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe('邮箱和密码为必填项');
      });
    });

    describe('POST /api/auth/demo-login', () => {
      test('应该成功返回演示账户', async () => {
        const response = await request(app)
          .post('/api/auth/demo-login')
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe('演示登录成功');
        expect(response.body.data.user.id).toBe('demo_user');
        expect(response.body.data.user.email).toBe('demo@example.com');
        expect(response.body.data.token).toBeDefined();
      });
    });

    describe('POST /api/auth/verify', () => {
      test('应该验证有效的JWT令牌', async () => {
        // 先登录获取token
        const loginResponse = await request(app)
          .post('/api/auth/demo-login');

        const token = loginResponse.body.data.token;

        const response = await request(app)
          .post('/api/auth/verify')
          .send({ token })
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data.valid).toBe(true);
        expect(response.body.data.user.id).toBe('demo_user');
      });

      test('应该拒绝无效的JWT令牌', async () => {
        const invalidToken = 'invalid.jwt.token';

        const response = await request(app)
          .post('/api/auth/verify')
          .send({ token: invalidToken })
          .expect(401);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe('无效令牌');
      });

      test('应该拒绝空的令牌', async () => {
        const response = await request(app)
          .post('/api/auth/verify')
          .send({})
          .expect(400);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe('未提供令牌');
      });
    });
  });
});

module.exports = {};