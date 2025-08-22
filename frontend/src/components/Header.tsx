'use client';

import { useState } from 'react';
import { BellIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { useWebSocket } from '../utils/websocket';

export default function Header() {
  const [searchQuery, setSearchQuery] = useState('');
  const { isConnected } = useWebSocket();

  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="px-6 py-4">
        <div className="flex items-center justify-between">
          {/* 搜索框 */}
          <div className="flex-1 max-w-lg">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                placeholder="搜索交易对、策略..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* 右侧工具栏 */}
          <div className="flex items-center space-x-4">
            {/* 连接状态指示器 */}
            <div className="flex items-center">
              <div className={`w-3 h-3 rounded-full ${isConnected() ? 'bg-green-400' : 'bg-red-400'}`}></div>
              <span className="ml-2 text-sm text-gray-600">
                {isConnected() ? '已连接' : '连接断开'}
              </span>
            </div>

            {/* 通知铃铛 */}
            <button className="relative p-2 text-gray-400 hover:text-gray-500">
              <BellIcon className="h-6 w-6" />
              {/* 未读通知徽章 */}
              <span className="absolute top-0 right-0 block h-2 w-2 rounded-full bg-red-400 ring-2 ring-white"></span>
            </button>

            {/* 实时时间 */}
            <div className="text-sm text-gray-600">
              {new Date().toLocaleTimeString('zh-CN', { 
                hour12: false, 
                hour: '2-digit', 
                minute: '2-digit' 
              })}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}