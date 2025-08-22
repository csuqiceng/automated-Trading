'use client';

import { useState } from 'react';
import { useAuthStore, useTradingStore } from '../store';
import { tradingApi } from '../utils/api';

export default function TradingPanel() {
  const { accounts } = useAuthStore();
  const { selectedSymbol, marketData } = useTradingStore();
  
  const [orderType, setOrderType] = useState('MARKET'); // MARKET, LIMIT, STOP
  const [orderSide, setOrderSide] = useState('BUY'); // BUY, SELL
  const [volume, setVolume] = useState('0.01');
  const [price, setPrice] = useState('');
  const [stopLoss, setStopLoss] = useState('');
  const [takeProfit, setTakeProfit] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const activeAccount = accounts.find(acc => acc.isActive) || accounts[0];
  const currentQuote = marketData.find(item => item.symbol === selectedSymbol);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!activeAccount) {
      setError('请选择有效的交易账户');
      return;
    }

    if (!currentQuote) {
      setError('无法获取当前报价');
      return;
    }

    setIsLoading(true);
    setError('');
    setSuccess('');

    try {
      const orderData = {
        accountId: activeAccount.id,
        symbol: selectedSymbol,
        type: orderType,
        side: orderSide,
        volume: parseFloat(volume),
        ...(orderType !== 'MARKET' && price && { price: parseFloat(price) }),
        ...(stopLoss && { stopLoss: parseFloat(stopLoss) }),
        ...(takeProfit && { takeProfit: parseFloat(takeProfit) }),
      };

      const response = await tradingApi.createOrder(orderData);
      
      if (response.success) {
        setSuccess('订单创建成功！');
        // 重置表单
        setVolume('0.01');
        setPrice('');
        setStopLoss('');
        setTakeProfit('');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || '订单创建失败');
    } finally {
      setIsLoading(false);
    }
  };

  const getCurrentPrice = () => {
    if (!currentQuote) return 0;
    return orderSide === 'BUY' ? currentQuote.ask : currentQuote.bid;
  };

  const calculateOrderValue = () => {
    const vol = parseFloat(volume) || 0;
    const currentPrice = getCurrentPrice();
    return (vol * 100000 * currentPrice).toFixed(2); // 假设标准手为100,000
  };

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-medium text-gray-900">交易面板</h3>
      </div>
      
      <div className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 错误和成功消息 */}
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}
          
          {success && (
            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
              {success}
            </div>
          )}

          {/* 交易对显示 */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-lg font-bold text-gray-900">{selectedSymbol}</h4>
                {currentQuote && (
                  <div className="flex space-x-4 mt-2">
                    <div className="text-center">
                      <p className="text-xs text-gray-500">买价</p>
                      <p className="text-sm font-mono text-red-600">{currentQuote.bid.toFixed(4)}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-gray-500">卖价</p>
                      <p className="text-sm font-mono text-blue-600">{currentQuote.ask.toFixed(4)}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-gray-500">点差</p>
                      <p className="text-sm font-mono text-gray-600">{currentQuote.spread.toFixed(4)}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 订单类型和方向 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">订单类型</label>
              <select
                value={orderType}
                onChange={(e) => setOrderType(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="MARKET">市价单</option>
                <option value="LIMIT">限价单</option>
                <option value="STOP">止损单</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">交易方向</label>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setOrderSide('BUY')}
                  className={`px-3 py-2 rounded-md text-sm font-medium ${
                    orderSide === 'BUY'
                      ? 'bg-green-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  买入
                </button>
                <button
                  type="button"
                  onClick={() => setOrderSide('SELL')}
                  className={`px-3 py-2 rounded-md text-sm font-medium ${
                    orderSide === 'SELL'
                      ? 'bg-red-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  卖出
                </button>
              </div>
            </div>
          </div>

          {/* 交易量 */}
          <div>
            <label className="block text-sm font-medium text-gray-700">交易量 (手)</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={volume}
              onChange={(e) => setVolume(e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="0.01"
            />
            <p className="mt-1 text-xs text-gray-500">
              订单价值: ${calculateOrderValue()}
            </p>
          </div>

          {/* 价格（非市价单） */}
          {orderType !== 'MARKET' && (
            <div>
              <label className="block text-sm font-medium text-gray-700">
                {orderType === 'LIMIT' ? '限价' : '止损价'}
              </label>
              <input
                type="number"
                step="0.0001"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="输入价格"
              />
            </div>
          )}

          {/* 止损和止盈 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">止损 (可选)</label>
              <input
                type="number"
                step="0.0001"
                value={stopLoss}
                onChange={(e) => setStopLoss(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="止损价格"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">止盈 (可选)</label>
              <input
                type="number"
                step="0.0001"
                value={takeProfit}
                onChange={(e) => setTakeProfit(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="止盈价格"
              />
            </div>
          </div>

          {/* 提交按钮 */}
          <button
            type="submit"
            disabled={isLoading || !activeAccount}
            className={`w-full px-4 py-2 text-sm font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 ${
              orderSide === 'BUY'
                ? 'bg-green-600 hover:bg-green-700 focus:ring-green-500 text-white'
                : 'bg-red-600 hover:bg-red-700 focus:ring-red-500 text-white'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isLoading 
              ? '处理中...' 
              : `${orderSide === 'BUY' ? '买入' : '卖出'} ${selectedSymbol}`
            }
          </button>
        </form>
      </div>
    </div>
  );
}