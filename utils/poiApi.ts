/**
 * 高德POI周边搜索API服务
 * 用于空中奇遇系统
 */

import { AmapPOIResponse, AmapPOI, SpiritPoint, SpiritPointType } from '../types/spiritPoint';

// 高德地图API配置
// 使用Web服务API Key（用于服务端API调用）
const AMAP_WEB_KEY = import.meta.env.VITE_AMAP_KEY_WEB || '';
const POI_SEARCH_API = 'https://restapi.amap.com/v3/place/around';

// POI类型映射到灵气点类型
const POI_TYPE_MAPPING: Record<string, SpiritPointType> = {
  // 风景名胜
  '风景名胜': 'scenic',
  '旅游景点': 'scenic',
  '公园广场': 'scenic',
  '公园': 'park',
  
  // 山峰
  '自然地物': 'mountain',
  '山峰': 'mountain',
  '山': 'mountain',
  
  // 寺庙
  '宗教场所': 'temple',
  '寺庙': 'temple',
  '教堂': 'temple',
  '道观': 'temple',
};

// POI类型优先级（用于筛选）
const POI_TYPE_PRIORITY: Record<SpiritPointType, number> = {
  scenic: 4,
  mountain: 3,
  temple: 2,
  park: 1,
};

/**
 * 获取周边POI
 * @param lng 经度
 * @param lat 纬度
 * @param radius 搜索半径（米），默认5000
 * @returns POI列表
 */
export async function fetchNearbyPOI(
  lng: number,
  lat: number,
  radius: number = 5000
): Promise<AmapPOI[]> {
  if (!AMAP_WEB_KEY) {
    console.warn('⚠️ 高德地图Web服务API Key未配置，请在.env文件中设置VITE_AMAP_KEY_WEB');
    return [];
  }

  const params = new URLSearchParams({
    key: AMAP_WEB_KEY,
    location: `${lng},${lat}`,
    radius: radius.toString(),
    // 风景名胜|旅游景点|公园|自然地物|宗教场所
    types: '风景名胜|旅游景点|公园广场|自然地物|宗教场所',
    extensions: 'base',
    offset: '20', // 最多返回20个
    output: 'JSON'
  });

  const url = `${POI_SEARCH_API}?${params.toString()}`;

  try {
    const response = await fetch(url);
    const data: AmapPOIResponse = await response.json();

    if (data.status !== '1') {
      console.error('❌ POI搜索失败:', data.info);
      return [];
    }

    console.log(`✅ 获取到 ${data.pois?.length || 0} 个POI`);
    return data.pois || [];
  } catch (error) {
    console.error('❌ POI API请求失败:', error);
    return [];
  }
}

/**
 * 筛选POI - 只保留自然类和人文类
 * @param pois 原始POI列表
 * @returns 筛选后的POI列表
 */
export function filterPOI(pois: AmapPOI[]): AmapPOI[] {
  return pois.filter(poi => {
    // 过滤掉商铺、餐厅、公司等
    const excludeKeywords = ['餐厅', '酒店', '商场', '超市', '银行', '公司', '小区', '住宅'];
    const hasExcludeKeyword = excludeKeywords.some(keyword => 
      poi.name.includes(keyword) || poi.type.includes(keyword)
    );
    
    if (hasExcludeKeyword) return false;
    
    // 必须有明确的名字
    if (!poi.name || poi.name.length < 2) return false;
    
    return true;
  });
}

/**
 * 将POI转换为灵气点
 * @param poi 高德POI
 * @param userLocation 用户当前位置 [lng, lat]
 * @returns 灵气点
 */
export function transformToSpiritPoint(
  poi: AmapPOI,
  userLocation: [number, number]
): SpiritPoint | null {
  try {
    // 解析位置
    const [lngStr, latStr] = poi.location.split(',');
    const lng = parseFloat(lngStr);
    const lat = parseFloat(latStr);
    
    if (isNaN(lng) || isNaN(lat)) {
      console.warn('⚠️ POI位置解析失败:', poi.location);
      return null;
    }
    
    // 确定类型
    let type: SpiritPointType = 'scenic'; // 默认风景名胜
    for (const [keyword, spiritType] of Object.entries(POI_TYPE_MAPPING)) {
      if (poi.type.includes(keyword) || poi.name.includes(keyword)) {
        type = spiritType;
        break;
      }
    }
    
    // 计算距离
    const distance = calculateDistance(userLocation, [lng, lat]);
    
    // 根据距离计算显示高度（越远越高，营造层次感）
    // 距离0-5000m映射到高度0.2-0.6（归一化）
    const altitude = 0.2 + Math.min(distance / 5000, 1) * 0.4;
    
    return {
      id: poi.id,
      name: poi.name,
      location: [lng, lat],
      altitude,
      type,
      state: 'idle',
      distance,
    };
  } catch (error) {
    console.error('❌ POI转换失败:', error, poi);
    return null;
  }
}

/**
 * 计算两点之间的距离（Haversine公式）
 * @param point1 [lng, lat]
 * @param point2 [lng, lat]
 * @returns 距离（米）
 */
function calculateDistance(point1: [number, number], point2: [number, number]): number {
  const R = 6371000; // 地球半径（米）
  const [lng1, lat1] = point1;
  const [lng2, lat2] = point2;
  
  const lat1Rad = lat1 * Math.PI / 180;
  const lat2Rad = lat2 * Math.PI / 180;
  const deltaLat = (lat2 - lat1) * Math.PI / 180;
  const deltaLng = (lng2 - lng1) * Math.PI / 180;
  
  const a = Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
            Math.cos(lat1Rad) * Math.cos(lat2Rad) *
            Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  
  return R * c;
}

/**
 * 获取并转换灵气点（完整流程）
 * @param lng 用户经度
 * @param lat 用户纬度
 * @param maxCount 最大返回数量，默认5
 * @returns 灵气点列表
 */
export async function fetchSpiritPoints(
  lng: number,
  lat: number,
  maxCount: number = 5
): Promise<SpiritPoint[]> {
  // 1. 获取周边POI
  const pois = await fetchNearbyPOI(lng, lat, 5000);
  
  // 2. 筛选POI
  const filteredPOIs = filterPOI(pois);
  console.log(`🔍 筛选后剩余 ${filteredPOIs.length} 个POI`);
  
  // 3. 转换为灵气点
  const spiritPoints: SpiritPoint[] = [];
  for (const poi of filteredPOIs) {
    const point = transformToSpiritPoint(poi, [lng, lat]);
    if (point) {
      spiritPoints.push(point);
    }
  }
  
  // 4. 按类型优先级和距离排序
  spiritPoints.sort((a, b) => {
    const priorityDiff = POI_TYPE_PRIORITY[b.type] - POI_TYPE_PRIORITY[a.type];
    if (priorityDiff !== 0) return priorityDiff;
    return (a.distance || 0) - (b.distance || 0);
  });
  
  // 5. 限制数量
  const result = spiritPoints.slice(0, maxCount);
  console.log(`✨ 生成 ${result.length} 个灵气点:`, result.map(p => `${p.name}(${p.type})`));
  
  return result;
}

