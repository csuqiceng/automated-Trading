'use client';

import { useState } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';

interface StrategyTemplate {
  type: string;
  name: string;
  description: string;
  defaultConfig: any;
}

interface CreateStrategyModalProps {
  template?: StrategyTemplate | null;
  onClose: () => void;
  onCreate: (strategyData: any) => void;
}

export default function CreateStrategyModal({ template, onClose, onCreate }: CreateStrategyModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    type: template?.type || 'simple_ma',
    config: template?.defaultConfig || {
      symbol: 'EURUSD',
      maPeriod: 20,
      threshold: 0.1
    }
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const strategyTypes = [
    {
      type: 'simple_ma',
      name: '简单移动平均线',
      description: '基于移动平均线的趋势跟踪策略'
    },
    {
      type: 'rsi_scalping',
      name: 'RSI剥头皮',
      description: '基于RSI指标的短线交易策略'
    },
    {
      type: 'breakout',
      name: '突破策略',
      description: '基于支撑阻力位突破的交易策略'
    },
    {
      type: 'grid_trading',
      name: '网格交易',
      description: '在震荡市场中的网格交易策略'
    }
  ];

  const symbols = ['EURUSD', 'GBPUSD', 'USDJPY', 'USDCHF', 'AUDUSD', 'USDCAD'];

  const handleTypeChange = (newType: string) => {
    const defaultConfigs = {
      'simple_ma': {
        symbol: 'EURUSD',
        maPeriod: 20,
        threshold: 0.1
      },
      'rsi_scalping': {
        symbol: 'EURUSD',
        rsiPeriod: 14,
        overboughtLevel: 70,
        oversoldLevel: 30
      },
      'breakout': {
        symbol: 'EURUSD',
        lookbackPeriod: 20,
        breakoutThreshold: 0.05
      },
      'grid_trading': {
        symbol: 'EURUSD',
        gridLevels: 5,
        gridSpacing: 0.1,
        gridVolume: 0.01
      }
    };

    setFormData(prev => ({
      ...prev,
      type: newType,
      config: defaultConfigs[newType as keyof typeof defaultConfigs] || {}
    }));
  };

  const handleConfigChange = (key: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      config: {
        ...prev.config,
        [key]: value
      }
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      setError('请输入策略名称');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await onCreate(formData);
    } catch (err: any) {
      setError(err.message || '创建策略失败');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderConfigForm = () => {
    switch (formData.type) {
      case 'simple_ma':
        return (
          <>
            <div>
              <label className=\"block text-sm font-medium text-gray-700\">MA周期</label>
              <input
                type=\"number\"
                min=\"1\"
                max=\"200\"
                value={formData.config.maPeriod || ''}
                onChange={(e) => handleConfigChange('maPeriod', parseInt(e.target.value))}
                className=\"mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500\"
              />
            </div>
            <div>
              <label className=\"block text-sm font-medium text-gray-700\">阈值 (%)</label>
              <input
                type=\"number\"
                step=\"0.01\"
                min=\"0\"
                max=\"10\"
                value={formData.config.threshold || ''}
                onChange={(e) => handleConfigChange('threshold', parseFloat(e.target.value))}
                className=\"mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500\"
              />
            </div>
          </>
        );
        
      case 'rsi_scalping':
        return (
          <>
            <div>
              <label className=\"block text-sm font-medium text-gray-700\">RSI周期</label>
              <input
                type=\"number\"
                min=\"1\"
                max=\"100\"
                value={formData.config.rsiPeriod || ''}
                onChange={(e) => handleConfigChange('rsiPeriod', parseInt(e.target.value))}
                className=\"mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500\"
              />
            </div>
            <div className=\"grid grid-cols-2 gap-4\">
              <div>
                <label className=\"block text-sm font-medium text-gray-700\">超买水平</label>
                <input
                  type=\"number\"
                  min=\"50\"
                  max=\"100\"
                  value={formData.config.overboughtLevel || ''}
                  onChange={(e) => handleConfigChange('overboughtLevel', parseInt(e.target.value))}
                  className=\"mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500\"
                />
              </div>
              <div>
                <label className=\"block text-sm font-medium text-gray-700\">超卖水平</label>
                <input
                  type=\"number\"
                  min=\"0\"
                  max=\"50\"
                  value={formData.config.oversoldLevel || ''}
                  onChange={(e) => handleConfigChange('oversoldLevel', parseInt(e.target.value))}
                  className=\"mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500\"
                />
              </div>
            </div>
          </>
        );
        
      case 'breakout':
        return (
          <>
            <div>
              <label className=\"block text-sm font-medium text-gray-700\">回看周期</label>
              <input
                type=\"number\"
                min=\"1\"
                max=\"100\"
                value={formData.config.lookbackPeriod || ''}
                onChange={(e) => handleConfigChange('lookbackPeriod', parseInt(e.target.value))}
                className=\"mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500\"
              />
            </div>
            <div>
              <label className=\"block text-sm font-medium text-gray-700\">突破阈值 (%)</label>
              <input
                type=\"number\"
                step=\"0.01\"
                min=\"0\"
                max=\"5\"
                value={formData.config.breakoutThreshold || ''}
                onChange={(e) => handleConfigChange('breakoutThreshold', parseFloat(e.target.value))}
                className=\"mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500\"
              />
            </div>
          </>
        );
        
      case 'grid_trading':
        return (
          <>
            <div className=\"grid grid-cols-2 gap-4\">
              <div>
                <label className=\"block text-sm font-medium text-gray-700\">网格层数</label>
                <input
                  type=\"number\"
                  min=\"1\"
                  max=\"20\"
                  value={formData.config.gridLevels || ''}
                  onChange={(e) => handleConfigChange('gridLevels', parseInt(e.target.value))}
                  className=\"mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500\"
                />
              </div>
              <div>
                <label className=\"block text-sm font-medium text-gray-700\">网格间距 (%)</label>
                <input
                  type=\"number\"
                  step=\"0.01\"
                  min=\"0.01\"
                  max=\"1\"
                  value={formData.config.gridSpacing || ''}
                  onChange={(e) => handleConfigChange('gridSpacing', parseFloat(e.target.value))}
                  className=\"mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500\"
                />
              </div>
            </div>
            <div>
              <label className=\"block text-sm font-medium text-gray-700\">网格交易量</label>
              <input
                type=\"number\"
                step=\"0.01\"
                min=\"0.01\"
                max=\"10\"
                value={formData.config.gridVolume || ''}
                onChange={(e) => handleConfigChange('gridVolume', parseFloat(e.target.value))}
                className=\"mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500\"
              />
            </div>
          </>
        );
        
      default:
        return null;
    }
  };

  return (
    <div className=\"fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50\">
      <div className=\"bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto m-4\">
        {/* 头部 */}
        <div className=\"flex items-center justify-between p-6 border-b border-gray-200\">
          <div>
            <h2 className=\"text-xl font-semibold text-gray-900\">
              {template ? `创建策略：${template.name}` : '创建新策略'}
            </h2>
            {template && (
              <p className=\"text-sm text-gray-600 mt-1\">{template.description}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className=\"text-gray-400 hover:text-gray-600\"
          >
            <XMarkIcon className=\"w-6 h-6\" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className=\"p-6 space-y-6\">
            {/* 错误提示 */}
            {error && (
              <div className=\"bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded\">
                {error}
              </div>
            )}

            {/* 基本信息 */}
            <div className=\"space-y-4\">
              <div>
                <label className=\"block text-sm font-medium text-gray-700\">策略名称 *</label>
                <input
                  type=\"text\"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className=\"mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500\"
                  placeholder=\"输入策略名称\"
                  required
                />
              </div>

              <div>
                <label className=\"block text-sm font-medium text-gray-700\">策略描述</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                  className=\"mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500\"
                  placeholder=\"描述策略的用途和特点\"
                />
              </div>

              <div>
                <label className=\"block text-sm font-medium text-gray-700\">策略类型</label>
                <select
                  value={formData.type}
                  onChange={(e) => handleTypeChange(e.target.value)}
                  className=\"mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500\"
                  disabled={!!template}
                >
                  {strategyTypes.map(type => (
                    <option key={type.type} value={type.type}>
                      {type.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 策略配置 */}
            <div className=\"border-t border-gray-200 pt-6\">
              <h3 className=\"text-lg font-medium text-gray-900 mb-4\">策略配置</h3>
              
              <div className=\"space-y-4\">
                {/* 交易品种 */}
                <div>
                  <label className=\"block text-sm font-medium text-gray-700\">交易品种</label>
                  <select
                    value={formData.config.symbol || ''}
                    onChange={(e) => handleConfigChange('symbol', e.target.value)}
                    className=\"mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500\"
                  >
                    {symbols.map(symbol => (
                      <option key={symbol} value={symbol}>{symbol}</option>
                    ))}
                  </select>
                </div>

                {/* 策略特定配置 */}
                {renderConfigForm()}
              </div>
            </div>
          </div>

          {/* 底部按钮 */}
          <div className=\"flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50\">
            <button
              type=\"button\"
              onClick={onClose}
              className=\"px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500\"
            >
              取消
            </button>
            <button
              type=\"submit\"
              disabled={isSubmitting}
              className=\"px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed\"
            >
              {isSubmitting ? '创建中...' : '创建策略'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}"