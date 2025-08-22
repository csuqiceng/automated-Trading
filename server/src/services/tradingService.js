const TradingEngine = require('./tradingEngine');

/**
 * 交易服务
 * 提供高级交易功能和风险管理
 */
class TradingService {
  constructor() {
    this.engine = new TradingEngine();
    this.setupEngineListeners();
  }

  /**
   * 设置引擎事件监听
   */
  setupEngineListeners() {
    this.engine.on('order:created', ({ order }) => {
      console.log(`📋 订单事件: 订单已创建 ${order.id}`);
    });

    this.engine.on('order:filled', ({ order, position }) => {
      console.log(`✅ 订单事件: 订单已成交 ${order.id}`);
    });

    this.engine.on('order:rejected', ({ order, reason }) => {
      console.log(`❌ 订单事件: 订单被拒绝 ${order.id} - ${reason}`);
    });

    this.engine.on('position:opened', ({ position }) => {
      console.log(`🔓 持仓事件: 开仓 ${position.id}`);
    });

    this.engine.on('position:closed', ({ position, profit, reason }) => {
      console.log(`🔒 持仓事件: 平仓 ${position.id} [${reason}] 盈亏: ${profit.toFixed(2)}`);
    });
  }

  /**
   * 启动交易服务
   */
  start() {
    this.engine.start();
    return { success: true, message: '交易服务已启动' };
  }

  /**
   * 停止交易服务
   */
  stop() {
    this.engine.stop();
    return { success: true, message: '交易服务已停止' };
  }

  /**
   * 更新市场数据
   */
  updateMarketData(symbol, data) {
    this.engine.updateMarketData(symbol, data);
  }

  /**
   * 设置用户账户
   */
  setUserAccount(accountData) {
    this.engine.setAccount(accountData.id, accountData);
    return { success: true, message: '账户已设置' };
  }

  /**
   * 创建订单
   */
  createOrder(orderRequest) {
    try {
      const result = this.engine.createOrder(orderRequest);
      return result;
    } catch (error) {
      return {
        success: false,
        message: error.message
      };
    }
  }

  /**
   * 取消订单
   */
  cancelOrder(orderId) {
    return this.engine.cancelOrder(orderId);
  }

  /**
   * 平仓
   */
  closePosition(positionId, reason = 'Manual') {
    // 获取当前市场数据来确定平仓价格
    const position = this.engine.positions.get(positionId);
    if (!position) {
      return { success: false, message: '持仓不存在' };
    }

    const marketData = this.engine.marketData.get(position.symbol);
    if (!marketData) {
      return { success: false, message: '没有市场数据' };
    }

    const closePrice = position.side === 'BUY' ? marketData.bid : marketData.ask;
    return this.engine.closePosition(positionId, closePrice, reason);
  }

  /**
   * 获取用户订单
   */
  getUserOrders(userId, status) {
    const orders = this.engine.getUserOrders(userId, status);
    return {
      success: true,
      data: orders
    };
  }

  /**
   * 获取用户持仓
   */
  getUserPositions(userId, status) {
    const positions = this.engine.getUserPositions(userId, status);
    return {
      success: true,
      data: positions
    };
  }

  /**
   * 获取用户交易历史
   */
  getUserTrades(userId, options = {}) {
    const { page = 1, limit = 20, symbol, status } = options;
    
    // 获取所有持仓（包括已关闭的）
    let positions = this.engine.getUserPositions(userId);
    
    // 筛选
    if (symbol) {
      positions = positions.filter(pos => pos.symbol === symbol);
    }
    
    if (status) {
      positions = positions.filter(pos => pos.status === status);
    }
    
    // 分页
    const total = positions.length;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedPositions = positions.slice(startIndex, endIndex);
    
    return {
      success: true,
      data: {
        trades: paginatedPositions,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    };
  }

  /**
   * 获取交易统计
   */
  getTradingStatistics(userId) {
    const positions = this.engine.getUserPositions(userId, 'CLOSED');
    
    let totalTrades = positions.length;
    let winningTrades = 0;
    let losingTrades = 0;
    let totalProfit = 0;
    let totalLoss = 0;
    let largestWin = 0;
    let largestLoss = 0;
    
    for (const position of positions) {
      const profit = position.realizedPL || 0;
      totalProfit += profit;
      
      if (profit > 0) {
        winningTrades++;
        if (profit > largestWin) largestWin = profit;
      } else if (profit < 0) {
        losingTrades++;
        totalLoss += Math.abs(profit);
        if (profit < largestLoss) largestLoss = profit;
      }
    }
    
    const winRate = totalTrades > 0 ? (winningTrades / totalTrades * 100) : 0;
    const averageWin = winningTrades > 0 ? (totalProfit - Math.abs(totalLoss)) / winningTrades : 0;
    const averageLoss = losingTrades > 0 ? totalLoss / losingTrades : 0;
    const profitFactor = totalLoss > 0 ? (totalProfit + Math.abs(totalLoss)) / totalLoss : 0;
    
    return {
      success: true,
      data: {
        totalTrades,
        winningTrades,
        losingTrades,
        winRate: Number(winRate.toFixed(2)),
        totalProfit: Number(totalProfit.toFixed(2)),
        totalLoss: Number(totalLoss.toFixed(2)),
        netProfit: Number((totalProfit - totalLoss).toFixed(2)),
        largestWin: Number(largestWin.toFixed(2)),
        largestLoss: Number(largestLoss.toFixed(2)),
        averageWin: Number(averageWin.toFixed(2)),
        averageLoss: Number(averageLoss.toFixed(2)),
        profitFactor: Number(profitFactor.toFixed(2))
      }
    };
  }

  /**
   * 获取当前风险敞口
   */
  getRiskExposure(userId) {
    const openPositions = this.engine.getUserPositions(userId, 'OPEN');
    
    let totalExposure = 0;
    let totalUnrealizedPL = 0;
    const exposureBySymbol = {};
    
    for (const position of openPositions) {
      const marketData = this.engine.marketData.get(position.symbol);
      if (marketData) {
        const currentPrice = position.side === 'BUY' ? marketData.bid : marketData.ask;
        const exposure = position.volume * 100000 * currentPrice;
        
        totalExposure += exposure;
        totalUnrealizedPL += position.unrealizedPL || 0;
        
        if (!exposureBySymbol[position.symbol]) {
          exposureBySymbol[position.symbol] = {
            symbol: position.symbol,
            totalVolume: 0,
            totalExposure: 0,
            unrealizedPL: 0,
            positions: 0
          };
        }
        
        exposureBySymbol[position.symbol].totalVolume += position.volume;
        exposureBySymbol[position.symbol].totalExposure += exposure;
        exposureBySymbol[position.symbol].unrealizedPL += position.unrealizedPL || 0;
        exposureBySymbol[position.symbol].positions++;
      }
    }
    
    return {
      success: true,
      data: {
        totalExposure: Number(totalExposure.toFixed(2)),
        totalUnrealizedPL: Number(totalUnrealizedPL.toFixed(2)),
        openPositions: openPositions.length,
        exposureBySymbol: Object.values(exposureBySymbol)
      }
    };
  }

  /**
   * 获取服务状态
   */
  getStatus() {
    const engineStatus = this.engine.getEngineStatus();
    return {
      success: true,
      data: {
        ...engineStatus,
        service: 'TradingService',
        version: '1.0.0'
      }
    };
  }

  /**
   * 批量平仓（紧急情况）
   */
  closeAllPositions(userId, reason = 'Emergency Close') {
    const openPositions = this.engine.getUserPositions(userId, 'OPEN');
    const results = [];
    
    for (const position of openPositions) {
      const result = this.closePosition(position.id, reason);
      results.push({
        positionId: position.id,
        symbol: position.symbol,
        ...result
      });
    }
    
    return {
      success: true,
      data: {
        message: `已处理 ${results.length} 个持仓`,
        results
      }
    };
  }

  /**
   * 设置止损止盈
   */
  setStopLossAndTakeProfit(positionId, stopLoss, takeProfit) {
    const position = this.engine.positions.get(positionId);
    if (!position) {
      return { success: false, message: '持仓不存在' };
    }
    
    if (position.status !== 'OPEN') {
      return { success: false, message: '持仓已关闭' };
    }
    
    position.stopLoss = stopLoss;
    position.takeProfit = takeProfit;
    
    console.log(`🎯 已设置止损止盈 [${positionId}]: SL=${stopLoss}, TP=${takeProfit}`);
    
    return {
      success: true,
      message: '止损止盈已设置',
      data: { position }
    };
  }

  /**
   * 获取订单簿快照
   */
  getOrderBookSnapshot() {
    const buyOrders = [];
    const sellOrders = [];
    
    for (const order of this.engine.orders.values()) {
      if (order.status === 'PENDING') {
        if (order.side === 'BUY') {
          buyOrders.push(order);
        } else {
          sellOrders.push(order);
        }
      }
    }
    
    // 按价格排序
    buyOrders.sort((a, b) => (b.price || 0) - (a.price || 0));
    sellOrders.sort((a, b) => (a.price || 0) - (b.price || 0));
    
    return {
      success: true,
      data: {
        buyOrders: buyOrders.slice(0, 10), // 显示前10个
        sellOrders: sellOrders.slice(0, 10),
        timestamp: new Date().toISOString()
      }
    };
  }
}

module.exports = TradingService;