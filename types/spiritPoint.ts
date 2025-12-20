/**
 * 空中奇遇系统 - 灵气点类型定义
 */

// 灵气点类型
export type SpiritPointType = 'mountain' | 'scenic' | 'temple' | 'park';

// 灵气点状态
export type SpiritPointState = 'idle' | 'active' | 'triggered';

// 灵气点数据结构
export interface SpiritPoint {
  id: string;                    // 唯一标识
  name: string;                  // POI名称
  location: [number, number];    // [经度, 纬度]
  altitude: number;              // 显示高度（模拟，归一化值0-1）
  type: SpiritPointType;         // 类型
  poem?: string;                 // 意境文案
  state: SpiritPointState;       // 当前状态
  distance?: number;             // 距离用户的距离（米）
  triggeredAt?: number;          // 触发时间戳
}

// 高德POI原始数据结构（简化）
export interface AmapPOI {
  id: string;
  name: string;
  type: string;
  typecode: string;
  location: string;              // "lng,lat" 格式
  address: string;
  distance?: string;
  tel?: string;
}

// 高德POI搜索响应
export interface AmapPOIResponse {
  status: string;
  count: string;
  info: string;
  infocode: string;
  pois: AmapPOI[];
}

