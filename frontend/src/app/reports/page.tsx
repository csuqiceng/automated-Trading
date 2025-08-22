'use client';

import { useState, useEffect } from 'react';
import { useAuthStore } from '../../../store';
import { tradingApi } from '../../../utils/api';
import Sidebar from '../../../components/Sidebar';
import Header from '../../../components/Header';
import TradingChart from '../../../components/TradingChart';
import StatisticsCard from '../../../components/StatisticsCard';

export default function ReportsPage() {
  const { isAuthenticated } = useAuthStore();
  const [trades, setTrades] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [riskExposure, setRiskExposure] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [dateRange, setDateRange] = useState('7d');
  const [selectedSymbol, setSelectedSymbol] = useState('all');

  useEffect(() => {
    if (!isAuthenticated) {
      window.location.href = '/auth/login';
      return;
    }

    loadReportsData();
  }, [isAuthenticated, dateRange, selectedSymbol]);

  const loadReportsData = async () => {
    try {
      setIsLoading(true);
      setError('');
      
      const userId = 'demo_user'; // 使用演示用户ID
      
      // 并行加载所有数据
      const [tradesRes, statsRes, riskRes] = await Promise.all([
        tradingApi.getUserTrades(userId, {
          limit: 50,
          symbol: selectedSymbol === 'all' ? undefined : selectedSymbol
        }),
        tradingApi.getTradingStatistics(userId),
        tradingApi.getRiskExposure(userId)
      ]);
      
      if (tradesRes.success) {
        setTrades(tradesRes.data.trades || []);
      }
      
      if (statsRes.success) {
        setStatistics(statsRes.data);
      }
      
      if (riskRes.success) {
        setRiskExposure(riskRes.data);
      }
      
    } catch (err: any) {
      console.error('加载报告数据失败:', err);
      setError('加载数据失败，请稍后重试');
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (amount: number, currency = 'USD') => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getTradeTypeColor = (type: string) => {
    return type === 'BUY' ? 'text-green-600' : 'text-red-600';
  };

  const getProfitColor = (profit: number) => {
    if (profit > 0) return 'text-green-600';
    if (profit < 0) return 'text-red-600';
    return 'text-gray-600';
  };

  if (!isAuthenticated) {
    return <div>重定向中...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="flex">
        <Sidebar />
        
        <div className="flex-1 ml-64">
          <Header />
          
          <main className="p-6">
            {/* 页面头部 */}
            <div className="mb-6">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">交易报告</h1>
                  <p className="text-gray-600">查看您的交易历史和统计数据</p>
                </div>
                
                {/* 筛选器 */}
                <div className="flex items-center gap-4">
                  <select
                    value={selectedSymbol}
                    onChange={(e) => setSelectedSymbol(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">所有品种</option>
                    <option value="EURUSD">EURUSD</option>
                    <option value="GBPUSD">GBPUSD</option>
                    <option value="USDJPY">USDJPY</option>
                  </select>
                  
                  <select
                    value={dateRange}
                    onChange={(e) => setDateRange(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="1d">今天</option>
                    <option value="7d">最近7天</option>
                    <option value="30d">最近30天</option>
                    <option value="90d">最近90天</option>
                  </select>
                </div>
              </div>
            </div>

            {/* 错误提示 */}
            {error && (
              <div className="mb-6 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                {error}
                <button 
                  onClick={() => setError('')}
                  className="float-right font-bold text-red-500 hover:text-red-700"
                >
                  ×
                </button>
              </div>
            )}

            {isLoading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-4 text-gray-600">加载中...</p>
              </div>
            ) : (
              <>
                {/* 统计卡片 */}
                {statistics && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <StatisticsCard
                      title="总交易数"
                      value={statistics.totalTrades}
                      subtitle="笔交易"
                      color="blue"
                    />
                    
                    <StatisticsCard
                      title="胜率"
                      value={`${statistics.winRate}%`}
                      subtitle={`${statistics.winningTrades}胜 ${statistics.losingTrades}负`}
                      color={statistics.winRate >= 50 ? 'green' : 'red'}
                    />
                    
                    <StatisticsCard
                      title="总盈亏"
                      value={formatCurrency(statistics.netProfit)}
                      subtitle={statistics.netProfit >= 0 ? '盈利' : '亏损'}
                      color={statistics.netProfit >= 0 ? 'green' : 'red'}
                    />
                    
                    <StatisticsCard
                      title="盈亏比"
                      value={statistics.profitFactor.toFixed(2)}
                      subtitle="平均盈亏比"
                      color={statistics.profitFactor >= 1 ? 'green' : 'red'}
                    />
                  </div>
                )}

                {/* 风险敞口 */}
                {riskExposure && (
                  <div className="bg-white rounded-lg shadow mb-8">
                    <div className="px-6 py-4 border-b border-gray-200">
                      <h3 className="text-lg font-medium text-gray-900">当前风险敞口</h3>
                    </div>
                    <div className="p-6">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="text-center">
                          <div className="text-2xl font-semibold text-gray-900">
                            {formatCurrency(riskExposure.totalExposure)}
                          </div>
                          <div className="text-sm text-gray-600">总敞口</div>
                        </div>
                        
                        <div className="text-center">
                          <div className={`text-2xl font-semibold ${getProfitColor(riskExposure.totalUnrealizedPL)}`}>
                            {formatCurrency(riskExposure.totalUnrealizedPL)}
                          </div>
                          <div className="text-sm text-gray-600">未实现盈亏</div>
                        </div>
                        
                        <div className="text-center">
                          <div className="text-2xl font-semibold text-gray-900">
                            {riskExposure.openPositions}
                          </div>
                          <div className="text-sm text-gray-600">持仓数量</div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 图表区域 */}
                <div className="bg-white rounded-lg shadow mb-8">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <h3 className="text-lg font-medium text-gray-900">交易图表</h3>
                  </div>
                  <div className="p-6">
                    <TradingChart trades={trades} />
                  </div>
                </div>

                {/* 交易历史表格 */}
                <div className="bg-white rounded-lg shadow">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <h3 className="text-lg font-medium text-gray-900">交易历史</h3>
                  </div>
                  
                  <div className="overflow-x-auto">
                    {trades.length === 0 ? (
                      <div className="text-center py-12">
                        <p className="text-gray-500">暂无交易记录</p>
                      </div>
                    ) : (
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              时间
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              品种
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              方向
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              数量
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              开仓价
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              平仓价
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              盈亏
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              状态
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {trades.map((trade: any) => (
                            <tr key={trade.id} className="hover:bg-gray-50">
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {formatDate(trade.openTime)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                {trade.symbol}
                              </td>
                              <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${getTradeTypeColor(trade.side)}`}>
                                {trade.side}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {trade.volume}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-mono">
                                {trade.openPrice.toFixed(5)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-mono">
                                {trade.closePrice ? trade.closePrice.toFixed(5) : '--'}
                              </td>
                              <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${getProfitColor(trade.realizedPL || trade.unrealizedPL || 0)}`}>
                                {formatCurrency(trade.realizedPL || trade.unrealizedPL || 0)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                                  trade.status === 'OPEN' 
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-gray-100 text-gray-800'
                                }`}>
                                  {trade.status === 'OPEN' ? '持仓中' : '已平仓'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}