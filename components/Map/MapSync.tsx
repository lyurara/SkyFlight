import React, { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useFlight } from '../../context/FlightContext';
import { useMap } from '../../context/MapContext';
import { useViewMode } from '../../context/ViewModeContext';

/**
 * MapSync组件
 * 负责同步3D场景的飞行状态到高德地图
 */
const MapSync: React.FC = () => {
  const { flightStateRef } = useFlight();
  const { mapState, updateCenter, updateZoom, updateRotation, updatePitch } = useMap();
  const { viewMode } = useViewMode();
  
  // 虚拟位置状态（模拟飞行中的地理坐标）
  const positionRef = useRef({
    lng: 116.397428, // 初始经度（北京天安门）
    lat: 39.90923    // 初始纬度
  });
  
  // 上次缩放级别（用于检测变化）
  const lastZoomRef = useRef(17);
  const lastPitchRef = useRef(45);
  
  // 上次更新时间（用于节流）
  const lastUpdateRef = useRef(0);
  const updateInterval = 1000 / 30; // 30fps更新频率
  
  useFrame((state, delta) => {
    // 只在模拟模式下同步地图（真实模式由RealMapController控制）
    if (viewMode !== 'simulated') return;
    
    if (!mapState.isReady || !mapState.map) {
      return;
    }
    
    const now = state.clock.elapsedTime * 1000;
    if (now - lastUpdateRef.current < updateInterval) return;
    lastUpdateRef.current = now;
    
    const { speed, speedKmh, yaw, altitude, isGrounded, isFlying } = flightStateRef.current;
    
    // 计算移动距离（基于真实速度 km/h）
    // 将 km/h 转换为每帧移动的米数
    // speedKmh km/h = speedKmh * 1000 / 3600 m/s = speedKmh / 3.6 m/s
    const metersPerSecond = speedKmh / 3.6;
    const moveDistance = metersPerSecond * delta;
    
    // 根据yaw计算移动方向
    const heading = yaw * 60;
    // 关键修复：地图旋转方向，需要取反heading才能正确前进
    // 地图rotation是顺时针为正，但我们要让地图往后退（人往前进）
    const headingRad = (-heading * Math.PI) / 180;
    
    // 计算经纬度变化
    const latChange = (moveDistance * Math.cos(headingRad)) / 111000;
    const lngChange = (moveDistance * Math.sin(headingRad)) / (85000 * Math.cos(positionRef.current.lat * Math.PI / 180));
    
    // 更新虚拟位置
    positionRef.current.lat += latChange;
    positionRef.current.lng += lngChange;
    
    // 更新地图中心
    updateCenter(positionRef.current.lng, positionRef.current.lat);
    
    // ========== 关键修复：根据飞行高度计算地图缩放级别 ==========
    // altitude: 0-1, zoom: 19(最近) - 8(最远)
    // 使用更大的缩放范围，让高度变化更明显
    let targetZoom: number;
    if (isGrounded) {
      targetZoom = 18; // 地面模式：很近
    } else {
      // 飞行模式：altitude 0->19, altitude 1->8
      // 使用非线性映射，让低空时变化更敏感
      const zoomRange = 11; // 19 - 8 = 11
      targetZoom = 19 - Math.pow(altitude, 0.7) * zoomRange;
      targetZoom = Math.max(8, Math.min(19, targetZoom));
    }
    
    // 只有当缩放级别变化超过0.5时才更新（避免频繁更新）
    if (Math.abs(targetZoom - lastZoomRef.current) > 0.3) {
      updateZoom(targetZoom);
      lastZoomRef.current = targetZoom;
      console.log(`🔍 地图缩放更新: altitude=${altitude.toFixed(2)}, zoom=${targetZoom.toFixed(1)}`);
    }
    
    // 更新地图旋转角度（跟随飞行方向）
    // 关键修复：地图旋转也需要取反，让地图跟随人的朝向
    updateRotation(-heading);
    
    // ========== 关键修复：根据高度调整俯仰角 ==========
    // 低空时更平视，高空时更俯视
    let targetPitch: number;
    if (isGrounded) {
      targetPitch = 60; // 地面模式：较平视
    } else {
      // 飞行模式：altitude 0->65, altitude 1->30
      targetPitch = 65 - altitude * 35;
      targetPitch = Math.max(25, Math.min(70, targetPitch));
    }
    
    // 只有当俯仰角变化超过2度时才更新
    if (Math.abs(targetPitch - lastPitchRef.current) > 2) {
      updatePitch(targetPitch);
      lastPitchRef.current = targetPitch;
    }
  });
  
  return null;
};

export default MapSync;

