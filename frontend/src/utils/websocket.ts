import { io, Socket } from 'socket.io-client';
import { useTradingStore } from '../store';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3001';

class WebSocketManager {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;

  connect(token?: string) {
    if (this.socket?.connected) {
      return this.socket;
    }

    this.socket = io(WS_URL, {
      auth: token ? { token } : undefined,
      transports: ['websocket'],
    });

    this.setupEventListeners();
    return this.socket;
  }

  private setupEventListeners() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('WebSocket 连接成功');
      this.reconnectAttempts = 0;
    });

    this.socket.on('disconnect', (reason) => {
      console.log('WebSocket 断开连接:', reason);
      this.handleReconnect();
    });

    this.socket.on('connect_error', (error) => {
      console.error('WebSocket 连接错误:', error);
      this.handleReconnect();
    });

    // 实时行情数据
    this.socket.on('market-update', (data) => {
      const { symbol, bid, ask } = data;
      useTradingStore.getState().updateQuote(symbol, bid, ask);
    });

    // 交易更新
    this.socket.on('trade-update', (data) => {
      console.log('交易更新:', data);
      // 可以在这里更新交易状态
    });

    // 订单更新
    this.socket.on('order-update', (data) => {
      console.log('订单更新:', data);
      // 可以在这里更新订单状态
    });
  }

  private handleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('WebSocket 重连失败，已达到最大重试次数');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
    
    setTimeout(() => {
      console.log(`尝试重连 WebSocket (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      this.socket?.connect();
    }, delay);
  }

  // 订阅市场数据
  subscribeToMarket(symbols: string[]) {
    if (this.socket?.connected) {
      this.socket.emit('subscribe-market', symbols);
      console.log('订阅市场数据:', symbols);
    }
  }

  // 订阅用户交易更新
  subscribeToTrades(userId: string) {
    if (this.socket?.connected) {
      this.socket.emit('subscribe-trades', userId);
      console.log('订阅交易更新:', userId);
    }
  }

  // 取消订阅
  unsubscribeFromMarket() {
    if (this.socket?.connected) {
      this.socket.emit('unsubscribe-market');
    }
  }

  unsubscribeFromTrades() {
    if (this.socket?.connected) {
      this.socket.emit('unsubscribe-trades');
    }
  }

  // 断开连接
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.reconnectAttempts = 0;
    }
  }

  // 获取连接状态
  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  // 发送消息
  emit(event: string, data?: any) {
    if (this.socket?.connected) {
      this.socket.emit(event, data);
    }
  }

  // 监听消息
  on(event: string, callback: (...args: any[]) => void) {
    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  // 移除监听器
  off(event: string, callback?: (...args: any[]) => void) {
    if (this.socket) {
      this.socket.off(event, callback);
    }
  }
}

// 创建单例实例
export const wsManager = new WebSocketManager();

// React Hook for WebSocket
export const useWebSocket = () => {
  const connectWebSocket = (token?: string) => {
    return wsManager.connect(token);
  };

  const disconnectWebSocket = () => {
    wsManager.disconnect();
  };

  const subscribeMarket = (symbols: string[]) => {
    wsManager.subscribeToMarket(symbols);
  };

  const subscribeTrades = (userId: string) => {
    wsManager.subscribeToTrades(userId);
  };

  const isConnected = () => {
    return wsManager.isConnected();
  };

  return {
    connect: connectWebSocket,
    disconnect: disconnectWebSocket,
    subscribeMarket,
    subscribeTrades,
    isConnected,
    emit: wsManager.emit.bind(wsManager),
    on: wsManager.on.bind(wsManager),
    off: wsManager.off.bind(wsManager),
  };
};