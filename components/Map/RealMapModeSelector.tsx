import React, { useState } from 'react';
import { Wind, Plane, Settings } from 'lucide-react';
import { useRealMapMode } from '../../context/RealMapModeContext';
import { useViewMode } from '../../context/ViewModeContext';
import TravelModeSetup from './TravelModeSetup';

/**
 * 真实地图模式选择器
 * 允许用户在自由漫游和旅行模式之间切换
 */
const RealMapModeSelector: React.FC = () => {
  const { viewMode } = useViewMode();
  const { realMapMode, setRealMapMode } = useRealMapMode();
  const [showTravelSetup, setShowTravelSetup] = useState(false);
  
  // 只在真实模式下显示
  if (viewMode !== 'real') {
    return null;
  }
  
  const handleModeChange = (mode: 'free-roaming' | 'travel') => {
    if (mode === 'travel') {
      // 打开旅行模式设置面板
      setShowTravelSetup(true);
    } else {
      // 直接切换到自由漫游
      setRealMapMode('free-roaming');
    }
  };
  
  return (
    <>
      {/* 右下角上方模式选择器 - 自由漫游和旅行模式并排 */}
      <div className="absolute bottom-32 right-6 z-40">
        <div className="bg-black/80 backdrop-blur-xl rounded-2xl border border-white/20 shadow-2xl overflow-hidden">
          <div className="flex flex-row gap-1 p-2">
            {/* 自由漫游模式 */}
            <button
              onClick={() => handleModeChange('free-roaming')}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-all ${
                realMapMode === 'free-roaming'
                  ? 'bg-gradient-to-r from-sky-cyan/30 to-sky-purple/30 border border-sky-cyan/50'
                  : 'bg-white/5 hover:bg-white/10 border border-transparent'
              }`}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                realMapMode === 'free-roaming' 
                  ? 'bg-sky-cyan/20' 
                  : 'bg-white/10'
              }`}>
                <Wind className={`w-4 h-4 ${
                  realMapMode === 'free-roaming' 
                    ? 'text-sky-cyan' 
                    : 'text-gray-400'
                }`} />
              </div>
              <div className="text-left">
                <div className={`text-xs font-bold ${
                  realMapMode === 'free-roaming' 
                    ? 'text-white' 
                    : 'text-gray-400'
                }`}>
                  自由漫游
                </div>
              </div>
              {realMapMode === 'free-roaming' && (
                <div className="ml-auto w-2 h-2 bg-sky-cyan rounded-full animate-pulse" />
              )}
            </button>
            
            {/* 旅行模式 */}
            <button
              onClick={() => handleModeChange('travel')}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-all ${
                realMapMode === 'travel'
                  ? 'bg-gradient-to-r from-sky-purple/30 to-sky-gold/30 border border-sky-purple/50'
                  : 'bg-white/5 hover:bg-white/10 border border-transparent'
              }`}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                realMapMode === 'travel' 
                  ? 'bg-sky-purple/20' 
                  : 'bg-white/10'
              }`}>
                <Plane className={`w-4 h-4 ${
                  realMapMode === 'travel' 
                    ? 'text-sky-purple' 
                    : 'text-gray-400'
                }`} />
              </div>
              <div className="text-left">
                <div className={`text-xs font-bold ${
                  realMapMode === 'travel' 
                    ? 'text-white' 
                    : 'text-gray-400'
                }`}>
                  旅行模式
                </div>
              </div>
              {realMapMode === 'travel' && (
                <div className="ml-auto w-2 h-2 bg-sky-purple rounded-full animate-pulse" />
              )}
            </button>
          </div>
        </div>
      </div>
      
      {/* 旅行模式设置弹窗 */}
      {showTravelSetup && (
        <TravelModeSetup onClose={() => setShowTravelSetup(false)} />
      )}
    </>
  );
};

export default RealMapModeSelector;

