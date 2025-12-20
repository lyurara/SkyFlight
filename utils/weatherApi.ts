/**
 * 高德天气API服务
 */

import { AmapWeatherResponse, WeatherType } from '../types/weather';

// 高德天气API配置
// 使用Web服务API Key（用于服务端API调用）
const AMAP_WEB_KEY = import.meta.env.VITE_AMAP_KEY_WEB || '';
const WEATHER_API_BASE = 'https://restapi.amap.com/v3/weather/weatherInfo';

// 天气现象映射到内部天气类型
const WEATHER_MAPPING: Record<string, WeatherType> = {
  '晴': WeatherType.SUNNY,
  '少云': WeatherType.SUNNY,
  '晴间多云': WeatherType.CLOUDY,
  '多云': WeatherType.CLOUDY,
  '阴': WeatherType.OVERCAST,
  '有风': WeatherType.CLOUDY,
  '平静': WeatherType.SUNNY,
  '微风': WeatherType.SUNNY,
  '和风': WeatherType.CLOUDY,
  '清风': WeatherType.CLOUDY,
  '强风/劲风': WeatherType.CLOUDY,
  '疾风': WeatherType.OVERCAST,
  '大风': WeatherType.OVERCAST,
  '烈风': WeatherType.OVERCAST,
  '风暴': WeatherType.RAIN,
  '狂爆风': WeatherType.HEAVY_RAIN,
  '飓风': WeatherType.HEAVY_RAIN,
  '热带风暴': WeatherType.HEAVY_RAIN,
  '霾': WeatherType.FOG,
  '中度霾': WeatherType.FOG,
  '重度霾': WeatherType.FOG,
  '严重霾': WeatherType.FOG,
  '阵雨': WeatherType.RAIN,
  '雷阵雨': WeatherType.RAIN,
  '雷阵雨并伴有冰雹': WeatherType.HEAVY_RAIN,
  '小雨': WeatherType.RAIN,
  '中雨': WeatherType.RAIN,
  '大雨': WeatherType.HEAVY_RAIN,
  '暴雨': WeatherType.HEAVY_RAIN,
  '大暴雨': WeatherType.HEAVY_RAIN,
  '特大暴雨': WeatherType.HEAVY_RAIN,
  '强阵雨': WeatherType.HEAVY_RAIN,
  '强雷阵雨': WeatherType.HEAVY_RAIN,
  '极端降雨': WeatherType.HEAVY_RAIN,
  '毛毛雨/细雨': WeatherType.RAIN,
  '雨': WeatherType.RAIN,
  '小雨-中雨': WeatherType.RAIN,
  '中雨-大雨': WeatherType.HEAVY_RAIN,
  '大雨-暴雨': WeatherType.HEAVY_RAIN,
  '暴雨-大暴雨': WeatherType.HEAVY_RAIN,
  '大暴雨-特大暴雨': WeatherType.HEAVY_RAIN,
  '雨雪天气': WeatherType.SNOW,
  '雨夹雪': WeatherType.SNOW,
  '阵雨夹雪': WeatherType.SNOW,
  '冻雨': WeatherType.RAIN,
  '雪': WeatherType.SNOW,
  '阵雪': WeatherType.SNOW,
  '小雪': WeatherType.SNOW,
  '中雪': WeatherType.SNOW,
  '大雪': WeatherType.SNOW,
  '暴雪': WeatherType.SNOW,
  '小雪-中雪': WeatherType.SNOW,
  '中雪-大雪': WeatherType.SNOW,
  '大雪-暴雪': WeatherType.SNOW,
  '浮尘': WeatherType.FOG,
  '扬沙': WeatherType.FOG,
  '沙尘暴': WeatherType.FOG,
  '强沙尘暴': WeatherType.FOG,
  '龙卷风': WeatherType.HEAVY_RAIN,
  '雾': WeatherType.FOG,
  '浓雾': WeatherType.FOG,
  '强浓雾': WeatherType.FOG,
  '轻雾': WeatherType.FOG,
  '大雾': WeatherType.FOG,
  '特强浓雾': WeatherType.FOG,
  '热': WeatherType.SUNNY,
  '冷': WeatherType.OVERCAST,
  '未知': WeatherType.SUNNY,
};

/**
 * 根据城市名称或adcode获取实时天气
 * @param city 城市名称（中文或adcode）
 * @returns 天气信息
 */
export async function fetchWeather(city: string): Promise<AmapWeatherResponse> {
  if (!AMAP_WEB_KEY) {
    throw new Error('高德地图Web服务API Key未配置，请在.env文件中设置VITE_AMAP_KEY_WEB');
  }

  const params = new URLSearchParams({
    key: AMAP_WEB_KEY,
    city: city,
    extensions: 'base', // base=实时天气，all=预报天气
    output: 'JSON'
  });

  const url = `${WEATHER_API_BASE}?${params.toString()}`;

  try {
    const response = await fetch(url);
    const data: AmapWeatherResponse = await response.json();

    if (data.status !== '1') {
      throw new Error(`天气API请求失败: ${data.info}`);
    }

    return data;
  } catch (error) {
    console.error('获取天气数据失败:', error);
    throw error;
  }
}

/**
 * 根据经纬度获取城市adcode，然后获取天气
 * @param lng 经度
 * @param lat 纬度
 * @returns 天气信息
 */
export async function fetchWeatherByLocation(lng: number, lat: number): Promise<AmapWeatherResponse> {
  if (!AMAP_WEB_KEY) {
    throw new Error('高德地图Web服务API Key未配置');
  }

  // 首先通过逆地理编码获取adcode
  const geocodeUrl = `https://restapi.amap.com/v3/geocode/regeo?key=${AMAP_WEB_KEY}&location=${lng},${lat}&extensions=base&output=JSON`;

  try {
    const geocodeResponse = await fetch(geocodeUrl);
    const geocodeData = await geocodeResponse.json();

    if (geocodeData.status !== '1') {
      throw new Error(`逆地理编码失败: ${geocodeData.info}`);
    }

    const adcode = geocodeData.regeocode?.addressComponent?.adcode;
    if (!adcode) {
      throw new Error('无法获取城市adcode');
    }

    // 使用adcode获取天气
    return await fetchWeather(adcode);
  } catch (error) {
    console.error('根据位置获取天气失败:', error);
    throw error;
  }
}

/**
 * 将高德天气描述映射为内部天气类型
 * @param weatherDesc 高德天气描述（中文）
 * @param hour 当前小时（0-23），用于判断是否夜晚
 * @returns 内部天气类型
 */
export function mapWeatherType(weatherDesc: string, hour: number = new Date().getHours()): WeatherType {
  const isNight = hour < 6 || hour >= 18;
  const baseType = WEATHER_MAPPING[weatherDesc] || WeatherType.SUNNY;

  // 夜晚特殊处理
  if (isNight) {
    if (baseType === WeatherType.RAIN || baseType === WeatherType.HEAVY_RAIN) {
      return WeatherType.NIGHT_RAIN;
    }
    if (baseType === WeatherType.FOG) {
      return WeatherType.NIGHT_FOG;
    }
    if (baseType === WeatherType.SUNNY || baseType === WeatherType.CLOUDY) {
      return WeatherType.NIGHT;
    }
  }

  return baseType;
}

/**
 * 解析风力等级为数值（km/h）
 * @param windPower 风力等级字符串（如"3-4"）
 * @returns 风速（km/h）
 */
export function parseWindSpeed(windPower: string): number {
  // 风力等级对应的平均风速（km/h）
  const windSpeedMap: Record<string, number> = {
    '0': 0,
    '1': 5,
    '2': 10,
    '3': 15,
    '4': 25,
    '5': 35,
    '6': 45,
    '7': 55,
    '8': 70,
    '9': 85,
    '10': 100,
    '11': 115,
    '12': 130,
  };

  // 处理范围（如"3-4"）
  const match = windPower.match(/(\d+)/);
  if (match) {
    const level = match[1];
    return windSpeedMap[level] || 20;
  }

  return 20; // 默认风速
}

