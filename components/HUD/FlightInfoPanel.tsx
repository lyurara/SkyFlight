import React from 'react';
import { MapPin, Mountain, Navigation, Compass, Gauge, Lock } from 'lucide-react';
import { useViewMode } from '../../context/ViewModeContext';

// 格式化速度显示
const formatSpeed = (speedKmh: number): string => {
  if (speedKmh >= 1000) {
    return `${(speedKmh / 1000).toFixed(1)}k`;
  }
  return `${Math.round(speedKmh)}`;
};

// 获取速度等级颜色
const getSpeedTierClass = (speedKmh: number): string => {
  if (speedKmh >= 8000) return 'text-red-400';
  if (speedKmh >= 5000) return 'text-orange-400';
  if (speedKmh >= 2000) return 'text-yellow-400';
  if (speedKmh >= 500) return 'text-sky-400';
  return 'text-white';
};

interface FlightInfoPanelProps {
  position: { lng: number; lat: number };
  altitude: number;
  heading: number;
  isGrounded: boolean;
  altitudeLocked?: boolean;
  locationName?: string;
  speedKmh?: number;
}

/**
 * 飞行信息面板
 * 显示经纬度、高度、方向等信息
 */
const FlightInfoPanel: React.FC<FlightInfoPanelProps> = ({
  position,
  altitude,
  heading,
  isGrounded,
  altitudeLocked = false,
  locationName,
  speedKmh = 0
}) => {
  const { viewMode } = useViewMode();
  
  // 只在真实模式下显示
  if (viewMode !== 'real') return null;
  
  // 计算真实高度（使用指数曲线，与地图缩放一致）
  // altitude 0-1 映射到 0-15000米，使用指数曲线让高度变化更真实
  const getActualAltitude = (normalizedAlt: number): number => {
    const maxAltitude = 15000; // 最大高度15km
    return Math.pow(normalizedAlt, 1.8) * maxAltitude;
  };
  
  const realAltitude = isGrounded ? 2 : Math.round(getActualAltitude(altitude));
  
  // 方向文字
  const getDirectionText = (deg: number) => {
    const directions = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
    const index = Math.round(((deg % 360) + 360) % 360 / 45) % 8;
    return directions[index];
  };
  
  // 格式化经纬度
  const formatCoord = (value: number, isLat: boolean) => {
    const abs = Math.abs(value);
    const deg = Math.floor(abs);
    const min = Math.floor((abs - deg) * 60);
    const sec = ((abs - deg) * 60 - min) * 60;
    const dir = isLat ? (value >= 0 ? 'N' : 'S') : (value >= 0 ? 'E' : 'W');
    return `${deg}°${min}'${sec.toFixed(1)}"${dir}`;
  };
  
  return (
    <div className="absolute top-4 left-4 z-40">
      <div className="bg-black/70 backdrop-blur-md rounded-2xl p-4 text-white min-w-[280px] border border-white/10">
        {/* 标题 */}
        <div className="flex items-center gap-2 mb-3 pb-2 border-b border-white/20">
          <div className={`w-2 h-2 rounded-full ${isGrounded ? 'bg-green-400' : (altitudeLocked ? 'bg-red-400' : 'bg-sky-cyan')} animate-pulse`} />
          <span className="text-sm font-tech text-gray-300">
            {isGrounded ? '地面模式' : '飞行模式'}
          </span>
          {!isGrounded && altitudeLocked && (
            <Lock size={14} className="text-red-400 animate-pulse" />
          )}
          <span className="ml-auto text-xs text-sky-cyan font-tech">真实地图</span>
        </div>
        
        {/* 位置名称 */}
        {locationName && (
          <div className="mb-3">
            <div className="text-xs text-gray-400 mb-1">当前位置</div>
            <div className="text-lg font-bold text-white truncate">{locationName}</div>
          </div>
        )}
        
        {/* 坐标信息 */}
        <div className="grid grid-cols-2 gap-3 mb-3">
          {/* 经度 */}
          <div className="bg-white/5 rounded-lg p-2">
            <div className="flex items-center gap-1 text-xs text-gray-400 mb-1">
              <MapPin className="w-3 h-3" />
              <span>经度</span>
            </div>
            <div className="text-sm font-mono text-sky-cyan">
              {position.lng.toFixed(6)}°
            </div>
            <div className="text-xs text-gray-500">
              {formatCoord(position.lng, false)}
            </div>
          </div>
          
          {/* 纬度 */}
          <div className="bg-white/5 rounded-lg p-2">
            <div className="flex items-center gap-1 text-xs text-gray-400 mb-1">
              <MapPin className="w-3 h-3" />
              <span>纬度</span>
            </div>
            <div className="text-sm font-mono text-sky-purple">
              {position.lat.toFixed(6)}°
            </div>
            <div className="text-xs text-gray-500">
              {formatCoord(position.lat, true)}
            </div>
          </div>
        </div>
        
        {/* 高度、速度和方向 */}
        <div className="grid grid-cols-3 gap-3">
          {/* 高度 */}
          <div className="bg-white/5 rounded-lg p-2">
            <div className="flex items-center gap-1 text-xs text-gray-400 mb-1">
              <Mountain className="w-3 h-3" />
              <span>海拔</span>
            </div>
            <div className="text-lg font-bold text-sky-gold">
              {realAltitude.toLocaleString()}
              <span className="text-xs text-gray-400 ml-1">m</span>
            </div>
          </div>
          
          {/* 速度 */}
          <div className="bg-white/5 rounded-lg p-2">
            <div className="flex items-center gap-1 text-xs text-gray-400 mb-1">
              <Gauge className="w-3 h-3" />
              <span>速度</span>
            </div>
            <div className={`text-lg font-bold ${getSpeedTierClass(speedKmh)}`}>
              {formatSpeed(speedKmh)}
              <span className="text-xs text-gray-400 ml-1">km/h</span>
            </div>
          </div>
          
          {/* 方向 */}
          <div className="bg-white/5 rounded-lg p-2">
            <div className="flex items-center gap-1 text-xs text-gray-400 mb-1">
              <Compass className="w-3 h-3" />
              <span>航向</span>
            </div>
            <div className="flex items-center gap-1">
              <Navigation 
                className="w-3 h-3 text-sky-cyan transition-transform duration-300" 
                style={{ transform: `rotate(${heading}deg)` }}
              />
              <span className="text-sm font-bold text-white">
                {Math.round(((heading % 360) + 360) % 360)}°
              </span>
            </div>
          </div>
        </div>
        
        {/* 地面模式提示 */}
        {isGrounded && (
          <div className="mt-3 pt-2 border-t border-white/10">
            <div className="flex items-center gap-2 text-xs text-green-400">
              <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
              <span>已着陆 - 3D漫游模式</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FlightInfoPanel;

