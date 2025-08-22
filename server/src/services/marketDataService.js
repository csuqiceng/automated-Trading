const EventEmitter = require('events');

/**
 * 实时行情数据接入服务
 * 负责从各种数据源获取实时市场数据
 */
class MarketDataService extends EventEmitter {
  constructor() {
    super();
    this.isRunning = false;
    this.dataSources = new Map();
    this.subscriptions = new Map(); // symbol -> subscribers
    this.latestData = new Map(); // symbol -> latest data
    this.dataInterval = null;
  }

  /**
   * 启动市场数据服务
   */
  start() {
    if (this.isRunning) return;
    
    this.isRunning = true;
    console.log('📈 实时行情数据服务已启动');
    
    // 初始化数据源
    this.initializeDataSources();
    
    // 启动数据更新循环
    this.startDataLoop();
    
    this.emit('service:started');
  }

  /**
   * 停止市场数据服务
   */
  stop() {
    if (!this.isRunning) return;
    
    this.isRunning = false;
    
    if (this.dataInterval) {
      clearInterval(this.dataInterval);
      this.dataInterval = null;
    }
    
    // 关闭所有数据源连接
    for (const [name, source] of this.dataSources) {
      if (source.disconnect) {
        source.disconnect();
      }
    }
    this.dataSources.clear();
    
    console.log('⏹️ 实时行情数据服务已停止');
    this.emit('service:stopped');
  }

  /**
   * 初始化数据源
   */
  initializeDataSources() {
    // 模拟数据源（用于演示）
    this.dataSources.set('simulator', {
      name: 'Market Data Simulator',
      type: 'simulator',
      status: 'connected',
      symbols: ['EURUSD', 'GBPUSD', 'USDJPY', 'USDCHF', 'AUDUSD', 'USDCAD'],
      generateData: this.generateSimulatedData.bind(this)
    });

    // 这里可以添加真实的数据源
    // 例如: Alpha Vantage, IEX Cloud, Polygon.io 等
    /*
    this.dataSources.set('alphavantage', {
      name: 'Alpha Vantage',
      type: 'api',
      status: 'disconnected',
      apiKey: process.env.ALPHA_VANTAGE_API_KEY,
      baseUrl: 'https://www.alphavantage.co/query',
      connect: this.connectAlphaVantage.bind(this)
    });
    */

    console.log(`✅ 已初始化 ${this.dataSources.size} 个数据源`);
  }

  /**
   * 启动数据更新循环
   */
  startDataLoop() {
    // 每秒更新一次数据
    this.dataInterval = setInterval(() => {
      this.updateMarketData();
    }, 1000);
  }

  /**
   * 更新市场数据
   */
  updateMarketData() {
    if (!this.isRunning) return;

    for (const [sourceName, source] of this.dataSources) {
      if (source.status === 'connected') {
        try {
          if (source.generateData) {
            const data = source.generateData();
            this.processMarketData(sourceName, data);
          }
        } catch (error) {
          console.error(`❌ 数据源错误 [${sourceName}]:`, error.message);
          this.emit('datasource:error', { sourceName, error });
        }
      }
    }
  }

  /**
   * 处理市场数据
   */
  processMarketData(sourceName, dataArray) {
    for (const data of dataArray) {
      const { symbol } = data;
      
      // 更新最新数据
      this.latestData.set(symbol, {
        ...data,
        source: sourceName,
        timestamp: new Date().toISOString()
      });

      // 通知订阅者
      this.notifySubscribers(symbol, data);
    }
  }

  /**
   * 通知订阅者
   */
  notifySubscribers(symbol, data) {
    const subscribers = this.subscriptions.get(symbol);
    if (subscribers && subscribers.size > 0) {
      this.emit('market:update', { symbol, data });
      
      // 可以在这里发送WebSocket消息给前端
      // io.to('market-data').emit('market-update', { symbol, data });
    }
  }

  /**
   * 生成模拟数据
   */
  generateSimulatedData() {
    const baseRates = {
      'EURUSD': 1.0850,
      'GBPUSD': 1.2650,
      'USDJPY': 149.80,
      'USDCHF': 0.8920,
      'AUDUSD': 0.6520,
      'USDCAD': 1.3580
    };

    const data = [];
    
    for (const [symbol, baseRate] of Object.entries(baseRates)) {
      // 生成随机波动
      const volatility = 0.001; // 0.1% 波动率
      const change = (Math.random() - 0.5) * 2 * volatility;
      const newRate = baseRate * (1 + change);
      
      // 计算买卖价差
      const spread = baseRate * 0.00002; // 2个点差
      const bid = Number((newRate - spread/2).toFixed(5));
      const ask = Number((newRate + spread/2).toFixed(5));
      
      data.push({
        symbol,
        bid,
        ask,
        spread: Number((ask - bid).toFixed(5)),
        volume: Math.floor(Math.random() * 1000000) + 100000,
        change: Number((change * 100).toFixed(4)),
        changePercent: `${change >= 0 ? '+' : ''}${(change * 100).toFixed(2)}%`
      });
    }

    return data;
  }

  /**
   * 订阅市场数据
   */
  subscribe(symbol, subscriberId) {
    if (!this.subscriptions.has(symbol)) {
      this.subscriptions.set(symbol, new Set());
    }
    
    this.subscriptions.get(symbol).add(subscriberId);
    console.log(`📊 订阅市场数据: ${symbol} (订阅者: ${subscriberId})`);
    
    // 立即发送最新数据
    const latestData = this.latestData.get(symbol);
    if (latestData) {
      this.emit('market:update', { symbol, data: latestData });
    }
    
    return { success: true, message: `已订阅 ${symbol}` };
  }

  /**
   * 取消订阅市场数据
   */
  unsubscribe(symbol, subscriberId) {
    const subscribers = this.subscriptions.get(symbol);
    if (subscribers) {
      subscribers.delete(subscriberId);
      
      // 如果没有订阅者了，可以考虑停止该品种的数据获取
      if (subscribers.size === 0) {
        this.subscriptions.delete(symbol);
      }
    }
    
    console.log(`📊 取消订阅市场数据: ${symbol} (订阅者: ${subscriberId})`);
    return { success: true, message: `已取消订阅 ${symbol}` };
  }

  /**
   * 获取实时报价
   */
  getQuote(symbol) {
    const data = this.latestData.get(symbol);
    if (!data) {
      return {
        success: false,
        message: `没有 ${symbol} 的数据`
      };
    }

    return {
      success: true,
      data
    };
  }

  /**
   * 获取多个品种的报价
   */
  getQuotes(symbols) {
    const quotes = [];
    
    for (const symbol of symbols) {
      const data = this.latestData.get(symbol);
      if (data) {
        quotes.push(data);
      }
    }

    return {
      success: true,
      data: quotes
    };
  }

  /**
   * 获取所有可用报价
   */
  getAllQuotes() {
    const quotes = Array.from(this.latestData.values());
    return {
      success: true,
      data: quotes
    };
  }

  /**
   * 获取市场概览
   */
  getMarketOverview() {
    const overview = [];
    
    for (const [symbol, data] of this.latestData) {
      overview.push({
        symbol,
        price: (data.bid + data.ask) / 2,
        change: data.change,
        changePercent: data.changePercent,
        bid: data.bid,
        ask: data.ask,
        volume: data.volume,
        timestamp: data.timestamp
      });
    }

    return {
      success: true,
      data: overview
    };
  }

  /**
   * 获取历史数据 (模拟)
   */
  getHistoryData(symbol, timeframe = '1m', limit = 100) {
    const currentData = this.latestData.get(symbol);
    if (!currentData) {
      return {
        success: false,
        message: `没有 ${symbol} 的数据`
      };
    }

    const history = [];
    const currentPrice = (currentData.bid + currentData.ask) / 2;
    let price = currentPrice;
    
    // 生成模拟历史数据
    for (let i = limit; i > 0; i--) {
      const timestamp = new Date(Date.now() - i * 60 * 1000); // 每分钟一个点
      
      // 随机波动
      const change = (Math.random() - 0.5) * 0.002; // 0.2% 波动
      price = price * (1 + change);
      
      const high = price * (1 + Math.random() * 0.001);
      const low = price * (1 - Math.random() * 0.001);
      
      history.push({
        timestamp: timestamp.toISOString(),
        open: Number(price.toFixed(5)),
        high: Number(high.toFixed(5)),
        low: Number(low.toFixed(5)),
        close: Number(price.toFixed(5)),
        volume: Math.floor(Math.random() * 100000) + 10000
      });
    }

    return {
      success: true,
      data: {
        symbol,
        timeframe,
        history
      }
    };
  }

  /**
   * 获取数据源状态
   */
  getDataSourcesStatus() {
    const sources = [];
    
    for (const [name, source] of this.dataSources) {
      sources.push({
        name: source.name,
        type: source.type,
        status: source.status,
        symbols: source.symbols || []
      });
    }

    return {
      success: true,
      data: sources
    };
  }

  /**
   * 获取服务状态
   */
  getServiceStatus() {
    return {
      success: true,
      data: {
        isRunning: this.isRunning,
        dataSourcesCount: this.dataSources.size,
        subscriptionsCount: this.subscriptions.size,
        symbolsCount: this.latestData.size,
        uptime: this.isRunning ? Date.now() - this.startTime : 0
      }
    };
  }

  /**
   * 连接 Alpha Vantage API (示例)
   */
  /*
  async connectAlphaVantage() {
    try {
      const source = this.dataSources.get('alphavantage');
      if (!source.apiKey) {
        throw new Error('Alpha Vantage API密钥未配置');
      }
      
      // 测试连接
      const response = await fetch(`${source.baseUrl}?function=CURRENCY_EXCHANGE_RATE&from_currency=USD&to_currency=EUR&apikey=${source.apiKey}`);
      const data = await response.json();
      
      if (data['Error Message']) {
        throw new Error(data['Error Message']);
      }
      
      source.status = 'connected';
      console.log('✅ Alpha Vantage API 连接成功');
      
    } catch (error) {
      console.error('❌ Alpha Vantage API 连接失败:', error.message);
      source.status = 'error';
    }
  }
  */
}

module.exports = MarketDataService;