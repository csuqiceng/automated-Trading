import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { useAuthStore } from '../store';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // 请求拦截器 - 添加认证token
    this.client.interceptors.request.use(
      (config) => {
        const { token } = useAuthStore.getState();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // 响应拦截器 - 处理全局错误
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Token过期或无效，清除认证状态
          useAuthStore.getState().logout();
          if (typeof window !== 'undefined') {
            window.location.href = '/auth/login';
          }
        }
        return Promise.reject(error);
      }
    );
  }

  // 通用请求方法
  async request<T>(config: AxiosRequestConfig) {
    const response = await this.client(config);
    return response.data as T;
  }

  // GET请求
  async get<T>(url: string, config?: AxiosRequestConfig) {
    return this.request<T>({ ...config, method: 'GET', url });
  }

  // POST请求
  async post<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return this.request<T>({ ...config, method: 'POST', url, data });
  }

  // PUT请求
  async put<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return this.request<T>({ ...config, method: 'PUT', url, data });
  }

  // DELETE请求
  async delete<T>(url: string, config?: AxiosRequestConfig) {
    return this.request<T>({ ...config, method: 'DELETE', url });
  }

  // PATCH请求
  async patch<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return this.request<T>({ ...config, method: 'PATCH', url, data });
  }
}

// 创建单例实例
export const apiClient = new ApiClient();

// API 响应接口
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

// 认证API
export const authApi = {
  async register(userData: {
    email: string;
    username: string;
    password: string;
    firstName?: string;
    lastName?: string;
  }) {
    return apiClient.post<ApiResponse<{ user: any; token: string }>>('/auth/register', userData);
  },

  async login(credentials: { email: string; password: string }) {
    return apiClient.post<ApiResponse<{ user: any; token: string }>>('/auth/login', credentials);
  },

  async verify(token: string) {
    return apiClient.post<ApiResponse<{ user: any; valid: boolean }>>('/auth/verify', { token });
  },
};

// 用户API
export const userApi = {
  async getProfile() {
    return apiClient.get<ApiResponse<{ user: any }>>('/users/profile');
  },

  async updateProfile(userData: {
    firstName?: string;
    lastName?: string;
    avatar?: string;
  }) {
    return apiClient.put<ApiResponse<{ user: any }>>('/users/profile', userData);
  },

  async getAccounts() {
    return apiClient.get<ApiResponse<{ accounts: any[] }>>('/users/accounts');
  },
};

// 交易API
export const tradingApi = {
  async getTrades(params?: {
    page?: number;
    limit?: number;
    status?: string;
    symbol?: string;
  }) {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.append(key, value.toString());
      });
    }
    
    return apiClient.get<ApiResponse<{ 
      trades: any[]; 
      pagination: any 
    }>>(`/trading/trades?${queryParams}`);
  },

  async getOrders(status?: string) {
    const params = status ? `?status=${status}` : '';
    return apiClient.get<ApiResponse<{ orders: any[] }>>(`/trading/orders${params}`);
  },

  async createOrder(orderData: {
    accountId: string;
    symbol: string;
    type: string;
    side: string;
    volume: number;
    price?: number;
    stopLoss?: number;
    takeProfit?: number;
  }) {
    return apiClient.post<ApiResponse<{ order: any }>>('/trading/orders', orderData);
  },

  async cancelOrder(orderId: string) {
    return apiClient.delete<ApiResponse<{}>>(`/trading/orders/${orderId}`);
  },
};

// 策略API
export const strategyApi = {
  async getStrategies() {
    return apiClient.get<ApiResponse<{ strategies: any[] }>>('/strategies');
  },

  async getStrategy(id: string) {
    return apiClient.get<ApiResponse<{ strategy: any }>>(`/strategies/${id}`);
  },

  async createStrategy(strategyData: {
    name: string;
    description?: string;
    config: any;
  }) {
    return apiClient.post<ApiResponse<{ strategy: any }>>('/strategies', strategyData);
  },

  async updateStrategy(id: string, strategyData: {
    name?: string;
    description?: string;
    config?: any;
  }) {
    return apiClient.put<ApiResponse<{ strategy: any }>>(`/strategies/${id}`, strategyData);
  },

  async updateStrategyStatus(id: string, status: string) {
    return apiClient.patch<ApiResponse<{ strategy: any }>>(`/strategies/${id}/status`, { status });
  },

  async deleteStrategy(id: string) {
    return apiClient.delete<ApiResponse<{}>>(`/strategies/${id}`);
  },
};

// 市场数据API
export const marketApi = {
  async getQuotes(symbols?: string[]) {
    const params = symbols ? `?symbols=${symbols.join(',')}` : '';
    return apiClient.get<ApiResponse<{ quotes: any[] }>>(`/market/quotes${params}`);
  },

  async getHistory(symbol: string, timeframe?: string, limit?: number) {
    const params = new URLSearchParams();
    if (timeframe) params.append('timeframe', timeframe);
    if (limit) params.append('limit', limit.toString());
    
    return apiClient.get<ApiResponse<{ 
      symbol: string; 
      timeframe: string; 
      history: any[] 
    }>>(`/market/history/${symbol}?${params}`);
  },

  async getOverview() {
    return apiClient.get<ApiResponse<{ overview: any[] }>>('/market/overview');
  },
};