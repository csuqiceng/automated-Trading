'use client';

import { useEffect, useState } from 'react';
import { useTradingStore } from '../store';
import { ArrowUpIcon, ArrowDownIcon } from '@heroicons/react/24/solid';

export default function MarketOverview() {
  const { marketData, selectedSymbol, setSelectedSymbol } = useTradingStore();
  const [refreshTime, setRefreshTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setRefreshTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const formatPrice = (price: number, decimals: number = 4) => {
    return price.toFixed(decimals);
  };

  const getRandomChange = () => {
    return ((Math.random() - 0.5) * 2).toFixed(2);
  };

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900">市场概览</h3>
          <div className="text-sm text-gray-500">
            更新时间: {refreshTime.toLocaleTimeString('zh-CN', { hour12: false })}
          </div>
        </div>
      </div>
      
      <div className="p-6">
        {marketData.length === 0 ? (
          <div className="text-center py-8">
            <div className="animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-1/4 mx-auto mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2 mx-auto"></div>
            </div>
            <p className="text-gray-500 mt-4">正在加载市场数据...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    货币对
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    买价
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    卖价
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    点差
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    变化
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {marketData.map((item) => {
                  const change = getRandomChange();
                  const isPositive = Number(change) >= 0;
                  const isSelected = item.symbol === selectedSymbol;
                  
                  return (
                    <tr 
                      key={item.symbol}
                      className={`hover:bg-gray-50 cursor-pointer ${
                        isSelected ? 'bg-blue-50' : ''
                      }`}
                      onClick={() => setSelectedSymbol(item.symbol)}
                    >
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="text-sm font-medium text-gray-900">
                            {item.symbol}
                          </div>
                          {isSelected && (
                            <div className="ml-2 w-2 h-2 bg-blue-500 rounded-full"></div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 font-mono">
                          {formatPrice(item.bid)}
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 font-mono">
                          {formatPrice(item.ask)}
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-500 font-mono">
                          {formatPrice(item.spread)}
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className={`flex items-center text-sm font-medium ${
                          isPositive ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {isPositive ? (
                            <ArrowUpIcon className="w-4 h-4 mr-1" />
                          ) : (
                            <ArrowDownIcon className="w-4 h-4 mr-1" />
                          )}
                          {isPositive ? '+' : ''}{change}%
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}