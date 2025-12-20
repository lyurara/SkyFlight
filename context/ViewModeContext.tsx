import React, { createContext, useContext, useState, useEffect } from 'react';

export type ViewMode = 'simulated' | 'real';

interface ViewModeContextType {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  toggleViewMode: () => void;
}

const ViewModeContext = createContext<ViewModeContextType | null>(null);

export const ViewModeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // 默认模拟模式（程序化地形）- 强制初始化为 simulated
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    // 清除任何可能的缓存状态，确保每次都从 simulated 开始
    try {
      localStorage.removeItem('viewMode');
    } catch (e) {
      // 忽略 localStorage 错误
    }
    console.log('🎮 ViewMode 初始化: simulated (强制)');
    return 'simulated';
  });
  
  // 调试日志：监控模式变化
  useEffect(() => {
    console.log('🎮 ViewMode 当前状态:', viewMode);
  }, [viewMode]);
  
  const toggleViewMode = () => {
    setViewMode(prev => {
      const newMode = prev === 'simulated' ? 'real' : 'simulated';
      console.log('🔄 切换视图模式:', prev, '->', newMode);
      return newMode;
    });
  };
  
  return (
    <ViewModeContext.Provider value={{ viewMode, setViewMode, toggleViewMode }}>
      {children}
    </ViewModeContext.Provider>
  );
};

export const useViewMode = () => {
  const context = useContext(ViewModeContext);
  if (!context) throw new Error('useViewMode must be used within ViewModeProvider');
  return context;
};

