/**
 * 天气视觉效果预设配置
 * 基于设计文档中的天气效果描述
 */

import { WeatherType, WeatherVisualConfig, WeatherPresets } from '../types/weather';

// 1️⃣ 晴天（基础状态，高级）
const SUNNY: WeatherVisualConfig = {
  skyColor: {
    top: '#87CEEB',      // 高空偏冷蓝
    bottom: '#FFE4B5',   // 近地偏暖金
  },
  fog: {
    enabled: false,
    color: '#b8d4f5',
    near: 100,
    far: 15000,
    density: 0.00001,
  },
  clouds: {
    density: 0.3,        // 轻微体积云
    speed: 0.5,          // 慢速移动
    opacity: 0.4,
    color: '#ffffff',
    coverage: 0.3,
  },
  particles: {
    enabled: false,
    type: 'none',
    density: 0,
    speed: 0,
    size: 0,
    color: '#ffffff',
    opacity: 0,
  },
  lighting: {
    ambientIntensity: 0.7,
    ambientColor: '#dbeafe',
    sunIntensity: 1.8,
    sunColor: '#fffaeb',
  },
  colorGrading: {
    saturation: 1.1,     // 略微提升饱和度
    brightness: 1.1,
    contrast: 1.05,
    tint: '#fffef0',
  },
  special: {
    cloudShadows: false,
    lightRays: true,     // 剑尾微光清晰
    rainReflection: false,
  },
};

// 2️⃣ 多云（电影感）
const CLOUDY: WeatherVisualConfig = {
  skyColor: {
    top: '#7B9DB8',
    bottom: '#C5D5E0',
  },
  fog: {
    enabled: true,
    color: '#c5d5e0',
    near: 100,
    far: 12000,
    density: 0.00003,
  },
  clouds: {
    density: 0.7,        // 云层厚度增加
    speed: 0.6,
    opacity: 0.7,
    color: '#e8f0f5',
    coverage: 0.7,
  },
  particles: {
    enabled: false,
    type: 'none',
    density: 0,
    speed: 0,
    size: 0,
    color: '#ffffff',
    opacity: 0,
  },
  lighting: {
    ambientIntensity: 0.6,
    ambientColor: '#c5d5e0',
    sunIntensity: 1.2,   // 光线变得柔和、漫反射
    sunColor: '#e8f0f5',
  },
  colorGrading: {
    saturation: 0.9,     // 饱和度轻微下降
    brightness: 0.95,
    contrast: 0.95,
    tint: '#d0e0eb',
  },
  special: {
    cloudShadows: true,  // 云影在地面缓慢移动
    lightRays: false,
    rainReflection: false,
  },
};

// 3️⃣ 阴天（更浓重）
const OVERCAST: WeatherVisualConfig = {
  skyColor: {
    top: '#6B7B8C',
    bottom: '#A8B5C0',
  },
  fog: {
    enabled: true,
    color: '#a8b5c0',
    near: 80,
    far: 10000,
    density: 0.00005,
  },
  clouds: {
    density: 0.9,
    speed: 0.4,
    opacity: 0.85,
    color: '#d0d8e0',
    coverage: 0.95,
  },
  particles: {
    enabled: false,
    type: 'none',
    density: 0,
    speed: 0,
    size: 0,
    color: '#ffffff',
    opacity: 0,
  },
  lighting: {
    ambientIntensity: 0.5,
    ambientColor: '#a8b5c0',
    sunIntensity: 0.8,
    sunColor: '#d0d8e0',
  },
  colorGrading: {
    saturation: 0.8,
    brightness: 0.85,
    contrast: 0.9,
    tint: '#b8c5d0',
  },
  special: {
    cloudShadows: true,
    lightRays: false,
    rainReflection: false,
  },
};

// 4️⃣ 雨（惊艳）
const RAIN: WeatherVisualConfig = {
  skyColor: {
    top: '#5A6A7A',
    bottom: '#8A9AA8',
  },
  fog: {
    enabled: true,
    color: '#9aa8b5',
    near: 60,
    far: 8000,          // 远景轻度模糊
    density: 0.00008,
  },
  clouds: {
    density: 0.85,
    speed: 0.8,          // 云层移动较快
    opacity: 0.8,
    color: '#b8c5d0',
    coverage: 0.9,
  },
  particles: {
    enabled: true,
    type: 'rain',
    density: 800,        // 斜向雨线
    speed: 150,
    size: 1.2,
    color: '#c0d0e0',
    opacity: 0.6,
  },
  lighting: {
    ambientIntensity: 0.45,
    ambientColor: '#8a9aa8',
    sunIntensity: 0.6,
    sunColor: '#b8c5d0',
  },
  colorGrading: {
    saturation: 0.75,
    brightness: 0.8,
    contrast: 0.85,
    tint: '#a0b0c0',
  },
  special: {
    cloudShadows: false,
    lightRays: false,
    rainReflection: true, // 地面反射
  },
};

// 大雨（更强烈）
const HEAVY_RAIN: WeatherVisualConfig = {
  ...RAIN,
  fog: {
    enabled: true,
    color: '#808a95',
    near: 40,
    far: 5000,          // 能见度更低
    density: 0.00015,
  },
  particles: {
    enabled: true,
    type: 'rain',
    density: 1500,      // 更密集的雨线
    speed: 200,
    size: 1.5,
    color: '#b0c0d0',
    opacity: 0.7,
  },
  lighting: {
    ambientIntensity: 0.35,
    ambientColor: '#707a85',
    sunIntensity: 0.4,
    sunColor: '#a0b0c0',
  },
  colorGrading: {
    saturation: 0.7,
    brightness: 0.7,
    contrast: 0.8,
    tint: '#90a0b0',
  },
};

// 5️⃣ 雾（东方感）
const FOG: WeatherVisualConfig = {
  skyColor: {
    top: '#D0D8E0',
    bottom: '#E8F0F5',
  },
  fog: {
    enabled: true,
    color: '#e8f0f5',
    near: 20,
    far: 3000,          // 距离雾
    density: 0.0003,    // 浓雾
  },
  clouds: {
    density: 0.95,
    speed: 0.3,          // 慢速翻涌
    opacity: 0.9,
    color: '#f0f5fa',
    coverage: 1.0,       // 云海翻涌
  },
  particles: {
    enabled: false,
    type: 'none',
    density: 0,
    speed: 0,
    size: 0,
    color: '#ffffff',
    opacity: 0,
  },
  lighting: {
    ambientIntensity: 0.7,
    ambientColor: '#e8f0f5',
    sunIntensity: 0.5,   // 柔和光线
    sunColor: '#f5f8fa',
  },
  colorGrading: {
    saturation: 0.6,     // 低饱和度
    brightness: 1.1,     // 明亮
    contrast: 0.7,       // 低对比度
    tint: '#f0f5fa',
  },
  special: {
    cloudShadows: false,
    lightRays: true,     // 光线穿透雾气
    rainReflection: false,
  },
};

// 6️⃣ 雪（安静、克制）
const SNOW: WeatherVisualConfig = {
  skyColor: {
    top: '#C8D5E0',
    bottom: '#E0E8F0',
  },
  fog: {
    enabled: true,
    color: '#e8f0f5',
    near: 50,
    far: 6000,
    density: 0.00006,
  },
  clouds: {
    density: 0.7,
    speed: 0.4,
    opacity: 0.75,
    color: '#f0f5fa',
    coverage: 0.8,
  },
  particles: {
    enabled: true,
    type: 'snow',
    density: 300,        // 粒子密度低（不要做暴雪）
    speed: 30,           // 慢速雪花
    size: 2.0,
    color: '#ffffff',
    opacity: 0.8,
  },
  lighting: {
    ambientIntensity: 0.75,
    ambientColor: '#e0e8f0',
    sunIntensity: 0.9,
    sunColor: '#f0f5fa',
  },
  colorGrading: {
    saturation: 0.7,
    brightness: 1.15,    // 雪景明亮
    contrast: 0.9,
    tint: '#e8f0ff',     // 轻微蓝白色调
  },
  special: {
    cloudShadows: false,
    lightRays: false,
    rainReflection: false,
  },
};

// 7️⃣ 夜晚（基础夜景）
const NIGHT: WeatherVisualConfig = {
  skyColor: {
    top: '#0A1929',      // 深蓝黑
    bottom: '#1A2F45',   // 地平线稍亮
  },
  fog: {
    enabled: true,
    color: '#1a2f45',
    near: 100,
    far: 10000,
    density: 0.00002,
  },
  clouds: {
    density: 0.4,
    speed: 0.4,
    opacity: 0.5,
    color: '#2a3f55',
    coverage: 0.5,
  },
  particles: {
    enabled: false,
    type: 'none',
    density: 0,
    speed: 0,
    size: 0,
    color: '#ffffff',
    opacity: 0,
  },
  lighting: {
    ambientIntensity: 0.2,
    ambientColor: '#1a2f45',
    sunIntensity: 0.3,   // 月光
    sunColor: '#c0d0e8',
  },
  colorGrading: {
    saturation: 0.8,
    brightness: 0.6,
    contrast: 1.1,
    tint: '#1a2f45',
  },
  special: {
    cloudShadows: false,
    lightRays: false,
    rainReflection: false,
  },
};

// 8️⃣ 夜雨（大杀器）
const NIGHT_RAIN: WeatherVisualConfig = {
  skyColor: {
    top: '#0A1520',
    bottom: '#1A2535',
  },
  fog: {
    enabled: true,
    color: '#1a2535',
    near: 40,
    far: 6000,
    density: 0.00012,
  },
  clouds: {
    density: 0.9,
    speed: 0.7,
    opacity: 0.85,
    color: '#2a3545',
    coverage: 0.95,      // 云层遮月
  },
  particles: {
    enabled: true,
    type: 'rain',
    density: 1000,
    speed: 140,
    size: 1.3,
    color: '#8090a0',
    opacity: 0.5,
  },
  lighting: {
    ambientIntensity: 0.15,
    ambientColor: '#1a2535',
    sunIntensity: 0.2,
    sunColor: '#a0b0c8',
  },
  colorGrading: {
    saturation: 0.65,
    brightness: 0.5,
    contrast: 1.15,
    tint: '#1a2840',
  },
  special: {
    cloudShadows: false,
    lightRays: false,
    rainReflection: true, // 地面灯光反射
  },
};

// 9️⃣ 夜雾（评委记忆点）
const NIGHT_FOG: WeatherVisualConfig = {
  skyColor: {
    top: '#0F1A28',
    bottom: '#1F2A38',
  },
  fog: {
    enabled: true,
    color: '#1f2a38',
    near: 15,
    far: 2500,          // 浓雾
    density: 0.0004,
  },
  clouds: {
    density: 0.95,
    speed: 0.25,
    opacity: 0.9,
    color: '#2f3a48',
    coverage: 1.0,
  },
  particles: {
    enabled: false,
    type: 'none',
    density: 0,
    speed: 0,
    size: 0,
    color: '#ffffff',
    opacity: 0,
  },
  lighting: {
    ambientIntensity: 0.25,
    ambientColor: '#1f2a38',
    sunIntensity: 0.15,
    sunColor: '#b0c0d8',
  },
  colorGrading: {
    saturation: 0.5,
    brightness: 0.55,
    contrast: 0.85,
    tint: '#1f2f45',
  },
  special: {
    cloudShadows: false,
    lightRays: true,     // 城市灯光虚化、光点漂浮感
    rainReflection: false,
  },
};

// 导出所有预设
export const WEATHER_PRESETS: WeatherPresets = {
  [WeatherType.SUNNY]: SUNNY,
  [WeatherType.CLOUDY]: CLOUDY,
  [WeatherType.OVERCAST]: OVERCAST,
  [WeatherType.RAIN]: RAIN,
  [WeatherType.HEAVY_RAIN]: HEAVY_RAIN,
  [WeatherType.FOG]: FOG,
  [WeatherType.SNOW]: SNOW,
  [WeatherType.NIGHT]: NIGHT,
  [WeatherType.NIGHT_RAIN]: NIGHT_RAIN,
  [WeatherType.NIGHT_FOG]: NIGHT_FOG,
};

/**
 * 获取天气预设配置
 */
export function getWeatherPreset(type: WeatherType): WeatherVisualConfig {
  return WEATHER_PRESETS[type] || SUNNY;
}

/**
 * 在两个天气配置之间插值
 * @param from 起始配置
 * @param to 目标配置
 * @param progress 进度（0-1）
 * @returns 插值后的配置
 */
export function interpolateWeatherConfig(
  from: WeatherVisualConfig,
  to: WeatherVisualConfig,
  progress: number
): WeatherVisualConfig {
  const t = Math.max(0, Math.min(1, progress));

  // 辅助函数：颜色插值
  const lerpColor = (c1: string, c2: string, t: number): string => {
    const hex1 = c1.replace('#', '');
    const hex2 = c2.replace('#', '');
    const r1 = parseInt(hex1.substr(0, 2), 16);
    const g1 = parseInt(hex1.substr(2, 2), 16);
    const b1 = parseInt(hex1.substr(4, 2), 16);
    const r2 = parseInt(hex2.substr(0, 2), 16);
    const g2 = parseInt(hex2.substr(2, 2), 16);
    const b2 = parseInt(hex2.substr(4, 2), 16);
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  };

  // 辅助函数：数值插值
  const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

  return {
    skyColor: {
      top: lerpColor(from.skyColor.top, to.skyColor.top, t),
      bottom: lerpColor(from.skyColor.bottom, to.skyColor.bottom, t),
    },
    fog: {
      enabled: t < 0.5 ? from.fog.enabled : to.fog.enabled,
      color: lerpColor(from.fog.color, to.fog.color, t),
      near: lerp(from.fog.near, to.fog.near, t),
      far: lerp(from.fog.far, to.fog.far, t),
      density: lerp(from.fog.density, to.fog.density, t),
    },
    clouds: {
      density: lerp(from.clouds.density, to.clouds.density, t),
      speed: lerp(from.clouds.speed, to.clouds.speed, t),
      opacity: lerp(from.clouds.opacity, to.clouds.opacity, t),
      color: lerpColor(from.clouds.color, to.clouds.color, t),
      coverage: lerp(from.clouds.coverage, to.clouds.coverage, t),
    },
    particles: {
      enabled: t < 0.5 ? from.particles.enabled : to.particles.enabled,
      type: t < 0.5 ? from.particles.type : to.particles.type,
      density: lerp(from.particles.density, to.particles.density, t),
      speed: lerp(from.particles.speed, to.particles.speed, t),
      size: lerp(from.particles.size, to.particles.size, t),
      color: lerpColor(from.particles.color, to.particles.color, t),
      opacity: lerp(from.particles.opacity, to.particles.opacity, t),
    },
    lighting: {
      ambientIntensity: lerp(from.lighting.ambientIntensity, to.lighting.ambientIntensity, t),
      ambientColor: lerpColor(from.lighting.ambientColor, to.lighting.ambientColor, t),
      sunIntensity: lerp(from.lighting.sunIntensity, to.lighting.sunIntensity, t),
      sunColor: lerpColor(from.lighting.sunColor, to.lighting.sunColor, t),
    },
    colorGrading: {
      saturation: lerp(from.colorGrading.saturation, to.colorGrading.saturation, t),
      brightness: lerp(from.colorGrading.brightness, to.colorGrading.brightness, t),
      contrast: lerp(from.colorGrading.contrast, to.colorGrading.contrast, t),
      tint: lerpColor(from.colorGrading.tint, to.colorGrading.tint, t),
    },
    special: {
      cloudShadows: t < 0.5 ? from.special.cloudShadows : to.special.cloudShadows,
      lightRays: t < 0.5 ? from.special.lightRays : to.special.lightRays,
      rainReflection: t < 0.5 ? from.special.rainReflection : to.special.rainReflection,
    },
  };
}

