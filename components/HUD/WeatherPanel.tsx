/**
 * 天气控制面板
 * 显示当前天气信息，支持手动切换天气类型
 */

import React, { useState } from 'react';
import { 
  Cloud, 
  CloudRain, 
  CloudSnow, 
  CloudFog, 
  Sun, 
  CloudDrizzle,
  Moon,
  CloudMoon,
  Droplets,
  Wind,
  Eye,
  MapPin,
  RefreshCw,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import clsx from 'clsx';
import { useWeather } from '../../context/WeatherContext';
import { WeatherType } from '../../types/weather';

// 天气类型图标映射
const WEATHER_ICONS: Record<WeatherType, React.ReactNode> = {
  [WeatherType.SUNNY]: <Sun size={20} />,
  [WeatherType.CLOUDY]: <Cloud size={20} />,
  [WeatherType.OVERCAST]: <CloudDrizzle size={20} />,
  [WeatherType.RAIN]: <CloudRain size={20} />,
  [WeatherType.HEAVY_RAIN]: <CloudRain size={20} className="animate-pulse" />,
  [WeatherType.FOG]: <CloudFog size={20} />,
  [WeatherType.SNOW]: <CloudSnow size={20} />,
  [WeatherType.NIGHT]: <Moon size={20} />,
  [WeatherType.NIGHT_RAIN]: <CloudMoon size={20} />,
  [WeatherType.NIGHT_FOG]: <CloudMoon size={20} />,
};

// 天气类型中文名称
const WEATHER_NAMES: Record<WeatherType, string> = {
  [WeatherType.SUNNY]: '晴天',
  [WeatherType.CLOUDY]: '多云',
  [WeatherType.OVERCAST]: '阴天',
  [WeatherType.RAIN]: '雨',
  [WeatherType.HEAVY_RAIN]: '大雨',
  [WeatherType.FOG]: '雾',
  [WeatherType.SNOW]: '雪',
  [WeatherType.NIGHT]: '夜晚',
  [WeatherType.NIGHT_RAIN]: '夜雨',
  [WeatherType.NIGHT_FOG]: '夜雾',
};

// 天气类型颜色
const WEATHER_COLORS: Record<WeatherType, string> = {
  [WeatherType.SUNNY]: 'text-yellow-400 border-yellow-400/30 bg-yellow-950/40',
  [WeatherType.CLOUDY]: 'text-gray-300 border-gray-400/30 bg-gray-800/40',
  [WeatherType.OVERCAST]: 'text-gray-400 border-gray-500/30 bg-gray-900/40',
  [WeatherType.RAIN]: 'text-blue-400 border-blue-400/30 bg-blue-950/40',
  [WeatherType.HEAVY_RAIN]: 'text-blue-500 border-blue-500/30 bg-blue-900/40',
  [WeatherType.FOG]: 'text-cyan-300 border-cyan-400/30 bg-cyan-950/40',
  [WeatherType.SNOW]: 'text-white border-white/30 bg-slate-800/40',
  [WeatherType.NIGHT]: 'text-indigo-300 border-indigo-400/30 bg-indigo-950/40',
  [WeatherType.NIGHT_RAIN]: 'text-indigo-400 border-indigo-500/30 bg-indigo-900/40',
  [WeatherType.NIGHT_FOG]: 'text-indigo-300 border-indigo-400/30 bg-indigo-950/40',
};

const WeatherPanel: React.FC = () => {
  const { weatherState, isTransitioning, setWeatherType, enableAutoUpdate, isAutoUpdateEnabled } = useWeather();
  const [isExpanded, setIsExpanded] = useState(false);

  const currentWeatherColor = WEATHER_COLORS[weatherState.type];

  return (
    <div className="absolute top-24 right-6 z-20 pointer-events-auto">
      {/* 主面板 */}
      <div className={clsx(
        "backdrop-blur-md rounded-xl border transition-all duration-300",
        currentWeatherColor,
        isExpanded ? "w-80" : "w-64"
      )}>
        {/* 头部 - 当前天气 */}
        <div 
          className="p-4 cursor-pointer select-none"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              {WEATHER_ICONS[weatherState.type]}
              <span className="font-bold text-sm tracking-wider">
                {WEATHER_NAMES[weatherState.type]}
              </span>
            </div>
            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </div>

          {/* 天气信息 */}
          <div className="space-y-1 text-xs text-white/70">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1">
                <MapPin size={12} />
                {weatherState.location.city}
              </span>
              <span className="font-mono">{weatherState.temperature}°C</span>
            </div>
            
            {isTransitioning && (
              <div className="mt-2">
                <div className="flex items-center justify-between text-[10px] mb-1">
                  <span>天气过渡中...</span>
                  <span>{Math.round(weatherState.transitionProgress * 100)}%</span>
                </div>
                <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-sky-cyan transition-all duration-300"
                    style={{ width: `${weatherState.transitionProgress * 100}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 展开内容 */}
        {isExpanded && (
          <div className="border-t border-white/10 p-4 space-y-4">
            {/* 详细信息 */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="flex items-center gap-2">
                <Droplets size={14} className="text-white/50" />
                <span>湿度 {weatherState.humidity}%</span>
              </div>
              <div className="flex items-center gap-2">
                <Wind size={14} className="text-white/50" />
                <span>{weatherState.windDirection}风 {weatherState.windSpeed}km/h</span>
              </div>
              <div className="flex items-center gap-2">
                <Eye size={14} className="text-white/50" />
                <span>能见度 {weatherState.visibility}km</span>
              </div>
            </div>

            {/* 天气选择器 */}
            <div>
              <div className="text-xs text-white/50 mb-2 uppercase tracking-wider">切换天气</div>
              <div className="grid grid-cols-3 gap-2">
                {Object.values(WeatherType).map((type) => (
                  <button
                    key={type}
                    onClick={() => setWeatherType(type)}
                    className={clsx(
                      "p-2 rounded-lg border transition-all duration-200 flex flex-col items-center gap-1",
                      weatherState.type === type
                        ? "border-sky-cyan bg-sky-cyan/20 text-sky-cyan"
                        : "border-white/10 bg-white/5 text-white/60 hover:border-white/30 hover:bg-white/10"
                    )}
                  >
                    {WEATHER_ICONS[type]}
                    <span className="text-[9px]">{WEATHER_NAMES[type]}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 自动更新开关 */}
            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <div className="flex items-center gap-2 text-xs">
                <RefreshCw size={14} className={isAutoUpdateEnabled ? "text-sky-cyan animate-spin" : "text-white/50"} />
                <span>实时天气</span>
              </div>
              <button
                onClick={() => enableAutoUpdate(!isAutoUpdateEnabled)}
                className={clsx(
                  "w-10 h-5 rounded-full transition-colors relative",
                  isAutoUpdateEnabled ? "bg-sky-cyan" : "bg-white/20"
                )}
              >
                <div className={clsx(
                  "absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform",
                  isAutoUpdateEnabled ? "left-5" : "left-0.5"
                )} />
              </button>
            </div>

            {/* 更新时间 */}
            <div className="text-[10px] text-white/40 text-center">
              最后更新: {new Date(weatherState.lastUpdate).toLocaleTimeString('zh-CN')}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WeatherPanel;

