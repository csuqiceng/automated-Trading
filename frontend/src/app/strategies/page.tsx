'use client';

import { useState, useEffect } from 'react';
import { useAuthStore } from '../../../store';
import { strategyApi } from '../../../utils/api';
import Sidebar from '../../../components/Sidebar';
import Header from '../../../components/Header';
import StrategyCard from '../../../components/StrategyCard';
import CreateStrategyModal from '../../../components/CreateStrategyModal';

export default function StrategiesPage() {
  const { isAuthenticated } = useAuthStore();
  const [strategies, setStrategies] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) {
      window.location.href = '/auth/login';
      return;
    }

    loadData();
  }, [isAuthenticated]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      
      // 加载策略和模板
      const [strategiesRes, templatesRes] = await Promise.all([
        strategyApi.getStrategies(),
        strategyApi.getStrategyTemplates()
      ]);
      
      if (strategiesRes.success) {
        setStrategies(strategiesRes.data || []);
      }
      
      if (templatesRes.success) {
        setTemplates(templatesRes.data || []);
      }
      
    } catch (err) {
      console.error('加载数据失败:', err);
      setError('加载数据失败');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateStrategy = async (strategyData) => {
    try {
      const response = await strategyApi.createStrategy(strategyData);
      
      if (response.success) {
        setShowCreateModal(false);
        setSelectedTemplate(null);
        await loadData(); // 重新加载策略列表
      } else {
        throw new Error(response.message || '创建策略失败');
      }
    } catch (err) {
      console.error('创建策略失败:', err);
      setError(err.message);
    }
  };

  const handleToggleStrategy = async (strategyId, currentStatus) => {
    try {
      const newStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
      const response = await strategyApi.updateStrategyStatus(strategyId, newStatus);
      
      if (response.success) {
        await loadData();
      } else {
        throw new Error(response.message || '更新策略状态失败');
      }
    } catch (err) {
      console.error('更新策略状态失败:', err);
      setError(err.message);
    }
  };

  const handleDeleteStrategy = async (strategyId) => {
    if (!confirm('确定要删除这个策略吗？')) return;
    
    try {
      const response = await strategyApi.deleteStrategy(strategyId);
      
      if (response.success) {
        await loadData();
      } else {
        throw new Error(response.message || '删除策略失败');
      }
    } catch (err) {
      console.error('删除策略失败:', err);
      setError(err.message);
    }
  };

  if (!isAuthenticated) {
    return <div>重定向中...</div>;
  }

  return (
    <div className=\"min-h-screen bg-gray-100\">
      <div className=\"flex\">
        <Sidebar />
        
        <div className=\"flex-1 ml-64\">
          <Header />
          
          <main className=\"p-6\">
            {/* 页面头部 */}
            <div className=\"mb-6\">
              <div className=\"flex items-center justify-between\">
                <div>
                  <h1 className=\"text-2xl font-bold text-gray-900\">交易策略</h1>
                  <p className=\"text-gray-600\">管理您的自动化交易策略</p>
                </div>
                <button
                  onClick={() => setShowCreateModal(true)}
                  className=\"px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors\"
                >
                  创建策略
                </button>
              </div>
            </div>

            {/* 错误提示 */}
            {error && (
              <div className=\"mb-6 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded\">
                {error}
                <button 
                  onClick={() => setError('')}
                  className=\"float-right font-bold text-red-500 hover:text-red-700\"
                >
                  ×
                </button>
              </div>
            )}

            {isLoading ? (
              <div className=\"text-center py-12\">
                <div className=\"animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto\"></div>
                <p className=\"mt-4 text-gray-600\">加载中...</p>
              </div>
            ) : (
              <>
                {/* 策略模板 */}
                {templates.length > 0 && (
                  <div className=\"mb-8\">
                    <h2 className=\"text-lg font-semibold text-gray-900 mb-4\">策略模板</h2>
                    <div className=\"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6\">
                      {templates.map((template) => (
                        <div key={template.type} className=\"bg-white rounded-lg shadow p-6 border border-gray-200\">
                          <h3 className=\"font-semibold text-gray-900\">{template.name}</h3>
                          <p className=\"text-sm text-gray-600 mt-2\">{template.description}</p>
                          <div className=\"mt-4\">
                            <button
                              onClick={() => {
                                setSelectedTemplate(template);
                                setShowCreateModal(true);
                              }}
                              className=\"w-full px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors\"
                            >
                              使用模板
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 我的策略 */}
                <div>
                  <h2 className=\"text-lg font-semibold text-gray-900 mb-4\">我的策略</h2>
                  
                  {strategies.length === 0 ? (
                    <div className=\"text-center py-12 bg-white rounded-lg shadow\">
                      <p className=\"text-gray-500 mb-4\">还没有创建任何策略</p>
                      <button
                        onClick={() => setShowCreateModal(true)}
                        className=\"px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors\"
                      >
                        创建第一个策略
                      </button>
                    </div>
                  ) : (
                    <div className=\"grid grid-cols-1 lg:grid-cols-2 gap-6\">
                      {strategies.map((strategy) => (
                        <StrategyCard
                          key={strategy.id}
                          strategy={strategy}
                          onToggle={handleToggleStrategy}
                          onDelete={handleDeleteStrategy}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </main>
        </div>
      </div>

      {/* 创建策略模态框 */}
      {showCreateModal && (
        <CreateStrategyModal
          template={selectedTemplate}
          onClose={() => {
            setShowCreateModal(false);
            setSelectedTemplate(null);
          }}
          onCreate={handleCreateStrategy}
        />
      )}
    </div>
  );
}