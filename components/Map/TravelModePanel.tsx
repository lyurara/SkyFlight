import React, { useMemo } from 'react';
import { 
  Navigation, 
  MapPin, 
  Target, 
  Clock, 
  Gauge, 
  Pause, 
  Play, 
  X,
  TrendingUp,
  Mountain
} from 'lucide-react';
import { useRealMapMode } from '../../context/RealMapModeContext';
import { useViewMode } from '../../context/ViewModeContext';
import { 
  formatDistance, 
  formatTime, 
  calculateBearing,
  formatBearing
} from '../../utils/navigationUtils';

/**
 * 旅行模式信息面板
 * 显示导航信息、进度、控制按钮等
 */
const TravelModePanel: React.FC = () => {
  const { viewMode } = useViewMode();
  const { 
    realMapMode, 
    travelRoute, 
    travelControl,
    pauseTravel,
    resumeTravel,
    stopTravel,
    currentLocation,
    updateTravelControl
  } = useRealMapMode();
  
  // 只在真实模式的旅行模式下显示
  if (viewMode !== 'real' || realMapMode !== 'travel' || !travelRoute) {
    return null;
  }
  
  // 计算方位
  const bearing = useMemo(() => {
    return calculateBearing(currentLocation, travelRoute.endPoint);
  }, [currentLocation, travelRoute.endPoint]);
  
  // 计算剩余时间
  const remainingTime = useMemo(() => {
    const avgSpeed = 50 * travelControl.speedMultiplier; // m/s
    return travelRoute.remainingDistance / avgSpeed;
  }, [travelRoute.remainingDistance, travelControl.speedMultiplier]);
  
  return (
    <div className="absolute top-4 right-4 z-40">
      <div className="bg-black/80 backdrop-blur-xl rounded-2xl border border-sky-cyan/30 overflow-hidden min-w-[320px] shadow-2xl">
        {/* 顶部标题栏 */}
        <div className="bg-gradient-to-r from-sky-cyan/20 to-sky-purple/20 p-4 border-b border-white/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-sky-cyan/20 rounded-lg flex items-center justify-center">
                <Navigation className="w-5 h-5 text-sky-cyan" />
              </div>
              <div>
                <div className="text-white font-bold">旅行模式</div>
                <div className="text-xs text-gray-400">正在导航中</div>
              </div>
            </div>
            <button
              onClick={stopTravel}
              className="w-8 h-8 bg-white/5 hover:bg-white/10 rounded-lg flex items-center justify-center transition-colors"
              title="退出旅行模式"
            >
              <X className="w-4 h-4 text-gray-400" />
            </button>
          </div>
        </div>
        
        {/* 进度条 */}
        <div className="p-4 border-b border-white/10">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-gray-400">旅行进度</span>
            <span className="text-sm font-bold text-sky-cyan">
              {(travelRoute.currentProgress * 100).toFixed(1)}%
            </span>
          </div>
          <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-sky-cyan to-sky-purple transition-all duration-300 relative"
              style={{ width: `${travelRoute.currentProgress * 100}%` }}
            >
              <div className="absolute inset-0 bg-white/30 animate-pulse" />
            </div>
          </div>
        </div>
        
        {/* 路线信息 */}
        <div className="p-4 space-y-3">
          {/* 起点 */}
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
              <MapPin className="w-4 h-4 text-green-400" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs text-gray-400">起点</div>
              <div className="text-white text-sm font-medium truncate">
                {travelRoute.startPoint.name || '未命名'}
              </div>
            </div>
          </div>
          
          {/* 目的地 */}
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-red-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
              <Target className="w-4 h-4 text-red-400" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs text-gray-400">目的地</div>
              <div className="text-white text-sm font-medium truncate">
                {travelRoute.endPoint.name || '未命名'}
              </div>
            </div>
          </div>
        </div>
        
        {/* 导航信息 */}
        <div className="p-4 bg-white/5 border-t border-white/10">
          <div className="grid grid-cols-2 gap-3">
            {/* 剩余距离 */}
            <div className="bg-black/30 rounded-xl p-3">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="w-3 h-3 text-sky-cyan" />
                <span className="text-xs text-gray-400">剩余距离</span>
              </div>
              <div className="text-lg font-bold text-white">
                {formatDistance(travelRoute.remainingDistance)}
              </div>
            </div>
            
            {/* 预计时间 */}
            <div className="bg-black/30 rounded-xl p-3">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="w-3 h-3 text-sky-purple" />
                <span className="text-xs text-gray-400">预计时间</span>
              </div>
              <div className="text-lg font-bold text-white">
                {formatTime(remainingTime)}
              </div>
            </div>
            
            {/* 航向 */}
            <div className="bg-black/30 rounded-xl p-3">
              <div className="flex items-center gap-2 mb-1">
                <Navigation 
                  className="w-3 h-3 text-green-400 transition-transform duration-300" 
                  style={{ transform: `rotate(${bearing}deg)` }}
                />
                <span className="text-xs text-gray-400">航向</span>
              </div>
              <div className="text-sm font-bold text-white">
                {Math.round(bearing)}° {formatBearing(bearing)}
              </div>
            </div>
            
            {/* 速度倍率 */}
            <div className="bg-black/30 rounded-xl p-3">
              <div className="flex items-center gap-2 mb-1">
                <Gauge className="w-3 h-3 text-sky-gold" />
                <span className="text-xs text-gray-400">速度</span>
              </div>
              <div className="text-sm font-bold text-white">
                {travelControl.speedMultiplier.toFixed(1)}x
              </div>
            </div>
          </div>
        </div>
        
        {/* 速度控制 */}
        {travelControl.canControlSpeed && (
          <div className="p-4 border-t border-white/10">
            <div className="text-xs text-gray-400 mb-2">速度调节</div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => updateTravelControl({ 
                  speedMultiplier: Math.max(0.5, travelControl.speedMultiplier - 0.5) 
                })}
                className="px-3 py-1 bg-white/5 hover:bg-white/10 rounded-lg text-white text-sm transition-colors"
              >
                -
              </button>
              <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-sky-cyan to-sky-gold transition-all duration-300"
                  style={{ width: `${((travelControl.speedMultiplier - 0.5) / 2.5) * 100}%` }}
                />
              </div>
              <button
                onClick={() => updateTravelControl({ 
                  speedMultiplier: Math.min(3.0, travelControl.speedMultiplier + 0.5) 
                })}
                className="px-3 py-1 bg-white/5 hover:bg-white/10 rounded-lg text-white text-sm transition-colors"
              >
                +
              </button>
            </div>
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>0.5x</span>
              <span>1.5x</span>
              <span>3.0x</span>
            </div>
          </div>
        )}
        
        {/* 控制按钮 */}
        <div className="p-4 border-t border-white/10 flex gap-2">
          {travelControl.canPause && (
            <button
              onClick={travelRoute.isPaused ? resumeTravel : pauseTravel}
              className="flex-1 bg-sky-cyan/20 hover:bg-sky-cyan/30 text-sky-cyan rounded-xl py-2 px-4 flex items-center justify-center gap-2 transition-colors font-medium"
            >
              {travelRoute.isPaused ? (
                <>
                  <Play className="w-4 h-4" />
                  <span>继续</span>
                </>
              ) : (
                <>
                  <Pause className="w-4 h-4" />
                  <span>暂停</span>
                </>
              )}
            </button>
          )}
        </div>
        
        {/* 暂停提示 */}
        {travelRoute.isPaused && (
          <div className="px-4 pb-4">
            <div className="bg-yellow-500/20 border border-yellow-500/30 rounded-xl p-3 flex items-center gap-2">
              <Pause className="w-4 h-4 text-yellow-400" />
              <span className="text-xs text-yellow-400">旅行已暂停</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TravelModePanel;

