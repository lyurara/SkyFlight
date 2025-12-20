/**
 * 空中奇遇系统 - 灵气点状态管理
 */

import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { SpiritPoint } from '../types/spiritPoint';
import { fetchSpiritPoints } from '../utils/poiApi';
import { matchPoem } from '../utils/poemPresets';
import { useViewMode } from './ViewModeContext';

interface SpiritPointContextType {
  spiritPoints: SpiritPoint[];
  isEnabled: boolean;
  setEnabled: (enabled: boolean) => void;
  triggeredPoint: SpiritPoint | null;
  updateUserLocation: (lng: number, lat: number) => void;
  checkDistance: (userLng: number, userLat: number) => void;
  userLocation: { lng: number; lat: number };
}

const SpiritPointContext = createContext<SpiritPointContextType | null>(null);

// 距离阈值
const ACTIVE_DISTANCE = 700;   // 700m内激活
const TRIGGER_DISTANCE = 300;  // 300m内可触发
const DESTROY_DISTANCE = 1000; // 1000m外销毁
const TRIGGER_DURATION = 1500; // 停留1.5秒触发

// 刷新控制
const REFRESH_INTERVAL = 15000; // 15秒刷新一次
const REFRESH_DISTANCE = 2000;  // 或移动2km刷新

export const SpiritPointProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { viewMode } = useViewMode();
  const [spiritPoints, setSpiritPoints] = useState<SpiritPoint[]>([]);
  const [isEnabled, setEnabled] = useState(false);
  const [triggeredPoint, setTriggeredPoint] = useState<SpiritPoint | null>(null);
  
  // 用户位置
  const userLocationRef = useRef({ lng: 116.397428, lat: 39.90923 });
  const lastRefreshLocationRef = useRef({ lng: 116.397428, lat: 39.90923 });
  const lastRefreshTimeRef = useRef(0);
  
  // 触发检测
  const nearPointRef = useRef<{ id: string; startTime: number } | null>(null);
  
  // 已触发记录（避免重复触发）
  const triggeredIdsRef = useRef<Set<string>>(new Set());
  
  /**
   * 更新用户位置
   */
  const updateUserLocation = useCallback((lng: number, lat: number) => {
    userLocationRef.current = { lng, lat };
  }, []);
  
  /**
   * 刷新灵气点
   */
  const refreshSpiritPoints = useCallback(async () => {
    if (!isEnabled || viewMode !== 'real') {
      return;
    }
    
    const { lng, lat } = userLocationRef.current;
    console.log('🔄 刷新灵气点，位置:', lng, lat);
    
    try {
      const points = await fetchSpiritPoints(lng, lat, 5);
      
      // 为每个灵气点匹配诗句
      const pointsWithPoems = points.map(point => ({
        ...point,
        poem: matchPoem(point.id, point.type, point.name),
      }));
      
      setSpiritPoints(pointsWithPoems);
      lastRefreshLocationRef.current = { lng, lat };
      lastRefreshTimeRef.current = Date.now();
      
      console.log('✨ 灵气点已刷新:', pointsWithPoems.length, '个');
    } catch (error) {
      console.error('❌ 刷新灵气点失败:', error);
    }
  }, [isEnabled, viewMode]);
  
  /**
   * 检查是否需要刷新
   */
  const checkRefresh = useCallback(() => {
    if (!isEnabled || viewMode !== 'real') return;
    
    const now = Date.now();
    const { lng, lat } = userLocationRef.current;
    const lastLng = lastRefreshLocationRef.current.lng;
    const lastLat = lastRefreshLocationRef.current.lat;
    
    // 计算移动距离
    const distance = Math.sqrt(
      Math.pow((lng - lastLng) * 85000, 2) +
      Math.pow((lat - lastLat) * 111000, 2)
    );
    
    // 时间或距离达到阈值，刷新
    if (now - lastRefreshTimeRef.current > REFRESH_INTERVAL || distance > REFRESH_DISTANCE) {
      refreshSpiritPoints();
    }
  }, [isEnabled, viewMode, refreshSpiritPoints]);
  
  /**
   * 计算两点距离
   */
  const calculateDistance = (lng1: number, lat1: number, lng2: number, lat2: number): number => {
    const R = 6371000; // 地球半径（米）
    const lat1Rad = lat1 * Math.PI / 180;
    const lat2Rad = lat2 * Math.PI / 180;
    const deltaLat = (lat2 - lat1) * Math.PI / 180;
    const deltaLng = (lng2 - lng1) * Math.PI / 180;
    
    const a = Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
              Math.cos(lat1Rad) * Math.cos(lat2Rad) *
              Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    
    return R * c;
  };
  
  /**
   * 检查距离并更新状态
   */
  const checkDistance = useCallback((userLng: number, userLat: number) => {
    if (!isEnabled || spiritPoints.length === 0) return;
    
    const updatedPoints = spiritPoints.map(point => {
      const [lng, lat] = point.location;
      const distance = calculateDistance(userLng, userLat, lng, lat);
      
      // 更新距离
      const updatedPoint = { ...point, distance };
      
      // 已触发的不再处理
      if (triggeredIdsRef.current.has(point.id)) {
        return { ...updatedPoint, state: 'triggered' as const };
      }
      
      // 超出销毁距离
      if (distance > DESTROY_DISTANCE) {
        return null; // 标记删除
      }
      
      // 在触发距离内
      if (distance < TRIGGER_DISTANCE) {
        // 检查是否停留足够时间
        if (nearPointRef.current?.id === point.id) {
          const elapsed = Date.now() - nearPointRef.current.startTime;
          if (elapsed >= TRIGGER_DURATION) {
            // 触发！
            console.log('✨ 触发灵气点:', point.name);
            triggeredIdsRef.current.add(point.id);
            setTriggeredPoint(updatedPoint);
            nearPointRef.current = null;
            
            // 3秒后清除显示
            setTimeout(() => {
              setTriggeredPoint(null);
            }, 3000);
            
            return { ...updatedPoint, state: 'triggered' as const };
          }
        } else {
          // 开始计时
          nearPointRef.current = { id: point.id, startTime: Date.now() };
        }
        return { ...updatedPoint, state: 'active' as const };
      }
      
      // 在激活距离内
      if (distance < ACTIVE_DISTANCE) {
        // 重置计时
        if (nearPointRef.current?.id === point.id) {
          nearPointRef.current = null;
        }
        return { ...updatedPoint, state: 'active' as const };
      }
      
      // 空闲状态
      return { ...updatedPoint, state: 'idle' as const };
    }).filter(Boolean) as SpiritPoint[]; // 移除null（被销毁的点）
    
    setSpiritPoints(updatedPoints);
    
    // 定期检查是否需要刷新
    checkRefresh();
  }, [isEnabled, spiritPoints, checkRefresh]);
  
  /**
   * 启用/禁用时的处理
   */
  useEffect(() => {
    if (isEnabled && viewMode === 'real') {
      console.log('✅ 空中奇遇系统已启用');
      // 立即刷新一次
      refreshSpiritPoints();
    } else {
      console.log('⏸️ 空中奇遇系统已禁用');
      // 清空灵气点
      setSpiritPoints([]);
      setTriggeredPoint(null);
      triggeredIdsRef.current.clear();
      nearPointRef.current = null;
    }
  }, [isEnabled, viewMode, refreshSpiritPoints]);
  
  return (
    <SpiritPointContext.Provider
      value={{
        spiritPoints,
        isEnabled,
        setEnabled,
        triggeredPoint,
        updateUserLocation,
        checkDistance,
        userLocation: userLocationRef.current,
      }}
    >
      {children}
    </SpiritPointContext.Provider>
  );
};

export const useSpiritPoint = () => {
  const context = useContext(SpiritPointContext);
  if (!context) throw new Error('useSpiritPoint must be used within SpiritPointProvider');
  return context;
};

