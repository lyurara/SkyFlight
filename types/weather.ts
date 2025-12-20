/**
 * 天气系统类型定义
 */

// 天气类型枚举
export enum WeatherType {
  SUNNY = 'sunny',        // 晴天
  CLOUDY = 'cloudy',      // 多云
  OVERCAST = 'overcast',  // 阴天
  RAIN = 'rain',          // 雨
  HEAVY_RAIN = 'heavy_rain', // 大雨
  FOG = 'fog',            // 雾
  SNOW = 'snow',          // 雪
  NIGHT = 'night',        // 夜晚
  NIGHT_RAIN = 'night_rain', // 夜雨
  NIGHT_FOG = 'night_fog'    // 夜雾
}

// 高德天气API响应类型
export interface AmapWeatherResponse {
  status: string;
  count: string;
  info: string;
  infocode: string;
  lives?: Array<{
    province: string;
    city: string;
    adcode: string;
    weather: string;        // 天气现象（中文）
    temperature: string;    // 实时气温
    winddirection: string;  // 风向
    windpower: string;      // 风力
    humidity: string;       // 湿度
    reporttime: string;     // 数据发布时间
  }>;
}

// 天气状态
export interface WeatherState {
  type: WeatherType;
  temperature: number;      // 温度（摄氏度）
  humidity: number;         // 湿度（0-100）
  windSpeed: number;        // 风速（km/h）
  windDirection: string;    // 风向
  visibility: number;       // 能见度（km）
  isNight: boolean;         // 是否夜晚
  transitionProgress: number; // 天气过渡进度（0-1）
  lastUpdate: number;       // 最后更新时间戳
  location: {
    city: string;
    province: string;
  };
}

// 天气视觉效果配置
export interface WeatherVisualConfig {
  // 天空配置
  skyColor: {
    top: string;      // 天空顶部颜色
    bottom: string;   // 天空底部颜色
  };
  
  // 雾效配置
  fog: {
    enabled: boolean;
    color: string;
    near: number;
    far: number;
    density: number;
  };
  
  // 云层配置
  clouds: {
    density: number;      // 云层密度（0-1）
    speed: number;        // 云层移动速度倍率
    opacity: number;      // 云层不透明度
    color: string;        // 云层颜色
    coverage: number;     // 云层覆盖率（0-1）
  };
  
  // 粒子效果配置（雨、雪）
  particles: {
    enabled: boolean;
    type: 'rain' | 'snow' | 'none';
    density: number;      // 粒子密度
    speed: number;        // 粒子速度
    size: number;         // 粒子大小
    color: string;        // 粒子颜色
    opacity: number;      // 粒子不透明度
  };
  
  // 光照配置
  lighting: {
    ambientIntensity: number;   // 环境光强度
    ambientColor: string;       // 环境光颜色
    sunIntensity: number;       // 太阳光强度
    sunColor: string;           // 太阳光颜色
  };
  
  // 色调配置
  colorGrading: {
    saturation: number;   // 饱和度（0-2，1为正常）
    brightness: number;   // 亮度（0-2，1为正常）
    contrast: number;     // 对比度（0-2，1为正常）
    tint: string;         // 色调偏移
  };
  
  // 特殊效果
  special: {
    cloudShadows: boolean;      // 云影效果
    lightRays: boolean;         // 光线效果
    rainReflection: boolean;    // 雨水反射
  };
}

// 天气预设配置映射
export type WeatherPresets = {
  [key in WeatherType]: WeatherVisualConfig;
};

