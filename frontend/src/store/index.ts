import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string;
  email: string;
  username: string;
  firstName?: string;
  lastName?: string;
  avatar?: string;
}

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

interface AuthState {
  user: User | null;
  token: string | null;
  accounts: Account[];
  isAuthenticated: boolean;
  setUser: (user: User) => void;
  setToken: (token: string) => void;
  setAccounts: (accounts: Account[]) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      accounts: [],
      isAuthenticated: false,
      
      setUser: (user: User) => set({ user, isAuthenticated: true }),
      
      setToken: (token: string) => set({ token }),
      
      setAccounts: (accounts: Account[]) => set({ accounts }),
      
      logout: () => set({ 
        user: null, 
        token: null, 
        accounts: [], 
        isAuthenticated: false 
      }),
    }),
    {
      name: 'auth-storage',
      skipHydration: true,
      partialize: (state) => ({ 
        token: state.token, 
        user: state.user,
        isAuthenticated: state.isAuthenticated 
      }),
    }
  )
);

// 交易数据状态
interface MarketData {
  symbol: string;
  bid: number;
  ask: number;
  spread: number;
  timestamp: string;
}

interface Trade {
  id: string;
  symbol: string;
  type: string;
  volume: number;
  openPrice: number;
  closePrice?: number;
  openTime: string;
  closeTime?: string;
  profit?: number;
  status: string;
}

interface Order {
  id: string;
  symbol: string;
  type: string;
  side: string;
  volume: number;
  price?: number;
  status: string;
  createdAt: string;
}

interface TradingState {
  marketData: MarketData[];
  trades: Trade[];
  orders: Order[];
  selectedSymbol: string;
  
  setMarketData: (data: MarketData[]) => void;
  setTrades: (trades: Trade[]) => void;
  setOrders: (orders: Order[]) => void;
  setSelectedSymbol: (symbol: string) => void;
  
  updateQuote: (symbol: string, bid: number, ask: number) => void;
}

export const useTradingStore = create<TradingState>((set, get) => ({
  marketData: [],
  trades: [],
  orders: [],
  selectedSymbol: 'EURUSD',
  
  setMarketData: (data: MarketData[]) => set({ marketData: data }),
  
  setTrades: (trades: Trade[]) => set({ trades }),
  
  setOrders: (orders: Order[]) => set({ orders }),
  
  setSelectedSymbol: (symbol: string) => set({ selectedSymbol: symbol }),
  
  updateQuote: (symbol: string, bid: number, ask: number) => {
    const { marketData } = get();
    const updatedData = marketData.map(item => 
      item.symbol === symbol 
        ? { ...item, bid, ask, spread: Number((ask - bid).toFixed(4)), timestamp: new Date().toISOString() }
        : item
    );
    set({ marketData: updatedData });
  },
}));