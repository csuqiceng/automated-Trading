'use client';

import { useEffect, useState } from 'react';
import { useAuthStore, useTradingStore } from '../../store';
import { userApi, marketApi } from '../../utils/api';
import { useWebSocket } from '../../utils/websocket';
import AccountSummary from '../../components/AccountSummary';
import MarketOverview from '../../components/MarketOverview';
import TradingPanel from '../../components/TradingPanel';
import OrderBook from '../../components/OrderBook';
import TradeHistory from '../../components/TradeHistory';
import Sidebar from '../../components/Sidebar';
import Header from '../../components/Header';

export default function Dashboard() {
  const { user, accounts, setAccounts, isAuthenticated } = useAuthStore();
  const { setMarketData } = useTradingStore();
  const { connect, subscribeMarket, subscribeTrades } = useWebSocket();
  
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated) {
      window.location.href = '/auth/login';
      return;
    }

    loadInitialData();
    initializeWebSocket();
  }, [isAuthenticated]);

  const loadInitialData = async () => {
    try {
      setIsLoading(true);
      
      // 加载用户账户信息
      try {
        const accountsResponse = await userApi.getAccounts();
        if (accountsResponse.success && accountsResponse.data) {
          setAccounts(accountsResponse.data.accounts);
        }
      } catch (accountError) {
        console.warn('账户信息加载失败:', accountError);
        // 使用演示账户信息
        const demoAccount = {
          id: 'demo_account',
          userId: user?.id || 'demo_user',
          accountType: 'DEMO',
          balance: 10000,
          equity: 10000,
          margin: 0,
          freeMargin: 10000,
          marginLevel: 0,
          currency: 'USD',
          leverage: 100,
          isActive: true
        };
        setAccounts([demoAccount]);
      }

      // 加载市场数据
      try {
        const marketResponse = await marketApi.getQuotes();
        if (marketResponse.success && marketResponse.data) {
          setMarketData(marketResponse.data.quotes);
        }
      } catch (marketError) {
        console.warn('市场数据加载失败:', marketError);
        // 使用模拟市场数据
        const mockMarketData = [
          {
            symbol: 'EURUSD',
            bid: 1.0850,
            ask: 1.0852,
            spread: 0.0002,
            timestamp: new Date().toISOString()
          },
          {
            symbol: 'GBPUSD',
            bid: 1.2650,
            ask: 1.2653,
            spread: 0.0003,
            timestamp: new Date().toISOString()
          },
          {
            symbol: 'USDJPY',
            bid: 149.25,
            ask: 149.28,
            spread: 0.03,
            timestamp: new Date().toISOString()
          }
        ];
        setMarketData(mockMarketData);
      }

    } catch (err: any) {
      setError('部分数据加载失败，正在使用演示数据');
      console.error('Dashboard data loading error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const initializeWebSocket = () => {
    try {
      const { token } = useAuthStore.getState();
      if (token) {
        connect(token);
        
        // 订阅主要货币对的实时数据
        const majorPairs = ['EURUSD', 'GBPUSD', 'USDJPY', 'USDCHF', 'AUDUSD', 'USDCAD'];
        subscribeMarket(majorPairs);
        
        // 订阅用户交易更新
        if (user?.id) {
          subscribeTrades(user.id);
        }
      }
    } catch (error) {
      console.warn('WebSocket 初始化失败:', error);
    }
  };

  if (!isAuthenticated) {
    return <div>重定向中...</div>;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-600">加载中...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 text-lg font-medium">{error}</div>
          <button 
            onClick={loadInitialData}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            重试
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="flex">
        {/* 侧边栏 */}
        <Sidebar />
        
        {/* 主内容区域 */}
        <div className="flex-1 ml-64">
          {/* 顶部导航 */}
          <Header />
          
          {/* 主内容 */}
          <main className="p-6">
            {/* 欢迎信息 */}
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-gray-900">
                欢迎回来, {user?.firstName || user?.username}!
              </h1>
              <p className="text-gray-600">
                今天是 {new Date().toLocaleDateString('zh-CN', { 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}
              </p>
            </div>

            {/* 账户概览 */}
            <div className="mb-6">
              <AccountSummary accounts={accounts} />
            </div>

            {/* 主要内容网格 */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* 左侧列 - 市场概览和交易面板 */}
              <div className="lg:col-span-2 space-y-6">
                <MarketOverview />
                <TradingPanel />
              </div>

              {/* 右侧列 - 订单薄和最近交易 */}
              <div className="space-y-6">
                <OrderBook />
                <TradeHistory />
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}