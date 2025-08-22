const EventEmitter = require('events');

/**
 * 交易执行引擎
 * 负责处理交易订单的执行、风险控制和资金管理
 */
class TradingEngine extends EventEmitter {
  constructor() {
    super();
    this.orders = new Map(); // 订单映射
    this.positions = new Map(); // 持仓映射
    this.accounts = new Map(); // 账户映射
    this.marketData = new Map(); // 市场数据
    this.isRunning = false;
    this.orderIdCounter = 1;
  }

  /**
   * 启动交易引擎
   */
  start() {
    if (this.isRunning) return;
    
    this.isRunning = true;
    console.log('⚡ 交易执行引擎已启动');
    
    this.emit('engine:started');
  }

  /**
   * 停止交易引擎
   */
  stop() {
    if (!this.isRunning) return;
    
    this.isRunning = false;
    console.log('⏹️ 交易执行引擎已停止');
    
    this.emit('engine:stopped');
  }

  /**
   * 更新市场数据
   */
  updateMarketData(symbol, data) {
    this.marketData.set(symbol, data);
    
    // 检查是否有订单需要执行
    this.checkPendingOrders(symbol, data);
  }

  /**
   * 创建交易订单
   */
  createOrder(orderRequest) {
    try {
      // 验证订单请求
      this.validateOrder(orderRequest);
      
      // 生成订单ID
      const orderId = `ORD${Date.now()}${this.orderIdCounter++}`;
      
      // 创建订单对象
      const order = {
        id: orderId,
        userId: orderRequest.userId,
        accountId: orderRequest.accountId,
        strategyId: orderRequest.strategyId,
        symbol: orderRequest.symbol,
        type: orderRequest.type, // MARKET, LIMIT, STOP
        side: orderRequest.side, // BUY, SELL
        volume: orderRequest.volume,
        price: orderRequest.price,
        stopLoss: orderRequest.stopLoss,
        takeProfit: orderRequest.takeProfit,
        status: 'PENDING',
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      // 存储订单
      this.orders.set(orderId, order);
      
      console.log(`📋 订单已创建: ${orderId} [${order.side} ${order.volume} ${order.symbol}]`);
      
      // 如果是市价单，立即执行
      if (order.type === 'MARKET') {
        this.executeOrder(orderId);
      }
      
      this.emit('order:created', { order });
      
      return {
        success: true,
        data: { orderId, order }
      };
      
    } catch (error) {
      console.error('❌ 创建订单失败:', error.message);
      return {
        success: false,
        message: error.message
      };
    }
  }

  /**
   * 验证订单
   */
  validateOrder(orderRequest) {
    // 检查必填字段
    const required = ['userId', 'accountId', 'symbol', 'type', 'side', 'volume'];
    for (const field of required) {
      if (!orderRequest[field]) {
        throw new Error(`缺少必填字段: ${field}`);
      }
    }
    
    // 检查交易量
    if (orderRequest.volume <= 0) {
      throw new Error('交易量必须大于0');
    }
    
    // 检查账户
    const account = this.accounts.get(orderRequest.accountId);
    if (!account) {
      throw new Error('账户不存在');
    }
    
    if (!account.isActive) {
      throw new Error('账户未激活');
    }
    
    // 检查资金充足性
    this.checkMarginRequirement(orderRequest, account);
    
    // 检查风险限制
    this.checkRiskLimits(orderRequest, account);
  }

  /**
   * 检查保证金要求
   */
  checkMarginRequirement(orderRequest, account) {
    const marketData = this.marketData.get(orderRequest.symbol);
    if (!marketData) {
      throw new Error(`没有 ${orderRequest.symbol} 的市场数据`);
    }
    
    const price = orderRequest.side === 'BUY' ? marketData.ask : marketData.bid;
    const leverage = account.leverage || 100;
    const contractSize = 100000; // 标准手
    
    const marginRequired = (orderRequest.volume * contractSize * price) / leverage;
    
    if (account.freeMargin < marginRequired) {
      throw new Error(`保证金不足。需要: ${marginRequired.toFixed(2)}, 可用: ${account.freeMargin.toFixed(2)}`);
    }
  }

  /**
   * 检查风险限制
   */
  checkRiskLimits(orderRequest, account) {
    // 检查单笔交易限额
    const maxOrderValue = account.balance * 0.1; // 最大10%资金
    const marketData = this.marketData.get(orderRequest.symbol);
    const price = orderRequest.side === 'BUY' ? marketData.ask : marketData.bid;
    const orderValue = orderRequest.volume * 100000 * price;
    
    if (orderValue > maxOrderValue) {
      throw new Error(`超出单笔交易限额。最大: ${maxOrderValue.toFixed(2)}, 当前: ${orderValue.toFixed(2)}`);
    }
    
    // 检查持仓风险
    const totalExposure = this.calculateTotalExposure(orderRequest.userId);
    const maxExposure = account.balance * 0.5; // 最大50%风险敞口
    
    if (totalExposure + orderValue > maxExposure) {
      throw new Error('超出最大风险敞口限制');
    }
  }

  /**
   * 计算总风险敞口
   */
  calculateTotalExposure(userId) {
    let totalExposure = 0;
    
    for (const position of this.positions.values()) {
      if (position.userId === userId && position.status === 'OPEN') {
        const marketData = this.marketData.get(position.symbol);
        if (marketData) {
          const currentPrice = position.side === 'BUY' ? marketData.bid : marketData.ask;
          totalExposure += position.volume * 100000 * currentPrice;
        }
      }
    }
    
    return totalExposure;
  }

  /**
   * 执行订单
   */
  executeOrder(orderId) {
    const order = this.orders.get(orderId);
    if (!order || order.status !== 'PENDING') {
      console.error(`订单无法执行: ${orderId}`);
      return;
    }
    
    try {
      const marketData = this.marketData.get(order.symbol);
      if (!marketData) {
        throw new Error(`没有 ${order.symbol} 的市场数据`);
      }
      
      // 确定执行价格
      let executionPrice;
      
      if (order.type === 'MARKET') {
        executionPrice = order.side === 'BUY' ? marketData.ask : marketData.bid;
      } else if (order.type === 'LIMIT') {
        // 限价单检查价格
        if (order.side === 'BUY' && marketData.ask <= order.price) {
          executionPrice = order.price;
        } else if (order.side === 'SELL' && marketData.bid >= order.price) {
          executionPrice = order.price;
        } else {
          return; // 价格未达到，不执行
        }
      } else if (order.type === 'STOP') {
        // 止损单检查价格
        if (order.side === 'BUY' && marketData.ask >= order.price) {
          executionPrice = marketData.ask;
        } else if (order.side === 'SELL' && marketData.bid <= order.price) {
          executionPrice = marketData.bid;
        } else {
          return; // 价格未达到，不执行
        }
      }
      
      // 执行交易
      this.executeTrade(order, executionPrice);
      
    } catch (error) {
      console.error(`订单执行失败 [${orderId}]:`, error.message);
      
      // 更新订单状态
      order.status = 'REJECTED';
      order.rejectReason = error.message;
      order.updatedAt = new Date();
      
      this.emit('order:rejected', { order, reason: error.message });
    }
  }

  /**
   * 执行交易
   */
  executeTrade(order, executionPrice) {
    // 生成交易ID
    const tradeId = `TRD${Date.now()}${Math.random().toString(36).substr(2, 5)}`;
    
    // 创建持仓
    const position = {
      id: tradeId,
      userId: order.userId,
      accountId: order.accountId,
      strategyId: order.strategyId,
      symbol: order.symbol,
      side: order.side,
      volume: order.volume,
      openPrice: executionPrice,
      openTime: new Date(),
      stopLoss: order.stopLoss,
      takeProfit: order.takeProfit,
      status: 'OPEN',
      unrealizedPL: 0,
      commission: this.calculateCommission(order, executionPrice)
    };
    
    // 存储持仓
    this.positions.set(tradeId, position);
    
    // 更新账户资金
    this.updateAccountBalance(order.accountId, position);
    
    // 更新订单状态
    order.status = 'FILLED';
    order.executionPrice = executionPrice;
    order.executionTime = new Date();
    order.tradeId = tradeId;
    order.updatedAt = new Date();
    
    console.log(`✅ 交易执行成功: ${tradeId} [${position.side} ${position.volume} ${position.symbol} @ ${executionPrice}]`);
    
    this.emit('order:filled', { order, position });
    this.emit('position:opened', { position });
  }

  /**
   * 计算手续费
   */
  calculateCommission(order, price) {
    const commissionRate = 0.00002; // 0.002%
    const contractSize = 100000;
    return order.volume * contractSize * price * commissionRate;
  }

  /**
   * 更新账户余额
   */
  updateAccountBalance(accountId, position) {
    const account = this.accounts.get(accountId);
    if (!account) return;
    
    // 扣除手续费
    account.balance -= position.commission;
    
    // 更新保证金
    const leverage = account.leverage || 100;
    const contractSize = 100000;
    const marginUsed = (position.volume * contractSize * position.openPrice) / leverage;
    
    account.margin += marginUsed;
    account.freeMargin = account.equity - account.margin;
    
    // 计算保证金水平
    if (account.margin > 0) {
      account.marginLevel = (account.equity / account.margin) * 100;
    }
    
    console.log(`💰 账户更新: 余额 ${account.balance.toFixed(2)}, 保证金 ${account.margin.toFixed(2)}, 可用 ${account.freeMargin.toFixed(2)}`);
  }

  /**
   * 检查待处理订单
   */
  checkPendingOrders(symbol, marketData) {
    for (const [orderId, order] of this.orders) {
      if (order.symbol === symbol && order.status === 'PENDING') {
        this.executeOrder(orderId);
      }
    }
    
    // 检查止损止盈
    this.checkStopLossAndTakeProfit(symbol, marketData);
  }

  /**
   * 检查止损止盈
   */
  checkStopLossAndTakeProfit(symbol, marketData) {
    for (const [positionId, position] of this.positions) {
      if (position.symbol === symbol && position.status === 'OPEN') {
        const currentPrice = position.side === 'BUY' ? marketData.bid : marketData.ask;
        
        let shouldClose = false;
        let reason = '';
        
        // 检查止损
        if (position.stopLoss) {
          if (
            (position.side === 'BUY' && currentPrice <= position.stopLoss) ||
            (position.side === 'SELL' && currentPrice >= position.stopLoss)
          ) {
            shouldClose = true;
            reason = 'Stop Loss';
          }
        }
        
        // 检查止盈
        if (position.takeProfit && !shouldClose) {
          if (
            (position.side === 'BUY' && currentPrice >= position.takeProfit) ||
            (position.side === 'SELL' && currentPrice <= position.takeProfit)
          ) {
            shouldClose = true;
            reason = 'Take Profit';
          }
        }
        
        if (shouldClose) {
          this.closePosition(positionId, currentPrice, reason);
        } else {
          // 更新未实现盈亏
          this.updateUnrealizedPL(position, currentPrice);
        }
      }
    }
  }

  /**
   * 平仓
   */
  closePosition(positionId, closePrice, reason = 'Manual') {
    const position = this.positions.get(positionId);
    if (!position || position.status !== 'OPEN') {
      return { success: false, message: '持仓不存在或已关闭' };
    }
    
    try {
      // 计算盈亏
      const profit = this.calculateProfit(position, closePrice);
      
      // 更新持仓
      position.closePrice = closePrice;
      position.closeTime = new Date();
      position.status = 'CLOSED';
      position.realizedPL = profit;
      position.closeReason = reason;
      
      // 更新账户余额
      const account = this.accounts.get(position.accountId);
      if (account) {
        account.balance += profit;
        account.equity = account.balance; // 简化处理
        
        // 释放保证金
        const leverage = account.leverage || 100;
        const contractSize = 100000;
        const marginReleased = (position.volume * contractSize * position.openPrice) / leverage;
        
        account.margin -= marginReleased;
        account.freeMargin = account.equity - account.margin;
        
        // 重新计算保证金水平
        if (account.margin > 0) {
          account.marginLevel = (account.equity / account.margin) * 100;
        } else {
          account.marginLevel = 0;
        }
      }
      
      console.log(`🔒 持仓已平仓: ${positionId} [${reason}] 盈亏: ${profit.toFixed(2)}`);
      
      this.emit('position:closed', { position, profit, reason });
      
      return { success: true, data: { position, profit } };
      
    } catch (error) {
      console.error(`平仓失败 [${positionId}]:`, error.message);
      return { success: false, message: error.message };
    }
  }

  /**
   * 计算盈亏
   */
  calculateProfit(position, currentPrice) {
    const contractSize = 100000;
    const priceDiff = position.side === 'BUY' 
      ? currentPrice - position.openPrice
      : position.openPrice - currentPrice;
    
    return position.volume * contractSize * priceDiff;
  }

  /**
   * 更新未实现盈亏
   */
  updateUnrealizedPL(position, currentPrice) {
    position.unrealizedPL = this.calculateProfit(position, currentPrice);
    
    // 更新账户净值
    const account = this.accounts.get(position.accountId);
    if (account) {
      // 重新计算总的未实现盈亏
      let totalUnrealizedPL = 0;
      for (const pos of this.positions.values()) {
        if (pos.accountId === account.id && pos.status === 'OPEN') {
          totalUnrealizedPL += pos.unrealizedPL;
        }
      }
      
      account.equity = account.balance + totalUnrealizedPL;
      account.freeMargin = account.equity - account.margin;
      
      if (account.margin > 0) {
        account.marginLevel = (account.equity / account.margin) * 100;
      }
    }
  }

  /**
   * 取消订单
   */
  cancelOrder(orderId) {
    const order = this.orders.get(orderId);
    if (!order) {
      return { success: false, message: '订单不存在' };
    }
    
    if (order.status !== 'PENDING') {
      return { success: false, message: '订单无法取消' };
    }
    
    order.status = 'CANCELLED';
    order.updatedAt = new Date();
    
    console.log(`🚫 订单已取消: ${orderId}`);
    
    this.emit('order:cancelled', { order });
    
    return { success: true, message: '订单已取消' };
  }

  /**
   * 获取订单
   */
  getOrder(orderId) {
    return this.orders.get(orderId);
  }

  /**
   * 获取用户订单
   */
  getUserOrders(userId, status) {
    const orders = [];
    
    for (const order of this.orders.values()) {
      if (order.userId === userId) {
        if (!status || order.status === status) {
          orders.push(order);
        }
      }
    }
    
    return orders.sort((a, b) => b.createdAt - a.createdAt);
  }

  /**
   * 获取用户持仓
   */
  getUserPositions(userId, status) {
    const positions = [];
    
    for (const position of this.positions.values()) {
      if (position.userId === userId) {
        if (!status || position.status === status) {
          positions.push(position);
        }
      }
    }
    
    return positions.sort((a, b) => b.openTime - a.openTime);
  }

  /**
   * 设置账户
   */
  setAccount(accountId, accountData) {
    this.accounts.set(accountId, accountData);
    console.log(`💼 账户已设置: ${accountId}`);
  }

  /**
   * 获取引擎状态
   */
  getEngineStatus() {
    return {
      isRunning: this.isRunning,
      ordersCount: this.orders.size,
      positionsCount: this.positions.size,
      accountsCount: this.accounts.size
    };
  }
}

module.exports = TradingEngine;