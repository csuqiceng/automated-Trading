const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

const router = express.Router();

// User data storage file path
const usersFilePath = path.join(__dirname, '../data/users.json');
const dataDir = path.dirname(usersFilePath);

// Ensure data directory exists
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Load users from file
const loadUsers = () => {
  try {
    if (fs.existsSync(usersFilePath)) {
      const data = fs.readFileSync(usersFilePath, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error loading users:', error);
  }
  return [];
};

// Save users to file
const saveUsers = (users) => {
  try {
    fs.writeFileSync(usersFilePath, JSON.stringify(users, null, 2));
    return true;
  } catch (error) {
    console.error('Error saving users:', error);
    return false;
  }
};

// Initialize users array from file
let users = loadUsers();

// Create default test user if not exists
const initializeDefaultUsers = async () => {
  const testUserEmail = 'test@example.com';
  const existingTestUser = users.find(u => u.email === testUserEmail);
  
  if (!existingTestUser) {
    try {
      const hashedPassword = await bcrypt.hash('Test123456', 12);
      const testUser = {
        id: 'test_user_001',
        email: testUserEmail,
        name: '测试用户',
        password: hashedPassword,
        createdAt: new Date().toISOString(),
        isActive: true
      };
      
      users.push(testUser);
      saveUsers(users);
      console.log('📝 默认测试用户已创建: test@example.com / Test123456');
    } catch (error) {
      console.error('创建默认用户失败:', error);
    }
  }
};

// Initialize default users
initializeDefaultUsers();

// 生成JWT令牌
const generateToken = (userId) => {
  const secret = process.env.JWT_SECRET || 'your-super-secret-jwt-key';
  return jwt.sign({ userId }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

// 用户注册
router.post('/register', async (req, res) => {
  try {
    const { email, password, name } = req.body;

    // 验证必需字段
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: '邮箱和密码为必填项'
      });
    }

    // 检查用户是否已存在
    const existingUser = users.find(user => user.email === email);
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: '邮箱已存在'
      });
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 12);

    // 创建用户
    const user = {
      id: Date.now().toString(),
      email,
      name: name || email.split('@')[0],
      password: hashedPassword,
      createdAt: new Date().toISOString(),
      isActive: true
    };

    users.push(user);
    
    // Save users to file
    if (!saveUsers(users)) {
      return res.status(500).json({
        success: false,
        message: '用户数据保存失败'
      });
    }

    // 生成令牌
    const token = generateToken(user.id);

    // 返回用户信息（不包含密码）
    const { password: _, ...userWithoutPassword } = user;

    res.status(201).json({
      success: true,
      message: '注册成功',
      data: {
        user: userWithoutPassword,
        token
      }
    });
  } catch (error) {
    console.error('注册错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    });
  }
});

// 用户登录
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: '邮箱和密码为必填项'
      });
    }

    // 查找用户
    const user = users.find(u => u.email === email && u.isActive);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: '邮箱或密码错误'
      });
    }

    // 验证密码
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: '邮箱或密码错误'
      });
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
  } catch (error) {
    console.error('登录错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    });
  }
});

// 验证令牌
router.post('/verify', async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: '未提供令牌'
      });
    }

    const secret = process.env.JWT_SECRET || 'your-super-secret-jwt-key';
    const decoded = jwt.verify(token, secret);
    
    // 检查是否是演示用户
    if (decoded.userId === 'demo_user') {
      const demoUser = {
        id: 'demo_user',
        email: 'demo@example.com',
        name: '演示用户',
        createdAt: new Date().toISOString(),
        isActive: true
      };
      
      return res.json({
        success: true,
        data: { user: demoUser, valid: true }
      });
    }
    
    // 查找普通用户
    const user = users.find(u => u.id === decoded.userId && u.isActive);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: '无效令牌'
      });
    }

    // 返回用户信息（不包含密码）
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      success: true,
      data: { user: userWithoutPassword, valid: true }
    });
  } catch (error) {
    console.error('验证令牌错误:', error);
    res.status(401).json({
      success: false,
      message: '无效令牌'
    });
  }
});

// 演示用户登录（用于快速测试）
router.post('/demo-login', (req, res) => {
  const demoUser = {
    id: 'demo_user',
    email: 'demo@example.com',
    name: '演示用户',
    createdAt: new Date().toISOString(),
    isActive: true
  };

  const token = generateToken(demoUser.id);

  res.json({
    success: true,
    message: '演示登录成功',
    data: {
      user: demoUser,
      token
    }
  });
});

module.exports = router;