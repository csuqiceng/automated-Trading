'use client';

import { PlayIcon, PauseIcon, TrashIcon, ChartBarIcon } from '@heroicons/react/24/outline';

interface Strategy {
  id: string;
  name: string;
  description?: string;
  type: string;
  status: string;
  performance?: any;
  config?: any;
  _count?: {
    trades: number;
    orders: number;
  };
  createdAt: string;
  updatedAt: string;
}

interface StrategyCardProps {
  strategy: Strategy;
  onToggle: (strategyId: string, currentStatus: string) => void;
  onDelete: (strategyId: string) => void;
}

export default function StrategyCard({ strategy, onToggle, onDelete }: StrategyCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return 'bg-green-100 text-green-800';
      case 'PAUSED':
        return 'bg-yellow-100 text-yellow-800';
      case 'INACTIVE':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStrategyTypeName = (type: string) => {
    const types = {
      'simple_ma': '移动平均线',
      'rsi_scalping': 'RSI剥头皮',
      'breakout': '突破策略',
      'grid_trading': '网格交易'
    };
    return types[type as keyof typeof types] || type;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className=\"bg-white rounded-lg shadow border border-gray-200 hover:shadow-md transition-shadow\">
      {/* 头部 */}
      <div className=\"p-6 border-b border-gray-200\">
        <div className=\"flex items-start justify-between\">
          <div className=\"flex-1\">
            <div className=\"flex items-center gap-2\">
              <h3 className=\"text-lg font-semibold text-gray-900\">{strategy.name}</h3>
              <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(strategy.status)}`}>
                {strategy.status === 'ACTIVE' ? '运行中' : strategy.status === 'PAUSED' ? '暂停' : '停止'}
              </span>
            </div>
            
            <div className=\"mt-1 flex items-center gap-4 text-sm text-gray-600\">
              <span>{getStrategyTypeName(strategy.type)}</span>
              <span>•</span>
              <span>创建于 {formatDate(strategy.createdAt)}</span>
            </div>
            
            {strategy.description && (
              <p className=\"mt-2 text-sm text-gray-600\">{strategy.description}</p>
            )}
          </div>
          
          <div className=\"flex items-center gap-2 ml-4\">
            {/* 启停按钮 */}
            <button
              onClick={() => onToggle(strategy.id, strategy.status)}
              className={`p-2 rounded-lg transition-colors ${
                strategy.status === 'ACTIVE'
                  ? 'bg-yellow-100 text-yellow-600 hover:bg-yellow-200'
                  : 'bg-green-100 text-green-600 hover:bg-green-200'
              }`}
              title={strategy.status === 'ACTIVE' ? '暂停策略' : '启动策略'}
            >
              {strategy.status === 'ACTIVE' ? (
                <PauseIcon className=\"w-4 h-4\" />
              ) : (
                <PlayIcon className=\"w-4 h-4\" />
              )}
            </button>
            
            {/* 删除按钮 */}
            <button
              onClick={() => onDelete(strategy.id)}
              className=\"p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors\"
              title=\"删除策略\"
            >
              <TrashIcon className=\"w-4 h-4\" />
            </button>
          </div>
        </div>
      </div>

      {/* 统计信息 */}
      <div className=\"p-6\">
        <div className=\"grid grid-cols-3 gap-4\">
          <div className=\"text-center\">
            <div className=\"text-2xl font-semibold text-gray-900\">
              {strategy._count?.trades || 0}
            </div>
            <div className=\"text-sm text-gray-600\">总交易</div>
          </div>
          
          <div className=\"text-center\">
            <div className=\"text-2xl font-semibold text-gray-900\">
              {strategy._count?.orders || 0}
            </div>
            <div className=\"text-sm text-gray-600\">活跃订单</div>
          </div>
          
          <div className=\"text-center\">
            <div className=\"text-2xl font-semibold text-green-600\">
              {strategy.performance?.totalProfit ? `+${strategy.performance.totalProfit}` : '--'}
            </div>
            <div className=\"text-sm text-gray-600\">总盈亏</div>
          </div>
        </div>

        {/* 性能指标 */}
        {strategy.performance && (
          <div className=\"mt-4 pt-4 border-t border-gray-100\">
            <div className=\"flex items-center justify-between text-sm\">
              <span className=\"text-gray-600\">胜率</span>
              <span className=\"font-medium\">
                {strategy.performance.winRate ? `${strategy.performance.winRate}%` : '--'}
              </span>
            </div>
            
            <div className=\"flex items-center justify-between text-sm mt-2\">
              <span className=\"text-gray-600\">盈亏比</span>
              <span className=\"font-medium\">
                {strategy.performance.profitFactor || '--'}
              </span>
            </div>
          </div>
        )}

        {/* 配置预览 */}
        {strategy.config && (
          <div className=\"mt-4 pt-4 border-t border-gray-100\">
            <div className=\"flex items-center gap-2 text-sm text-gray-600 mb-2\">
              <ChartBarIcon className=\"w-4 h-4\" />
              <span>配置参数</span>
            </div>
            
            <div className=\"space-y-1 text-xs\">
              {strategy.type === 'simple_ma' && (
                <>
                  <div className=\"flex justify-between\">
                    <span className=\"text-gray-500\">MA周期:</span>
                    <span>{strategy.config.maPeriod || '--'}</span>
                  </div>
                  <div className=\"flex justify-between\">
                    <span className=\"text-gray-500\">阈值:</span>
                    <span>{strategy.config.threshold || '--'}%</span>
                  </div>
                </>
              )}
              
              {strategy.type === 'rsi_scalping' && (
                <>
                  <div className=\"flex justify-between\">
                    <span className=\"text-gray-500\">RSI周期:</span>
                    <span>{strategy.config.rsiPeriod || '--'}</span>
                  </div>
                  <div className=\"flex justify-between\">
                    <span className=\"text-gray-500\">超买/超卖:</span>
                    <span>{strategy.config.overboughtLevel || '--'}/{strategy.config.oversoldLevel || '--'}</span>
                  </div>
                </>
              )}
              
              <div className=\"flex justify-between\">
                <span className=\"text-gray-500\">交易品种:</span>
                <span className=\"font-medium\">{strategy.config.symbol || '--'}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}"