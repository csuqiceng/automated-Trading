const StrategyEngine = require('./strategyEngine');

/**
 * 策略管理服务
 * 负责策略的CRUD操作和执行管理
 */
class StrategyService {
  constructor() {
    this.engine = new StrategyEngine();
    this.setupEngineListeners();
  }

  /**
   * 设置引擎事件监听
   */
  setupEngineListeners() {
    // 策略信号处理
    this.engine.on('signal:generated', ({ strategyId, signal, strategy }) => {
      console.log(`🎯 收到交易信号 [${strategy}]:`, signal);
      // 这里可以集成实际的交易执行逻辑
      this.executeSignal(signal, strategyId);
    });

    // 策略错误处理
    this.engine.on('strategy:error', ({ strategyId, error }) => {
      console.error(`⚠️ 策略错误 [${strategyId}]:`, error.message);
      // 可以发送通知或记录日志
    });

    // 引擎状态变化
    this.engine.on('engine:started', () => {
      console.log('✅ 策略引擎已启动');
    });

    this.engine.on('engine:stopped', () => {
      console.log('⏹️ 策略引擎已停止');
    });
  }

  /**
   * 启动策略服务
   */
  start() {
    this.engine.start();
    return { success: true, message: '策略服务已启动' };
  }

  /**
   * 停止策略服务
   */
  stop() {
    this.engine.stop();
    return { success: true, message: '策略服务已停止' };
  }

  /**
   * 创建新策略
   */
  createStrategy(strategyData) {
    try {
      const { name, type, config } = strategyData;
      
      // 验证策略配置
      this.validateStrategyConfig(type, config);
      
      // 生成策略ID
      const strategyId = `strategy_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // 创建策略
      const strategy = this.engine.addStrategy(strategyId, {
        name,
        type,
        ...config
      });

      return {
        success: true,
        data: {
          id: strategyId,
          name,
          type,
          status: strategy.status,
          config: strategy.config
        }
      };
    } catch (error) {
      return {
        success: false,
        message: error.message
      };
    }
  }

  /**
   * 验证策略配置
   */
  validateStrategyConfig(type, config) {
    const validationRules = {
      'simple_ma': (cfg) => {
        if (!cfg.maPeriod || cfg.maPeriod < 1) throw new Error('MA周期必须大于0');
        if (!cfg.threshold || cfg.threshold <= 0) throw new Error('阈值必须大于0');
        if (!cfg.symbol) throw new Error('必须指定交易品种');
      },
      
      'rsi_scalping': (cfg) => {
        if (!cfg.rsiPeriod || cfg.rsiPeriod < 1) throw new Error('RSI周期必须大于0');
        if (!cfg.overboughtLevel || cfg.overboughtLevel <= 50) throw new Error('超买水平必须大于50');
        if (!cfg.oversoldLevel || cfg.oversoldLevel >= 50) throw new Error('超卖水平必须小于50');
        if (!cfg.symbol) throw new Error('必须指定交易品种');
      },
      
      'breakout': (cfg) => {
        if (!cfg.lookbackPeriod || cfg.lookbackPeriod < 1) throw new Error('回看周期必须大于0');
        if (!cfg.breakoutThreshold || cfg.breakoutThreshold <= 0) throw new Error('突破阈值必须大于0');
        if (!cfg.symbol) throw new Error('必须指定交易品种');
      },
      
      'grid_trading': (cfg) => {
        if (!cfg.gridLevels || cfg.gridLevels < 1) throw new Error('网格层数必须大于0');
        if (!cfg.gridSpacing || cfg.gridSpacing <= 0) throw new Error('网格间距必须大于0');
        if (!cfg.gridVolume || cfg.gridVolume <= 0) throw new Error('网格交易量必须大于0');
        if (!cfg.symbol) throw new Error('必须指定交易品种');
      }
    };

    const validator = validationRules[type];
    if (!validator) {
      throw new Error(`不支持的策略类型: ${type}`);
    }

    validator(config);
  }

  /**
   * 获取策略列表
   */
  getStrategies() {
    const strategies = this.engine.getAllStrategies();
    return {
      success: true,
      data: Object.values(strategies)
    };
  }

  /**
   * 获取策略详情
   */
  getStrategy(strategyId) {
    const strategy = this.engine.getStrategyStatus(strategyId);
    if (!strategy) {
      return {
        success: false,
        message: '策略不存在'
      };
    }

    return {
      success: true,
      data: strategy
    };
  }

  /**
   * 更新策略状态
   */
  updateStrategyStatus(strategyId, status) {
    try {
      const active = status === 'ACTIVE';
      this.engine.toggleStrategy(strategyId, active);
      
      return {
        success: true,
        message: `策略已${active ? '启用' : '暂停'}`
      };
    } catch (error) {
      return {
        success: false,
        message: error.message
      };
    }
  }

  /**
   * 删除策略
   */
  deleteStrategy(strategyId) {
    try {
      this.engine.removeStrategy(strategyId);
      return {
        success: true,
        message: '策略已删除'
      };
    } catch (error) {
      return {
        success: false,
        message: error.message
      };
    }
  }

  /**
   * 更新市场数据
   */
  updateMarketData(symbol, data) {
    this.engine.updateMarketData(symbol, data);
  }

  /**
   * 执行交易信号
   */
  executeSignal(signal, strategyId) {
    // 这里集成实际的交易执行逻辑
    // 目前只是模拟执行
    console.log(`🔄 模拟执行交易信号:`, {
      strategy: strategyId,
      type: signal.type,
      symbol: signal.symbol,
      price: signal.price,
      reason: signal.reason
    });

    // 可以在这里调用交易API
    // 例如: await tradingAPI.createOrder(signal);
    
    return {
      success: true,
      orderId: `order_${Date.now()}`,
      message: '交易信号已执行'
    };
  }

  /**
   * 获取预定义策略模板
   */
  getStrategyTemplates() {
    return {
      success: true,
      data: [
        {
          type: 'simple_ma',
          name: '简单移动平均线',
          description: '基于移动平均线的趋势跟踪策略',
          defaultConfig: {
            maPeriod: 20,
            threshold: 0.1,
            symbol: 'EURUSD'
          }
        },
        {
          type: 'rsi_scalping',
          name: 'RSI剥头皮',
          description: '基于RSI指标的短线交易策略',
          defaultConfig: {
            rsiPeriod: 14,
            overboughtLevel: 70,
            oversoldLevel: 30,
            symbol: 'EURUSD'
          }
        },
        {
          type: 'breakout',
          name: '突破策略',
          description: '基于支撑阻力位突破的交易策略',
          defaultConfig: {
            lookbackPeriod: 20,
            breakoutThreshold: 0.05,
            symbol: 'EURUSD'
          }
        },
        {
          type: 'grid_trading',
          name: '网格交易',
          description: '在震荡市场中的网格交易策略',
          defaultConfig: {
            gridLevels: 5,
            gridSpacing: 0.1,
            gridVolume: 0.01,
            symbol: 'EURUSD'
          }
        }
      ]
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
        service: 'StrategyService',
        version: '1.0.0'
      }
    };
  }
}

module.exports = StrategyService;