/**
 * 空中奇遇系统开关按钮
 * 位于飞行页面右侧，点击后切换灵气点显示
 */

import React from 'react';
import { useSpiritPoint } from '../../context/SpiritPointContext';
import { useViewMode } from '../../context/ViewModeContext';

const SpiritToggleButton: React.FC = () => {
  const { isEnabled, setEnabled, spiritPoints } = useSpiritPoint();
  const { viewMode } = useViewMode();
  
  // 只在真实地图模式下显示
  if (viewMode !== 'real') {
    return null;
  }
  
  return (
    <div className="fixed right-6 top-1/2 -translate-y-1/2 z-40">
      <button
        onClick={() => setEnabled(!isEnabled)}
        className={`
          group relative
          w-16 h-16 rounded-full
          flex items-center justify-center
          transition-all duration-300
          ${isEnabled 
            ? 'bg-gradient-to-br from-sky-400 to-blue-500 shadow-lg shadow-sky-500/50' 
            : 'bg-gray-800/60 hover:bg-gray-700/60 shadow-md'
          }
        `}
        title={isEnabled ? '关闭空中奇遇' : '开启空中奇遇'}
      >
        {/* 图标 */}
        <div className="relative">
          {/* 星星图标 */}
          <svg
            className={`w-8 h-8 transition-all duration-300 ${
              isEnabled ? 'text-white scale-110' : 'text-gray-400'
            }`}
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
          </svg>
          
          {/* 激活时的光环效果 */}
          {isEnabled && (
            <>
              <div className="absolute inset-0 animate-ping">
                <svg
                  className="w-8 h-8 text-sky-300 opacity-75"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                </svg>
              </div>
              
              {/* 粒子效果 */}
              <div className="absolute -inset-2">
                {[...Array(6)].map((_, i) => (
                  <div
                    key={i}
                    className="absolute w-1 h-1 bg-sky-300 rounded-full animate-pulse"
                    style={{
                      top: `${50 + 40 * Math.sin((i * Math.PI * 2) / 6)}%`,
                      left: `${50 + 40 * Math.cos((i * Math.PI * 2) / 6)}%`,
                      animationDelay: `${i * 0.1}s`,
                    }}
                  />
                ))}
              </div>
            </>
          )}
        </div>
        
        {/* 灵气点数量指示器 */}
        {isEnabled && spiritPoints.length > 0 && (
          <div className="absolute -top-1 -right-1 w-6 h-6 bg-yellow-400 rounded-full flex items-center justify-center text-xs font-bold text-gray-900 shadow-lg">
            {spiritPoints.length}
          </div>
        )}
        
        {/* Hover提示 */}
        <div className="absolute right-full mr-3 px-3 py-2 bg-gray-900/90 text-white text-sm rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          {isEnabled ? '关闭空中奇遇' : '开启空中奇遇'}
          <div className="text-xs text-gray-400 mt-1">
            {isEnabled ? `已发现 ${spiritPoints.length} 个灵气点` : '探索周边的神秘之地'}
          </div>
        </div>
      </button>
      
      {/* 装饰性文字 */}
      {isEnabled && (
        <div className="mt-3 text-center">
          <div
            className="text-xs text-sky-300 font-light tracking-wider animate-pulse"
            style={{
              textShadow: '0 0 10px rgba(129, 212, 250, 0.5)',
            }}
          >
            灵境寻踪
          </div>
        </div>
      )}
    </div>
  );
};

export default SpiritToggleButton;

