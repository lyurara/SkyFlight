/**
 * 意境文案系统
 * 为不同类型的灵气点提供东方意境的诗句
 */

import { SpiritPointType } from '../types/spiritPoint';

// 诗句池 - 按类型分类
const POEM_POOL: Record<SpiritPointType, string[]> = {
  mountain: [
    '云深不知处',
    '万峰低首',
    '山高月小',
    '孤峰独秀',
    '云海翻涌处',
    '天外有天',
    '峰回路转',
    '山色空蒙',
    '青山不改',
    '层峦叠嶂',
    '巍峨入云',
    '山河壮阔',
  ],
  scenic: [
    '烟波浩渺',
    '天光云影',
    '水天一色',
    '风景如画',
    '江山如此多娇',
    '碧波万顷',
    '山水相依',
    '湖光山色',
    '烟雨朦胧',
    '云卷云舒',
    '天地悠悠',
    '人间仙境',
  ],
  temple: [
    '钟声出云外',
    '一念入空山',
    '禅意悠然',
    '晨钟暮鼓',
    '梵音袅袅',
    '佛光普照',
    '清净无为',
    '心如止水',
    '超然物外',
    '红尘之外',
    '古刹幽深',
    '香烟缭绕',
  ],
  park: [
    '绿意盎然',
    '花香鸟语',
    '林深见鹿',
    '曲径通幽',
    '清风徐来',
    '鸟鸣山涧',
    '草木葱茏',
    '春色满园',
    '芳草萋萋',
    '绿树成荫',
    '花开花落',
    '静谧安详',
  ],
};

// 已使用的诗句记录（避免短时间内重复）
const usedPoems = new Map<string, number>(); // key: spiritPointId, value: timestamp
const POEM_COOLDOWN = 60000; // 1分钟冷却时间

/**
 * 为灵气点匹配意境文案
 * @param spiritPointId 灵气点ID
 * @param type 灵气点类型
 * @param name 灵气点名称（可选，用于特殊匹配）
 * @returns 意境诗句
 */
export function matchPoem(
  spiritPointId: string,
  type: SpiritPointType,
  name?: string
): string {
  // 检查是否在冷却时间内
  const lastUsed = usedPoems.get(spiritPointId);
  if (lastUsed && Date.now() - lastUsed < POEM_COOLDOWN) {
    // 冷却期内，返回空字符串（不显示）
    return '';
  }
  
  // 获取该类型的诗句池
  const poems = POEM_POOL[type] || POEM_POOL.scenic;
  
  // 特殊名称匹配（优先级更高）
  if (name) {
    // 山相关
    if (name.includes('山') || name.includes('峰') || name.includes('岭')) {
      const mountainPoems = POEM_POOL.mountain;
      const poem = mountainPoems[Math.floor(Math.random() * mountainPoems.length)];
      usedPoems.set(spiritPointId, Date.now());
      return poem;
    }
    
    // 水相关
    if (name.includes('湖') || name.includes('江') || name.includes('河') || name.includes('海')) {
      const waterPoems = ['烟波浩渺', '水天一色', '碧波万顷', '湖光山色'];
      const poem = waterPoems[Math.floor(Math.random() * waterPoems.length)];
      usedPoems.set(spiritPointId, Date.now());
      return poem;
    }
    
    // 寺庙相关
    if (name.includes('寺') || name.includes('庙') || name.includes('观') || name.includes('院')) {
      const templePoems = POEM_POOL.temple;
      const poem = templePoems[Math.floor(Math.random() * templePoems.length)];
      usedPoems.set(spiritPointId, Date.now());
      return poem;
    }
  }
  
  // 随机选择一句
  const poem = poems[Math.floor(Math.random() * poems.length)];
  
  // 记录使用时间
  usedPoems.set(spiritPointId, Date.now());
  
  return poem;
}

/**
 * 清理过期的诗句记录（定期调用以释放内存）
 */
export function cleanupUsedPoems(): void {
  const now = Date.now();
  for (const [id, timestamp] of usedPoems.entries()) {
    if (now - timestamp > POEM_COOLDOWN * 2) {
      usedPoems.delete(id);
    }
  }
}

// 每5分钟自动清理一次
if (typeof window !== 'undefined') {
  setInterval(cleanupUsedPoems, 5 * 60 * 1000);
}

