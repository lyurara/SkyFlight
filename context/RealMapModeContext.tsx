import React, { createContext, useContext, useState, useCallback, useRef } from 'react';

// 真实地图的子模式
export type RealMapMode = 'free-roaming' | 'travel';

// 位置信息
export interface Location {
  lng: number;
  lat: number;
  name?: string;
  address?: string;
}

// 旅行路线配置
export interface TravelRoute {
  startPoint: Location;
  endPoint: Location;
  currentProgress: number; // 0-1之间，表示旅行进度
  totalDistance: number; // 总距离（米）
  remainingDistance: number; // 剩余距离（米）
  estimatedTime: number; // 预计时间（秒）
  isActive: boolean;
  isPaused: boolean;
  waypoints?: Location[]; // 途经点（未来扩展）
}

// 旅行模式控制
export interface TravelControl {
  speedMultiplier: number; // 速度倍数 0.5-3.0
  canControlAltitude: boolean; // 是否允许控制高度
  canControlSpeed: boolean; // 是否允许控制速度
  canPause: boolean; // 是否允许暂停
  autoFollow: boolean; // 是否自动跟随路线
}

interface RealMapModeContextType {
  // 模式管理
  realMapMode: RealMapMode;
  setRealMapMode: (mode: RealMapMode) => void;
  
  // 旅行路线
  travelRoute: TravelRoute | null;
  setTravelRoute: (route: TravelRoute | null) => void;
  
  // 旅行控制
  travelControl: TravelControl;
  updateTravelControl: (control: Partial<TravelControl>) => void;
  
  // 旅行操作
  startTravel: (start: Location, end: Location) => void;
  pauseTravel: () => void;
  resumeTravel: () => void;
  stopTravel: () => void;
  updateProgress: (progress: number) => void;
  
  // 位置管理
  currentLocation: Location;
  setCurrentLocation: (location: Location) => void;
  
  // 用户定位
  isLocating: boolean;
  getUserLocation: () => Promise<Location | null>;
}

const RealMapModeContext = createContext<RealMapModeContextType | null>(null);

export const RealMapModeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [realMapMode, setRealMapMode] = useState<RealMapMode>('free-roaming');
  const [travelRoute, setTravelRoute] = useState<TravelRoute | null>(null);
  const [travelControl, setTravelControl] = useState<TravelControl>({
    speedMultiplier: 1.0,
    canControlAltitude: true,
    canControlSpeed: true,
    canPause: true,
    autoFollow: true,
  });
  
  const [currentLocation, setCurrentLocation] = useState<Location>({
    lng: 116.397428,
    lat: 39.90923,
    name: '北京市天安门',
  });
  
  const [isLocating, setIsLocating] = useState(false);
  
  // 计算两点之间的距离（Haversine公式）
  const calculateDistance = useCallback((point1: Location, point2: Location): number => {
    const R = 6371000; // 地球半径（米）
    const lat1 = point1.lat * Math.PI / 180;
    const lat2 = point2.lat * Math.PI / 180;
    const deltaLat = (point2.lat - point1.lat) * Math.PI / 180;
    const deltaLng = (point2.lng - point1.lng) * Math.PI / 180;
    
    const a = Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
              Math.cos(lat1) * Math.cos(lat2) *
              Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    
    return R * c;
  }, []);
  
  // 开始旅行
  const startTravel = useCallback((start: Location, end: Location) => {
    const distance = calculateDistance(start, end);
    const avgSpeed = 50; // 平均速度 50m/s (约180km/h)
    const estimatedTime = distance / avgSpeed;
    
    const route: TravelRoute = {
      startPoint: start,
      endPoint: end,
      currentProgress: 0,
      totalDistance: distance,
      remainingDistance: distance,
      estimatedTime,
      isActive: true,
      isPaused: false,
    };
    
    setTravelRoute(route);
    setCurrentLocation(start);
    setRealMapMode('travel');
    
    console.log('🛫 开始旅行:', {
      from: start.name || `${start.lng.toFixed(4)}, ${start.lat.toFixed(4)}`,
      to: end.name || `${end.lng.toFixed(4)}, ${end.lat.toFixed(4)}`,
      distance: `${(distance / 1000).toFixed(2)}km`,
      estimatedTime: `${(estimatedTime / 60).toFixed(1)}分钟`,
    });
  }, [calculateDistance]);
  
  // 暂停旅行
  const pauseTravel = useCallback(() => {
    if (travelRoute && travelControl.canPause) {
      setTravelRoute({ ...travelRoute, isPaused: true });
    }
  }, [travelRoute, travelControl.canPause]);
  
  // 恢复旅行
  const resumeTravel = useCallback(() => {
    if (travelRoute) {
      setTravelRoute({ ...travelRoute, isPaused: false });
    }
  }, [travelRoute]);
  
  // 停止旅行
  const stopTravel = useCallback(() => {
    setTravelRoute(null);
    setRealMapMode('free-roaming');
    console.log('🛬 旅行已停止');
  }, []);
  
  // 更新旅行进度
  const updateProgress = useCallback((progress: number) => {
    if (travelRoute) {
      const clampedProgress = Math.max(0, Math.min(1, progress));
      const remainingDistance = travelRoute.totalDistance * (1 - clampedProgress);
      
      setTravelRoute({
        ...travelRoute,
        currentProgress: clampedProgress,
        remainingDistance,
      });
      
      // 如果到达目的地
      if (clampedProgress >= 0.99) {
        console.log('🎉 已到达目的地！');
        setTimeout(() => stopTravel(), 2000);
      }
    }
  }, [travelRoute, stopTravel]);
  
  // 更新旅行控制
  const updateTravelControl = useCallback((control: Partial<TravelControl>) => {
    setTravelControl(prev => ({ ...prev, ...control }));
  }, []);
  
  // 获取用户当前位置
  const getUserLocation = useCallback(async (): Promise<Location | null> => {
    setIsLocating(true);
    
    try {
      // 使用浏览器地理定位API
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        if (!navigator.geolocation) {
          reject(new Error('浏览器不支持地理定位'));
          return;
        }
        
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        });
      });
      
      const location: Location = {
        lng: position.coords.longitude,
        lat: position.coords.latitude,
        name: '当前位置',
      };
      
      // 使用高德地图逆地理编码获取地址
      if (typeof window.AMap !== 'undefined') {
        const geocoder = new window.AMap.Geocoder();
        await new Promise<void>((resolve) => {
          geocoder.getAddress([location.lng, location.lat], (status: string, result: any) => {
            if (status === 'complete' && result.info === 'OK') {
              const address = result.regeocode.formattedAddress;
              location.address = address;
              location.name = result.regeocode.addressComponent.district || 
                              result.regeocode.addressComponent.city || 
                              '当前位置';
            }
            resolve();
          });
        });
      }
      
      setIsLocating(false);
      return location;
    } catch (error) {
      console.error('获取用户位置失败:', error);
      setIsLocating(false);
      return null;
    }
  }, []);
  
  return (
    <RealMapModeContext.Provider value={{
      realMapMode,
      setRealMapMode,
      travelRoute,
      setTravelRoute,
      travelControl,
      updateTravelControl,
      startTravel,
      pauseTravel,
      resumeTravel,
      stopTravel,
      updateProgress,
      currentLocation,
      setCurrentLocation,
      isLocating,
      getUserLocation,
    }}>
      {children}
    </RealMapModeContext.Provider>
  );
};

export const useRealMapMode = () => {
  const context = useContext(RealMapModeContext);
  if (!context) throw new Error('useRealMapMode must be used within RealMapModeProvider');
  return context;
};

