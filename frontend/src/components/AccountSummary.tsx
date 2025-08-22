'use client';

import { ArrowUpIcon, ArrowDownIcon } from '@heroicons/react/24/solid';

interface Account {
  id: string;
  accountType: string;
  balance: number;
  equity: number;
  margin: number;
  freeMargin: number;
  marginLevel: number;
  currency: string;
  leverage: number;
  isActive: boolean;
}

interface AccountSummaryProps {
  accounts: Account[];
}

export default function AccountSummary({ accounts }: AccountSummaryProps) {
  const activeAccount = accounts.find(acc => acc.isActive) || accounts[0];

  if (!activeAccount) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">账户概览</h3>
        <p className="text-gray-500">暂无可用账户</p>
      </div>
    );
  }

  const profitLoss = activeAccount.equity - activeAccount.balance;
  const profitLossPercent = ((profitLoss / activeAccount.balance) * 100).toFixed(2);
  const isProfit = profitLoss >= 0;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: activeAccount.currency || 'USD',
    }).format(amount);
  };

  const stats = [
    {
      name: '账户余额',
      value: formatCurrency(activeAccount.balance),
      subValue: `${activeAccount.accountType} 账户`,
      icon: null,
    },
    {
      name: '净值',
      value: formatCurrency(activeAccount.equity),
      subValue: `${isProfit ? '+' : ''}${formatCurrency(profitLoss)} (${isProfit ? '+' : ''}${profitLossPercent}%)`,
      icon: isProfit ? ArrowUpIcon : ArrowDownIcon,
      iconColor: isProfit ? 'text-green-500' : 'text-red-500',
      valueColor: isProfit ? 'text-green-600' : 'text-red-600',
    },
    {
      name: '可用保证金',
      value: formatCurrency(activeAccount.freeMargin),
      subValue: `杠杆 1:${activeAccount.leverage}`,
      icon: null,
    },
    {
      name: '保证金水平',
      value: `${activeAccount.marginLevel.toFixed(2)}%`,
      subValue: `已用 ${formatCurrency(activeAccount.margin)}`,
      icon: null,
    },
  ];

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-medium text-gray-900">账户概览</h3>
      </div>
      
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat) => (
            <div key={stat.name} className="relative">
              <div className="flex items-center">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-500">{stat.name}</p>
                  <p className={`text-2xl font-semibold ${stat.valueColor || 'text-gray-900'}`}>
                    {stat.value}
                  </p>
                  <div className="flex items-center mt-1">
                    {stat.icon && (
                      <stat.icon className={`w-4 h-4 mr-1 ${stat.iconColor}`} />
                    )}
                    <p className={`text-sm ${stat.iconColor || 'text-gray-500'}`}>
                      {stat.subValue}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 风险提醒 */}
        {activeAccount.marginLevel > 0 && activeAccount.marginLevel < 100 && (
          <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-md">
            <div className="flex">
              <div className="flex-shrink-0">
                <ArrowDownIcon className="h-5 w-5 text-yellow-400" />
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-yellow-800">
                  保证金水平较低
                </h3>
                <div className="mt-2 text-sm text-yellow-700">
                  <p>
                    当前保证金水平为 {activeAccount.marginLevel.toFixed(2)}%，
                    请注意风险管理，避免强制平仓。
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}