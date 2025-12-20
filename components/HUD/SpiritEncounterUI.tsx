/**
 * 空中奇遇UI组件
 * 当灵气点被触发时，显示地点名称和意境文案
 */

import React, { useEffect, useState } from 'react';
import { useSpiritPoint } from '../../context/SpiritPointContext';

const SpiritEncounterUI: React.FC = () => {
  const { triggeredPoint } = useSpiritPoint();
  const [isVisible, setIsVisible] = useState(false);
  const [displayPoint, setDisplayPoint] = useState<typeof triggeredPoint>(null);
  
  useEffect(() => {
    if (triggeredPoint) {
      // 新的触发
      setDisplayPoint(triggeredPoint);
      setIsVisible(true);
      
      // 2.5秒后开始淡出
      const fadeOutTimer = setTimeout(() => {
        setIsVisible(false);
      }, 2500);
      
      // 3.5秒后完全清除（等待淡出动画完成）
      const clearTimer = setTimeout(() => {
        setDisplayPoint(null);
      }, 3500);
      
      return () => {
        clearTimeout(fadeOutTimer);
        clearTimeout(clearTimer);
      };
    }
  }, [triggeredPoint]);
  
  if (!displayPoint) {
    return null;
  }
  
  return (
    <div
      className={`
        fixed inset-0 flex items-center justify-center pointer-events-none
        transition-opacity duration-1000
        ${isVisible ? 'opacity-100' : 'opacity-0'}
      `}
      style={{ zIndex: 100 }}
    >
      <div className="text-center space-y-4">
        {/* 地点名称 */}
        <div
          className="text-5xl font-bold text-white tracking-wider"
          style={{
            textShadow: '0 0 20px rgba(79, 195, 247, 0.8), 0 0 40px rgba(79, 195, 247, 0.5)',
            filter: 'drop-shadow(0 4px 12px rgba(0, 0, 0, 0.5))',
          }}
        >
          {displayPoint.name}
        </div>
        
        {/* 意境文案 */}
        {displayPoint.poem && (
          <div
            className="text-3xl text-sky-200 tracking-widest font-light"
            style={{
              textShadow: '0 0 15px rgba(129, 212, 250, 0.6), 0 0 30px rgba(129, 212, 250, 0.3)',
              filter: 'drop-shadow(0 2px 8px rgba(0, 0, 0, 0.4))',
            }}
          >
            {displayPoint.poem}
          </div>
        )}
        
        {/* 装饰性光效 */}
        <div className="flex justify-center space-x-2 mt-6">
          <div
            className="w-2 h-2 rounded-full bg-sky-400 animate-pulse"
            style={{
              boxShadow: '0 0 10px rgba(79, 195, 247, 0.8)',
            }}
          />
          <div
            className="w-2 h-2 rounded-full bg-sky-300 animate-pulse"
            style={{
              boxShadow: '0 0 10px rgba(129, 212, 250, 0.8)',
              animationDelay: '0.2s',
            }}
          />
          <div
            className="w-2 h-2 rounded-full bg-sky-400 animate-pulse"
            style={{
              boxShadow: '0 0 10px rgba(79, 195, 247, 0.8)',
              animationDelay: '0.4s',
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default SpiritEncounterUI;

