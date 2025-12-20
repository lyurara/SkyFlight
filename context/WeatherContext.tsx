/**
 * 天气系统Context
 * 管理天气状态、API调用、天气过渡动画
 */

import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { WeatherType, WeatherState, WeatherVisualConfig } from '../types/weather';
import { fetchWeatherByLocation, mapWeatherType } from '../utils/weatherApi';
import { getWeatherPreset, interpolateWeatherConfig } from '../utils/weatherPresets';

interface WeatherContextType {
  weatherState: WeatherState;
  visualConfig: WeatherVisualConfig;
  isTransitioning: boolean;
  updateWeatherByLocation: (lng: number, lat: number) => Promise<void>;
  setWeatherType: (type: WeatherType) => void;
  enableAutoUpdate: (enabled: boolean) => void;
  isAutoUpdateEnabled: boolean;
}

const WeatherContext = createContext<WeatherContextType | null>(null);

// 天气过渡持续时间（秒）
const TRANSITION_DURATION = 25; // 20-30秒渐变

// 自动更新间隔（毫秒）
const AUTO_UPDATE_INTERVAL = 10 * 60 * 1000; // 10分钟

export const WeatherProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // 当前天气状态
  const [weatherState, setWeatherState] = useState<WeatherState>({
    type: WeatherType.SUNNY,
    temperature: 20,
    humidity: 60,
    windSpeed: 10,
    windDirection: '东',
    visibility: 10,
    isNight: false,
    transitionProgress: 1, // 1表示过渡完成
    lastUpdate: Date.now(),
    location: {
      city: '未知',
      province: '未知',
    },
  });

  // 当前视觉配置
  const [visualConfig, setVisualConfig] = useState<WeatherVisualConfig>(
    getWeatherPreset(WeatherType.SUNNY)
  );

  // 过渡状态
  const [isTransitioning, setIsTransitioning] = useState(false);
  const transitionStartTimeRef = useRef(0);
  const fromConfigRef = useRef<WeatherVisualConfig>(getWeatherPreset(WeatherType.SUNNY));
  const toConfigRef = useRef<WeatherVisualConfig>(getWeatherPreset(WeatherType.SUNNY));

  // 自动更新开关
  const [isAutoUpdateEnabled, setIsAutoUpdateEnabled] = useState(true);
  const autoUpdateTimerRef = useRef<number | null>(null);

  // 上次请求的位置（避免重复请求）
  const lastRequestLocationRef = useRef({ lng: 0, lat: 0 });

  /**
   * 根据位置更新天气
   */
  const updateWeatherByLocation = useCallback(async (lng: number, lat: number) => {
    // 检查位置变化是否足够大（至少移动1km）
    const distance = Math.sqrt(
      Math.pow((lng - lastRequestLocationRef.current.lng) * 85, 2) +
      Math.pow((lat - lastRequestLocationRef.current.lat) * 111, 2)
    );

    if (distance < 1 && weatherState.lastUpdate > Date.now() - 5 * 60 * 1000) {
      // 位置变化小于1km且最近5分钟内更新过，跳过
      return;
    }

    try {
      console.log('🌤️ 获取天气数据:', { lng, lat });
      const weatherData = await fetchWeatherByLocation(lng, lat);

      if (!weatherData.lives || weatherData.lives.length === 0) {
        console.warn('⚠️ 天气数据为空');
        return;
      }

      const liveData = weatherData.lives[0];
      const hour = new Date().getHours();
      const isNight = hour < 6 || hour >= 18;
      const newWeatherType = mapWeatherType(liveData.weather, hour);

      console.log('🌤️ 天气更新:', {
        city: liveData.city,
        weather: liveData.weather,
        type: newWeatherType,
        temperature: liveData.temperature,
        isNight,
      });

      // 更新天气状态
      const newState: WeatherState = {
        type: newWeatherType,
        temperature: parseInt(liveData.temperature) || 20,
        humidity: parseInt(liveData.humidity) || 60,
        windSpeed: 20, // 从windpower解析
        windDirection: liveData.winddirection || '东',
        visibility: 10, // 默认10km
        isNight,
        transitionProgress: 0, // 开始新的过渡
        lastUpdate: Date.now(),
        location: {
          city: liveData.city,
          province: liveData.province,
        },
      };

      // 如果天气类型变化，启动过渡动画
      if (newWeatherType !== weatherState.type) {
        startWeatherTransition(newWeatherType);
      }

      setWeatherState(newState);
      lastRequestLocationRef.current = { lng, lat };
    } catch (error) {
      console.error('❌ 获取天气失败:', error);
    }
  }, [weatherState.type, weatherState.lastUpdate]);

  /**
   * 手动设置天气类型（用于测试或手动控制）
   */
  const setWeatherType = useCallback((type: WeatherType) => {
    console.log('🌤️ 手动设置天气:', type);
    startWeatherTransition(type);
    setWeatherState(prev => ({
      ...prev,
      type,
      transitionProgress: 0,
      lastUpdate: Date.now(),
    }));
  }, []);

  /**
   * 启动天气过渡动画
   */
  const startWeatherTransition = useCallback((targetType: WeatherType) => {
    fromConfigRef.current = visualConfig;
    toConfigRef.current = getWeatherPreset(targetType);
    transitionStartTimeRef.current = performance.now();
    setIsTransitioning(true);
    console.log('🌈 开始天气过渡:', weatherState.type, '->', targetType);
  }, [visualConfig, weatherState.type]);

  /**
   * 天气过渡动画循环
   */
  useEffect(() => {
    if (!isTransitioning) return;

    let animationFrameId: number;

    const updateTransition = () => {
      const elapsed = (performance.now() - transitionStartTimeRef.current) / 1000;
      const progress = Math.min(elapsed / TRANSITION_DURATION, 1);

      // 使用缓动函数（ease-in-out）
      const easedProgress = progress < 0.5
        ? 2 * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;

      // 插值计算当前视觉配置
      const currentConfig = interpolateWeatherConfig(
        fromConfigRef.current,
        toConfigRef.current,
        easedProgress
      );

      setVisualConfig(currentConfig);
      setWeatherState(prev => ({ ...prev, transitionProgress: progress }));

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(updateTransition);
      } else {
        setIsTransitioning(false);
        console.log('✅ 天气过渡完成');
      }
    };

    animationFrameId = requestAnimationFrame(updateTransition);

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [isTransitioning]);

  /**
   * 自动更新天气
   */
  const enableAutoUpdate = useCallback((enabled: boolean) => {
    setIsAutoUpdateEnabled(enabled);
    console.log('🔄 天气自动更新:', enabled ? '开启' : '关闭');
  }, []);

  /**
   * 定期更新天气（如果启用）
   */
  useEffect(() => {
    if (!isAutoUpdateEnabled) {
      if (autoUpdateTimerRef.current) {
        clearInterval(autoUpdateTimerRef.current);
        autoUpdateTimerRef.current = null;
      }
      return;
    }

    // 设置定时器
    autoUpdateTimerRef.current = window.setInterval(() => {
      // 这里需要从外部获取当前位置
      // 实际使用时应该从MapContext或FlightContext获取
      console.log('🔄 自动更新天气（需要位置信息）');
    }, AUTO_UPDATE_INTERVAL);

    return () => {
      if (autoUpdateTimerRef.current) {
        clearInterval(autoUpdateTimerRef.current);
      }
    };
  }, [isAutoUpdateEnabled]);

  return (
    <WeatherContext.Provider
      value={{
        weatherState,
        visualConfig,
        isTransitioning,
        updateWeatherByLocation,
        setWeatherType,
        enableAutoUpdate,
        isAutoUpdateEnabled,
      }}
    >
      {children}
    </WeatherContext.Provider>
  );
};

export const useWeather = () => {
  const context = useContext(WeatherContext);
  if (!context) throw new Error('useWeather must be used within WeatherProvider');
  return context;
};

