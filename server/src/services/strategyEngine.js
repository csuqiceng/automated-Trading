const EventEmitter = require('events');

/**
 * 交易策略引擎
 * 负责管理和执行交易策略
 */
class StrategyEngine extends EventEmitter {
  constructor() {
    super();
    this.strategies = new Map(); // 存储活跃策略
    this.marketData = new Map(); // 存储市场数据
    this.isRunning = false;
    this.tickInterval = null;
  }

  /**
   * 启动策略引擎
   */
  start() {
    if (this.isRunning) return;
    
    this.isRunning = true;
    console.log('🚀 交易策略引擎已启动');
    
    // 每秒执行一次策略检查
    this.tickInterval = setInterval(() => {
      this.processTick();
    }, 1000);
    
    this.emit('engine:started');
  }

  /**
   * 停止策略引擎
   */
  stop() {
    if (!this.isRunning) return;
    
    this.isRunning = false;
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
    
    console.log('⏹️ 交易策略引擎已停止');
    this.emit('engine:stopped');
  }

  /**
   * 添加策略
   */
  addStrategy(strategyId, config) {
    try {
      const strategy = this.createStrategy(strategyId, config);
      this.strategies.set(strategyId, strategy);
      
      console.log(`✅ 策略已添加: ${strategyId}`);
      this.emit('strategy:added', { strategyId, strategy });
      
      return strategy;
    } catch (error) {
      console.error(`❌ 添加策略失败: ${strategyId}`, error.message);
      throw error;
    }
  }

  /**
   * 移除策略
   */
  removeStrategy(strategyId) {
    if (this.strategies.has(strategyId)) {
      const strategy = this.strategies.get(strategyId);
      strategy.status = 'STOPPED';
      this.strategies.delete(strategyId);
      
      console.log(`🗑️ 策略已移除: ${strategyId}`);
      this.emit('strategy:removed', { strategyId });
    }
  }

  /**
   * 启用/停用策略
   */
  toggleStrategy(strategyId, active) {
    const strategy = this.strategies.get(strategyId);
    if (!strategy) {
      throw new Error(`策略不存在: ${strategyId}`);
    }
    
    strategy.status = active ? 'ACTIVE' : 'PAUSED';
    console.log(`🔄 策略状态更新: ${strategyId} -> ${strategy.status}`);
    
    this.emit('strategy:toggled', { strategyId, active, strategy });
  }

  /**
   * 更新市场数据
   */
  updateMarketData(symbol, data) {
    this.marketData.set(symbol, {
      ...data,
      timestamp: new Date()
    });
    
    this.emit('market:updated', { symbol, data });
  }

  /**
   * 创建策略实例
   */
  createStrategy(strategyId, config) {
    const strategyTypes = {
      'simple_ma': this.createSimpleMAStrategy,
      'rsi_scalping': this.createRSIScalpingStrategy,
      'breakout': this.createBreakoutStrategy,
      'grid_trading': this.createGridTradingStrategy
    };

    const createFunction = strategyTypes[config.type];
    if (!createFunction) {
      throw new Error(`不支持的策略类型: ${config.type}`);
    }

    return createFunction.call(this, strategyId, config);
  }

  /**
   * 简单移动平均线策略
   */
  createSimpleMAStrategy(strategyId, config) {
    return {
      id: strategyId,
      type: 'simple_ma',
      status: 'ACTIVE',
      config,
      state: {
        prices: [],
        lastSignal: null,
        performance: {
          totalTrades: 0,
          winningTrades: 0,
          totalProfit: 0
        }
      },
      
      process: (marketData) => {
        const { symbol, bid, ask } = marketData;
        const price = (bid + ask) / 2;
        
        // 保存价格历史
        this.state.prices.push(price);
        if (this.state.prices.length > config.maPeriod) {
          this.state.prices.shift();
        }
        
        // 计算移动平均线
        if (this.state.prices.length >= config.maPeriod) {
          const ma = this.state.prices.reduce((sum, p) => sum + p, 0) / this.state.prices.length;
          
          let signal = null;
          
          // 生成交易信号
          if (price > ma * (1 + config.threshold / 100) && this.state.lastSignal !== 'BUY') {
            signal = {
              type: 'BUY',
              symbol,
              price: ask,
              reason: `价格 ${price.toFixed(4)} 突破MA ${ma.toFixed(4)}`
            };
            this.state.lastSignal = 'BUY';
          } else if (price < ma * (1 - config.threshold / 100) && this.state.lastSignal !== 'SELL') {
            signal = {
              type: 'SELL',
              symbol,
              price: bid,
              reason: `价格 ${price.toFixed(4)} 跌破MA ${ma.toFixed(4)}`
            };
            this.state.lastSignal = 'SELL';
          }
          
          return signal;
        }
        
        return null;
      }
    };
  }

  /**
   * RSI剥头皮策略
   */
  createRSIScalpingStrategy(strategyId, config) {
    return {
      id: strategyId,
      type: 'rsi_scalping',
      status: 'ACTIVE',
      config,
      state: {
        prices: [],
        gains: [],
        losses: [],
        rsi: 50,
        performance: {
          totalTrades: 0,
          winningTrades: 0,
          totalProfit: 0
        }
      },
      
      process: (marketData) => {
        const { symbol, bid, ask } = marketData;
        const price = (bid + ask) / 2;
        
        if (this.state.prices.length > 0) {
          const change = price - this.state.prices[this.state.prices.length - 1];
          
          if (change > 0) {
            this.state.gains.push(change);
            this.state.losses.push(0);
          } else {
            this.state.gains.push(0);
            this.state.losses.push(Math.abs(change));
          }
          
          // 保持RSI周期长度
          if (this.state.gains.length > config.rsiPeriod) {
            this.state.gains.shift();
            this.state.losses.shift();
          }
          
          // 计算RSI
          if (this.state.gains.length >= config.rsiPeriod) {
            const avgGain = this.state.gains.reduce((sum, g) => sum + g, 0) / config.rsiPeriod;
            const avgLoss = this.state.losses.reduce((sum, l) => sum + l, 0) / config.rsiPeriod;
            
            if (avgLoss !== 0) {
              const rs = avgGain / avgLoss;
              this.state.rsi = 100 - (100 / (1 + rs));
            }
            
            // 生成交易信号
            if (this.state.rsi <= config.oversoldLevel) {
              return {
                type: 'BUY',
                symbol,
                price: ask,
                reason: `RSI超卖 ${this.state.rsi.toFixed(2)}`
              };
            } else if (this.state.rsi >= config.overboughtLevel) {
              return {
                type: 'SELL',
                symbol,
                price: bid,
                reason: `RSI超买 ${this.state.rsi.toFixed(2)}`
              };
            }
          }
        }
        
        this.state.prices.push(price);
        if (this.state.prices.length > config.rsiPeriod + 1) {
          this.state.prices.shift();
        }
        
        return null;
      }
    };
  }

  /**
   * 突破策略
   */
  createBreakoutStrategy(strategyId, config) {
    return {
      id: strategyId,
      type: 'breakout',
      status: 'ACTIVE',
      config,
      state: {
        highs: [],
        lows: [],
        resistance: null,
        support: null,
        performance: {
          totalTrades: 0,
          winningTrades: 0,
          totalProfit: 0
        }
      },
      
      process: (marketData) => {
        const { symbol, bid, ask } = marketData;
        const high = ask;
        const low = bid;
        
        // 记录高低点
        this.state.highs.push(high);
        this.state.lows.push(low);
        
        if (this.state.highs.length > config.lookbackPeriod) {
          this.state.highs.shift();
          this.state.lows.shift();
        }
        
        if (this.state.highs.length >= config.lookbackPeriod) {
          // 计算阻力位和支撑位
          this.state.resistance = Math.max(...this.state.highs);
          this.state.support = Math.min(...this.state.lows);
          
          // 突破阻力位 - 买入信号
          if (ask > this.state.resistance * (1 + config.breakoutThreshold / 100)) {
            return {
              type: 'BUY',
              symbol,
              price: ask,
              reason: `突破阻力位 ${this.state.resistance.toFixed(4)}`
            };
          }
          
          // 跌破支撑位 - 卖出信号
          if (bid < this.state.support * (1 - config.breakoutThreshold / 100)) {
            return {
              type: 'SELL',
              symbol,
              price: bid,
              reason: `跌破支撑位 ${this.state.support.toFixed(4)}`
            };
          }
        }
        
        return null;
      }
    };
  }

  /**
   * 网格交易策略
   */
  createGridTradingStrategy(strategyId, config) {
    return {
      id: strategyId,
      type: 'grid_trading',
      status: 'ACTIVE',
      config,
      state: {
        gridLevels: [],
        positions: [],
        basePrice: null,
        performance: {
          totalTrades: 0,
          winningTrades: 0,
          totalProfit: 0
        }
      },
      
      init: function(currentPrice) {
        this.state.basePrice = currentPrice;
        this.state.gridLevels = [];
        
        // 创建网格等级
        for (let i = -config.gridLevels; i <= config.gridLevels; i++) {
          const level = currentPrice * (1 + (i * config.gridSpacing / 100));
          this.state.gridLevels.push({
            level,
            type: i > 0 ? 'SELL' : 'BUY',
            executed: false
          });
        }
      },
      
      process: (marketData) => {
        const { symbol, bid, ask } = marketData;
        const currentPrice = (bid + ask) / 2;
        
        // 初始化网格
        if (!this.state.basePrice) {
          this.init(currentPrice);
        }
        
        // 检查是否触发网格交易
        for (const grid of this.state.gridLevels) {
          if (!grid.executed) {
            if (grid.type === 'BUY' && bid <= grid.level) {
              grid.executed = true;
              return {
                type: 'BUY',
                symbol,
                price: grid.level,
                volume: config.gridVolume,
                reason: `网格买入 ${grid.level.toFixed(4)}`
              };
            } else if (grid.type === 'SELL' && ask >= grid.level) {
              grid.executed = true;
              return {
                type: 'SELL',
                symbol,
                price: grid.level,
                volume: config.gridVolume,
                reason: `网格卖出 ${grid.level.toFixed(4)}`
              };
            }
          }
        }
        
        return null;
      }
    };
  }

  /**
   * 处理每个tick
   */
  processTick() {
    if (!this.isRunning || this.strategies.size === 0) return;
    
    // 为每个策略处理市场数据
    for (const [strategyId, strategy] of this.strategies) {
      if (strategy.status !== 'ACTIVE') continue;
      
      try {
        // 获取策略关注的市场数据
        const symbol = strategy.config.symbol || 'EURUSD';
        const marketData = this.marketData.get(symbol);
        
        if (marketData) {
          const signal = strategy.process(marketData);
          
          if (signal) {
            console.log(`📈 策略信号 [${strategyId}]:`, signal);
            this.emit('signal:generated', {
              strategyId,
              signal,
              strategy: strategy.type
            });
          }
        }
      } catch (error) {
        console.error(`❌ 策略执行错误 [${strategyId}]:`, error.message);
        this.emit('strategy:error', { strategyId, error });
      }
    }
  }

  /**
   * 获取策略状态
   */
  getStrategyStatus(strategyId) {
    return this.strategies.get(strategyId);
  }

  /**
   * 获取所有策略
   */
  getAllStrategies() {
    const result = {};
    for (const [id, strategy] of this.strategies) {
      result[id] = {
        id: strategy.id,
        type: strategy.type,
        status: strategy.status,
        config: strategy.config,
        performance: strategy.state.performance
      };
    }
    return result;
  }

  /**
   * 获取引擎状态
   */
  getEngineStatus() {
    return {
      isRunning: this.isRunning,
      strategiesCount: this.strategies.size,
      marketDataCount: this.marketData.size,
      uptime: this.isRunning ? Date.now() - this.startTime : 0
    };
  }
}

module.exports = StrategyEngine;