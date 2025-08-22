'use client';

import { useMemo } from 'react';

interface Trade {
  id: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  volume: number;
  openPrice: number;
  closePrice?: number;
  openTime: string;
  closeTime?: string;
  realizedPL?: number;
  unrealizedPL?: number;
  status: 'OPEN' | 'CLOSED';
}

interface TradingChartProps {
  trades: Trade[];
  height?: number;
}

export default function TradingChart({ trades, height = 400 }: TradingChartProps) {
  // 计算盈亏曲线数据
  const chartData = useMemo(() => {
    if (!trades || trades.length === 0) return [];

    // 按时间排序交易
    const sortedTrades = [...trades]
      .filter(trade => trade.status === 'CLOSED' && trade.realizedPL !== undefined)
      .sort((a, b) => new Date(a.openTime).getTime() - new Date(b.openTime).getTime());

    let cumulativeProfit = 0;
    return sortedTrades.map((trade, index) => {
      cumulativeProfit += trade.realizedPL || 0;
      return {
        index: index + 1,
        date: new Date(trade.openTime).toLocaleDateString('zh-CN', {
          month: 'short',
          day: 'numeric'
        }),
        profit: trade.realizedPL || 0,
        cumulativeProfit,
        symbol: trade.symbol
      };
    });
  }, [trades]);

  // 计算图表尺寸和比例
  const maxProfit = useMemo(() => {
    if (chartData.length === 0) return 100;
    return Math.max(...chartData.map(d => Math.abs(d.cumulativeProfit))) || 100;
  }, [chartData]);

  const getYPosition = (profit: number) => {
    const normalized = (profit / maxProfit) * 0.4; // 使用40%的高度范围
    return 50 - normalized; // 50%是中心线
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  if (!trades || trades.length === 0) {
    return (
      <div 
        className="flex items-center justify-center bg-gray-50 rounded-lg border-2 border-dashed border-gray-300"
        style={{ height: `${height}px` }}
      >
        <div className="text-center">
          <div className="text-gray-400 mb-2">
            <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <p className="text-gray-500 font-medium">暂无交易数据</p>
          <p className="text-gray-400 text-sm">完成交易后将显示盈亏曲线图</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full" style={{ height: `${height}px` }}>
      {/* 图表头部信息 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-6">
          <div className="text-sm text-gray-600">
            总交易: <span className="font-medium text-gray-900">{chartData.length}</span>
          </div>
          {chartData.length > 0 && (
            <div className="text-sm text-gray-600">
              最终盈亏: 
              <span className={`font-medium ml-1 ${
                chartData[chartData.length - 1].cumulativeProfit >= 0 
                  ? 'text-green-600' 
                  : 'text-red-600'
              }`}>
                {formatCurrency(chartData[chartData.length - 1].cumulativeProfit)}
              </span>
            </div>
          )}
        </div>
        
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center">
            <div className="w-3 h-0.5 bg-green-500 mr-2"></div>
            <span className="text-gray-600">盈利</span>
          </div>
          <div className="flex items-center">
            <div className="w-3 h-0.5 bg-red-500 mr-2"></div>
            <span className="text-gray-600">亏损</span>
          </div>
        </div>
      </div>

      {/* SVG 图表 */}
      <svg 
        width="100%" 
        height={height - 60} 
        className="border rounded-lg bg-white"
        viewBox="0 0 800 300"
        preserveAspectRatio="xMidYMid meet"
      >
        {/* 网格线 */}
        <defs>
          <pattern id="grid" width="40" height="30" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 30" fill="none" stroke="#f3f4f6" strokeWidth="1"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
        
        {/* 零轴线 */}
        <line 
          x1="50" 
          y1="150" 
          x2="750" 
          y2="150" 
          stroke="#d1d5db" 
          strokeWidth="2"
          strokeDasharray="5,5"
        />
        
        {/* Y轴标签 */}
        <text x="30" y="50" fill="#6b7280" fontSize="12" textAnchor="middle">
          {formatCurrency(maxProfit)}
        </text>
        <text x="30" y="155" fill="#6b7280" fontSize="12" textAnchor="middle">
          $0
        </text>
        <text x="30" y="260" fill="#6b7280" fontSize="12" textAnchor="middle">
          {formatCurrency(-maxProfit)}
        </text>

        {/* 盈亏曲线 */}
        {chartData.length > 1 && (
          <polyline
            fill="none"
            stroke="#3b82f6"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={chartData.map((point, index) => {
              const x = 50 + (index / (chartData.length - 1)) * 700;
              const y = (getYPosition(point.cumulativeProfit) / 100) * 300;
              return `${x},${y}`;
            }).join(' ')}
          />
        )}

        {/* 数据点 */}
        {chartData.map((point, index) => {
          const x = 50 + (index / Math.max(chartData.length - 1, 1)) * 700;
          const y = (getYPosition(point.cumulativeProfit) / 100) * 300;
          const isProfit = point.profit >= 0;
          
          return (
            <g key={index}>
              {/* 数据点 */}
              <circle
                cx={x}
                cy={y}
                r="4"
                fill={isProfit ? "#10b981" : "#ef4444"}
                stroke="white"
                strokeWidth="2"
                className="hover:r-6 transition-all duration-200 cursor-pointer"
              >
                <title>
                  {`交易 ${index + 1}: ${point.symbol}\n日期: ${point.date}\n单笔盈亏: ${formatCurrency(point.profit)}\n累计盈亏: ${formatCurrency(point.cumulativeProfit)}`}
                </title>
              </circle>
              
              {/* X轴标签 (每5个点显示一个) */}
              {index % Math.max(Math.floor(chartData.length / 8), 1) === 0 && (
                <text 
                  x={x} 
                  y="285" 
                  fill="#6b7280" 
                  fontSize="10" 
                  textAnchor="middle"
                >
                  {point.date}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {/* 图例和统计信息 */}
      <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
        <div className="flex items-center gap-4">
          <span>拖拽图表可查看详细信息</span>
        </div>
        <div className="flex items-center gap-6">
          <div>
            盈利交易: {chartData.filter(d => d.profit > 0).length}
          </div>
          <div>
            亏损交易: {chartData.filter(d => d.profit < 0).length}
          </div>
        </div>
      </div>
    </div>
  );
}