import React from 'react';
import { Globe, Mountain } from 'lucide-react';
import { useViewMode } from '../context/ViewModeContext';

/**
 * 视图模式切换按钮
 * 设计：现代化玻璃态设计，带动画效果
 */
const ViewModeToggle: React.FC = () => {
  const { viewMode, toggleViewMode } = useViewMode();
  
  // 调试日志：确认按钮显示的模式
  React.useEffect(() => {
    console.log('🔘 ViewModeToggle 当前模式:', viewMode);
  }, [viewMode]);
  
  return (
    <div className="absolute bottom-6 right-32 z-40">
      <button
        onClick={toggleViewMode}
        className="group relative flex items-center gap-2 px-4 py-3 bg-black/60 backdrop-blur-md rounded-2xl border border-white/20 hover:border-sky-cyan/50 transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:shadow-sky-cyan/20"
      >
        {/* 背景光效 */}
        <div className="absolute inset-0 bg-gradient-to-r from-sky-cyan/0 via-sky-cyan/10 to-sky-purple/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl" />
        
        {/* 图标容器 */}
        <div className="relative flex items-center gap-3">
          {/* 模拟模式图标 */}
          <div className={`
            flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-300
            ${viewMode === 'simulated' 
              ? 'bg-sky-cyan/20 text-sky-cyan scale-110' 
              : 'bg-white/5 text-gray-400 scale-90'
            }
          `}>
            <Mountain className="w-5 h-5" />
          </div>
          
          {/* 分隔线 */}
          <div className="w-px h-8 bg-gradient-to-b from-transparent via-white/30 to-transparent" />
          
          {/* 真实模式图标 */}
          <div className={`
            flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-300
            ${viewMode === 'real' 
              ? 'bg-sky-purple/20 text-sky-purple scale-110' 
              : 'bg-white/5 text-gray-400 scale-90'
            }
          `}>
            <Globe className="w-5 h-5" />
          </div>
        </div>
        
        {/* 文字标签 */}
        <div className="relative flex flex-col items-start">
          <span className="text-xs text-gray-400 font-tech">视图模式</span>
          <span className="text-sm font-bold text-white font-tech">
            {viewMode === 'simulated' ? '程序化地形' : '真实地图'}
          </span>
        </div>
        
        {/* 切换提示 */}
        <div className="absolute -top-12 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
          <div className="bg-black/80 backdrop-blur-sm px-3 py-5 rounded-lg text-xs text-white whitespace-nowrap">
            点击切换到{viewMode === 'simulated' ? '真实地图' : '程序化地形'}
          </div>
          <div className="w-2 h-2 bg-black/80 transform rotate-45 mx-auto -mt-1" />
        </div>
      </button>
    </div>
  );
};

export default ViewModeToggle;

