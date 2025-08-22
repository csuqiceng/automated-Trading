'use client';

import { useEffect, useState } from 'react';
import { useAuthStore } from '../store';
import { tradingApi } from '../utils/api';
import { XMarkIcon } from '@heroicons/react/24/outline';

interface Order {
  id: string;
  symbol: string;
  type: string;
  side: string;
  volume: number;
  price?: number;
  status: string;
  createdAt: string;
}

export default function OrderBook() {
  const { isAuthenticated } = useAuthStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      loadOrders();
    }
  }, [isAuthenticated]);

  const loadOrders = async () => {
    try {
      setIsLoading(true);
      setError('');
      
      try {
        const response = await tradingApi.getOrders('PENDING');
        
        if (response.success && response.data) {
          setOrders(response.data.orders);
        }
      } catch (apiError) {
        console.warn('Orders API 调用失败:', apiError);
        // 使用演示数据作为降级方案
        const mockOrders = [
          {
            id: 'demo_order_1',
            symbol: 'EURUSD',
            type: 'LIMIT',
            side: 'BUY',
            volume: 0.01,
            price: 1.0800,
            status: 'PENDING',
            createdAt: new Date().toISOString()
          },
          {
            id: 'demo_order_2',
            symbol: 'GBPUSD',
            type: 'LIMIT',
            side: 'SELL',
            volume: 0.02,
            price: 1.2700,
            status: 'PENDING',
            createdAt: new Date(Date.now() - 1000 * 60 * 5).toISOString()
          }
        ];
        setOrders(mockOrders);
        setError('正在使用演示数据');
      }
    } catch (err: any) {
      setError('加载订单失败');
      console.error('Orders loading error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      const response = await tradingApi.cancelOrder(orderId);
      
      if (response.success) {
        setOrders(orders.filter(order => order.id !== orderId));
      }
    } catch (err: any) {
      setError(err.response?.data?.message || '取消订单失败');
    }
  };

  const formatOrderType = (type: string) => {
    const types = {
      'MARKET': '市价单',
      'LIMIT': '限价单',
      'STOP': '止损单'
    };
    return types[type as keyof typeof types] || type;
  };

  const formatOrderSide = (side: string) => {
    return side === 'BUY' ? '买入' : '卖出';
  };

  const getOrderSideColor = (side: string) => {
    return side === 'BUY' ? 'text-green-600' : 'text-red-600';
  };

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900">活跃订单</h3>
          <button
            onClick={loadOrders}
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
        ) : !orders || orders.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500">暂无活跃订单</p>
          </div>
        ) : (
          <div className="space-y-3">
            {orders && orders.map((order) => (
              <div key={order.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-gray-900">{order.symbol}</span>
                      <span className={`text-sm font-medium ${getOrderSideColor(order.side)}`}>
                        {formatOrderSide(order.side)}
                      </span>
                      <span className="text-sm bg-gray-100 text-gray-700 px-2 py-1 rounded">
                        {formatOrderType(order.type)}
                      </span>
                    </div>
                    
                    <div className="mt-2 text-sm text-gray-600">
                      <div className="flex items-center space-x-4">
                        <span>数量: {order.volume} 手</span>
                        {order.price && <span>价格: {order.price.toFixed(4)}</span>}
                        <span>状态: {order.status}</span>
                      </div>
                    </div>
                    
                    <div className="mt-1 text-xs text-gray-500">
                      创建时间: {new Date(order.createdAt).toLocaleString('zh-CN')}
                    </div>
                  </div>

                  {/* 取消按钮 */}
                  <button
                    onClick={() => handleCancelOrder(order.id)}
                    className="ml-4 p-1 text-gray-400 hover:text-red-500"
                    title="取消订单"
                  >
                    <XMarkIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}