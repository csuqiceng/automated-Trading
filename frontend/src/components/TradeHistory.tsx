'use client';

import { useEffect, useState } from 'react';
import { useAuthStore } from '../store';
import { tradingApi } from '../utils/api';
import { ArrowUpIcon, ArrowDownIcon } from '@heroicons/react/24/solid';

interface Trade {
  id: string;
  symbol: string;
  type: string;
  volume: number;
  openPrice: number;
  closePrice?: number;
  openTime: string;
  closeTime?: string;
  profit?: number;
  status: string;
  account?: {
    currency: string;
  };
}

export default function TradeHistory() {
  const { isAuthenticated } = useAuthStore();
  const [trades, setTrades] = useState<Trade[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      loadTrades();
    }
  }, [isAuthenticated]);

  const loadTrades = async () => {
    try {
      setIsLoading(true);
      setError('');
      
      try {
        const response = await tradingApi.getTrades({ limit: 10 });
        
        if (response.success && response.data) {
          setTrades(response.data.trades);
        }
      } catch (apiError) {
        console.warn('Trades API 调用失败:', apiError);
        // 使用演示数据作为降级方案
        const mockTrades = [
          {
            id: 'demo_trade_1',
            symbol: 'EURUSD',
            type: 'BUY',
            volume: 0.01,
            openPrice: 1.0850,
            closePrice: 1.0870,
            openTime: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
            closeTime: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
            profit: 20.00,
            status: 'CLOSED',
            account: { currency: 'USD' }
          },
          {
            id: 'demo_trade_2',
            symbol: 'GBPUSD',
            type: 'SELL',
            volume: 0.02,
            openPrice: 1.2700,
            openTime: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
            profit: -15.50,
            status: 'OPEN',
            account: { currency: 'USD' }
          },
          {
            id: 'demo_trade_3',
            symbol: 'USDJPY',
            type: 'BUY',
            volume: 0.01,
            openPrice: 149.20,
            closePrice: 149.45,
            openTime: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
            closeTime: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
            profit: 12.75,
            status: 'CLOSED',
            account: { currency: 'USD' }
          }
        ];
        setTrades(mockTrades);
        setError('正在使用演示数据');
      }
    } catch (err: any) {
      setError('加载交易历史失败');
      console.error('Trades loading error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const formatTradeType = (type: string) => {
    return type === 'BUY' ? '买入' : '卖出';
  };

  const getTradeTypeColor = (type: string) => {
    return type === 'BUY' ? 'text-green-600' : 'text-red-600';
  };

  const formatProfit = (profit: number | undefined, currency: string = 'USD') => {
    if (profit === undefined || profit === null) return '--';
    
    const isProfit = profit >= 0;
    const formatted = Math.abs(profit).toFixed(2);
    
    return (
      <span className={`flex items-center ${isProfit ? 'text-green-600' : 'text-red-600'}`}>
        {isProfit ? <ArrowUpIcon className="w-3 h-3 mr-1" /> : <ArrowDownIcon className="w-3 h-3 mr-1" />}
        {isProfit ? '+' : '-'}${formatted}
      </span>
    );
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      'OPEN': { label: '持仓中', color: 'bg-blue-100 text-blue-800' },
      'CLOSED': { label: '已平仓', color: 'bg-gray-100 text-gray-800' },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || { 
      label: status, 
      color: 'bg-gray-100 text-gray-800' 
    };

    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${config.color}`}>
        {config.label}
      </span>
    );
  };

  const displayTrades = showAll ? trades : trades.slice(0, 5);

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900">最近交易</h3>
          <button
            onClick={loadTrades}
            className="text-sm text-blue-600 hover:text-blue-500"
          >
            刷新
          </button>
        </div>
      </div>
      
      <div className="p-6">
        {error && (
          <div className="mb-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-500 mt-2">加载中...</p>
          </div>
        ) : trades.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500">暂无交易记录</p>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {displayTrades.map((trade) => (
                <div key={trade.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-medium text-gray-900">{trade.symbol}</span>
                        <span className={`text-sm font-medium ${getTradeTypeColor(trade.type)}`}>
                          {formatTradeType(trade.type)}
                        </span>
                        {getStatusBadge(trade.status)}
                      </div>
                      
                      <div className="mt-2 text-sm text-gray-600">
                        <div className="flex items-center space-x-4">
                          <span>数量: {trade.volume} 手</span>
                          <span>开仓价: {trade.openPrice.toFixed(4)}</span>
                          {trade.closePrice && (
                            <span>平仓价: {trade.closePrice.toFixed(4)}</span>
                          )}
                        </div>
                      </div>
                      
                      <div className="mt-1 text-xs text-gray-500">
                        开仓时间: {new Date(trade.openTime).toLocaleString('zh-CN')}
                        {trade.closeTime && (
                          <span className="ml-4">
                            平仓时间: {new Date(trade.closeTime).toLocaleString('zh-CN')}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="ml-4 text-right">
                      <div className="text-sm font-medium">
                        {formatProfit(trade.profit, trade.account?.currency)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {trades.length > 5 && (
              <div className="mt-4 text-center">
                <button
                  onClick={() => setShowAll(!showAll)}
                  className="text-sm text-blue-600 hover:text-blue-500"
                >
                  {showAll ? '显示更少' : `查看全部 (${trades.length})`}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}