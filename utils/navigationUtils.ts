import { Location } from '../context/RealMapModeContext';

/**
 * 导航工具函数
 * 提供路线计算、方位计算等功能
 */

/**
 * 使用Haversine公式计算两点之间的距离（米）
 */
export function calculateDistance(point1: Location, point2: Location): number {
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
}

/**
 * 计算从点1到点2的方位角（度数，0-360）
 * 0度为正北，90度为正东，180度为正南，270度为正西
 */
export function calculateBearing(point1: Location, point2: Location): number {
  const lat1 = point1.lat * Math.PI / 180;
  const lat2 = point2.lat * Math.PI / 180;
  const deltaLng = (point2.lng - point1.lng) * Math.PI / 180;
  
  const y = Math.sin(deltaLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) -
            Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLng);
  
  const bearing = Math.atan2(y, x) * 180 / Math.PI;
  
  return (bearing + 360) % 360;
}

/**
 * 根据起点、方位角和距离，计算目标点
 * @param start 起点
 * @param bearing 方位角（度数）
 * @param distance 距离（米）
 */
export function calculateDestination(start: Location, bearing: number, distance: number): Location {
  const R = 6371000; // 地球半径（米）
  const bearingRad = bearing * Math.PI / 180;
  const lat1 = start.lat * Math.PI / 180;
  const lng1 = start.lng * Math.PI / 180;
  
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(distance / R) +
    Math.cos(lat1) * Math.sin(distance / R) * Math.cos(bearingRad)
  );
  
  const lng2 = lng1 + Math.atan2(
    Math.sin(bearingRad) * Math.sin(distance / R) * Math.cos(lat1),
    Math.cos(distance / R) - Math.sin(lat1) * Math.sin(lat2)
  );
  
  return {
    lat: lat2 * 180 / Math.PI,
    lng: lng2 * 180 / Math.PI,
  };
}

/**
 * 线性插值计算两点之间的中间点
 * @param start 起点
 * @param end 终点
 * @param progress 进度 (0-1)
 */
export function interpolateLocation(start: Location, end: Location, progress: number): Location {
  const clampedProgress = Math.max(0, Math.min(1, progress));
  
  return {
    lng: start.lng + (end.lng - start.lng) * clampedProgress,
    lat: start.lat + (end.lat - start.lat) * clampedProgress,
  };
}

/**
 * 计算当前位置在起点到终点路线上的进度（0-1）
 */
export function calculateProgress(start: Location, end: Location, current: Location): number {
  const totalDistance = calculateDistance(start, end);
  const currentDistance = calculateDistance(start, current);
  
  if (totalDistance === 0) return 1;
  
  return Math.max(0, Math.min(1, currentDistance / totalDistance));
}

/**
 * 计算两个方位角之间的最小角度差（-180到180度）
 */
export function calculateBearingDifference(bearing1: number, bearing2: number): number {
  let diff = bearing2 - bearing1;
  
  // 归一化到-180到180度
  while (diff > 180) diff -= 360;
  while (diff < -180) diff += 360;
  
  return diff;
}

/**
 * 判断是否需要转向以及转向方向
 * @returns { needTurn: boolean, turnDirection: 'left' | 'right' | 'none', angle: number }
 */
export function calculateTurnDirection(currentBearing: number, targetBearing: number, threshold: number = 10) {
  const diff = calculateBearingDifference(currentBearing, targetBearing);
  
  if (Math.abs(diff) < threshold) {
    return { needTurn: false, turnDirection: 'none' as const, angle: 0 };
  }
  
  return {
    needTurn: true,
    turnDirection: diff > 0 ? 'right' as const : 'left' as const,
    angle: Math.abs(diff),
  };
}

/**
 * 格式化距离显示
 */
export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)}米`;
  } else if (meters < 10000) {
    return `${(meters / 1000).toFixed(1)}公里`;
  } else {
    return `${Math.round(meters / 1000)}公里`;
  }
}

/**
 * 格式化时间显示
 */
export function formatTime(seconds: number): string {
  if (seconds < 60) {
    return `${Math.round(seconds)}秒`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.round(seconds % 60);
    return secs > 0 ? `${minutes}分${secs}秒` : `${minutes}分钟`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.round((seconds % 3600) / 60);
    return minutes > 0 ? `${hours}小时${minutes}分钟` : `${hours}小时`;
  }
}

/**
 * 格式化方位显示
 */
export function formatBearing(degrees: number): string {
  const normalized = ((degrees % 360) + 360) % 360;
  const directions = [
    { name: '正北', min: 337.5, max: 22.5 },
    { name: '东北偏北', min: 22.5, max: 67.5 },
    { name: '正东', min: 67.5, max: 112.5 },
    { name: '东南偏南', min: 112.5, max: 157.5 },
    { name: '正南', min: 157.5, max: 202.5 },
    { name: '西南偏南', min: 202.5, max: 247.5 },
    { name: '正西', min: 247.5, max: 292.5 },
    { name: '西北偏北', min: 292.5, max: 337.5 },
  ];
  
  for (const dir of directions) {
    if (dir.min > dir.max) {
      // 处理跨越0度的情况
      if (normalized >= dir.min || normalized < dir.max) {
        return dir.name;
      }
    } else {
      if (normalized >= dir.min && normalized < dir.max) {
        return dir.name;
      }
    }
  }
  
  return '正北';
}

/**
 * 平滑过渡到目标航向
 * @param current 当前航向
 * @param target 目标航向
 * @param smoothness 平滑度 (0-1)，越接近0越平滑
 */
export function smoothBearing(current: number, target: number, smoothness: number = 0.1): number {
  const diff = calculateBearingDifference(current, target);
  const newBearing = current + diff * smoothness;
  
  return ((newBearing % 360) + 360) % 360;
}

