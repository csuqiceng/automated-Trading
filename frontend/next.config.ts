import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 优化水合配置
  experimental: {
    optimizePackageImports: ['zustand']
  },
  
  // 禁用一些可能导致水合问题的特性
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production'
  },

  // 严格模式
  reactStrictMode: true
};

export default nextConfig;
