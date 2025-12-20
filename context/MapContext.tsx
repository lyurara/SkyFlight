import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useViewMode } from './ViewModeContext';

interface MapState {
  map: any | null;
  isReady: boolean;
  center: { lng: number; lat: number };
  zoom: number;
  pitch: number;
  rotation: number;
  isSatelliteMode: boolean; // 是否为卫星图模式
}

interface MapContextType {
  mapState: MapState;
  updateCenter: (lng: number, lat: number) => void;
  updateZoom: (zoom: number) => void;
  updateRotation: (rotation: number) => void;
  updatePitch: (pitch: number) => void;
  toggleSatelliteMode: () => void; // 切换卫星图/标准地图
}

const MapContext = createContext<MapContextType | null>(null);

export const MapProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { viewMode } = useViewMode();
  const [mapState, setMapState] = useState<MapState>({
    map: null,
    isReady: false,
    center: { lng: 116.397428, lat: 39.90923 }, // 默认北京天安门
    zoom: 15,
    pitch: 60,
    rotation: 0,
    isSatelliteMode: true // 默认使用卫星图模式，显示真实地面
  });
  
  const mapRef = useRef<any>(null);
  const satelliteLayerRef = useRef<any>(null);
  const roadNetLayerRef = useRef<any>(null);
  const standardLayerRef = useRef<any>(null);
  const buildingsLayerRef = useRef<any>(null);
  
  useEffect(() => {
    // 只在真实模式下初始化地图
    if (viewMode !== 'real') {
      console.log('🗺️ MapContext: 当前为模拟模式，不初始化地图');
      // 确保清理地图状态
      if (mapRef.current) {
        console.log('🗺️ MapContext: 清理现有地图实例');
        try {
          mapRef.current.destroy();
        } catch (e) {
          console.error('清理地图失败:', e);
        }
        mapRef.current = null;
        setMapState(prev => ({ ...prev, map: null, isReady: false }));
      }
      return;
    }
    
    console.log('🗺️ MapContext: 切换到真实模式，准备初始化地图');
    
    // 等待高德地图SDK加载完成
    const initMap = () => {
      if (typeof window.AMap === 'undefined') {
        console.error('高德地图SDK未加载');
        return;
      }

      try {
        // 初始化地图 - 使用卫星图作为底图，实现真实地面效果
        // 关键：不使用默认的标准地图，而是用空白底图+卫星图层
        const map = new window.AMap.Map('amap-container', {
          viewMode: '3D',
          zoom: 20, // 最高zoom，让地面视野超清晰
          pitch: 70, // 高俯仰角，接近平视
          rotation: 0,
          center: [mapState.center.lng, mapState.center.lat],
          // 使用空白样式或卫星样式，避免标准地图覆盖卫星图
          mapStyle: 'amap://styles/normal',
          showLabel: true,
          showIndoorMap: false, // 禁用室内地图，避免遮挡卫星图
          showBuildingBlock: false, // 禁用默认3D建筑块，使用真实卫星影像
          // 只显示背景，让卫星图层作为主要视觉
          features: ['bg', 'point'],
          zooms: [3, 20],
          dragEnable: false,      // 禁用拖拽
          zoomEnable: true,       // 必须启用！否则setZoom()不工作
          scrollWheel: false,     // 禁用鼠标滚轮缩放
          doubleClickZoom: false, // 禁用双击缩放
          rotateEnable: true,     // 必须启用！否则setRotation()不工作
          pitchEnable: true,      // 必须启用！否则setPitch()不工作
          keyboardEnable: false,  // 禁用键盘控制
          touchZoom: false,       // 禁用触摸缩放
          skyColor: '#87CEEB',    // 天空蓝色，更真实
          // 性能优化配置
          cacheSize: 512,         // 增加瓦片缓存
          preloadLevel: 2         // 预加载2级瓦片
        });
        
        mapRef.current = map;
        
        // 创建卫星图层（作为主要的地面显示）
        satelliteLayerRef.current = new window.AMap.TileLayer.Satellite({
          zIndex: 1, // 底层
          opacity: 1
        });
        
        // 创建路网图层（叠加在卫星图上，显示道路名称）
        roadNetLayerRef.current = new window.AMap.TileLayer.RoadNet({
          zIndex: 2, // 在卫星图之上
          opacity: 0.6 // 半透明，不完全遮挡卫星图
        });
        
        // 创建标准地图图层（备用，默认隐藏）
        standardLayerRef.current = new window.AMap.TileLayer({
          zIndex: 0,
          visible: false // 默认隐藏
        });
        
        map.on('complete', () => {
          console.log('✅ 高德地图初始化完成');
          console.log('地图中心:', map.getCenter());
          console.log('地图缩放:', map.getZoom());
          console.log('俯仰角:', map.getPitch());
          
          // 首先移除默认的底图图层
          const layers = map.getLayers();
          console.log('📍 当前图层数量:', layers.length);
          
          // 添加卫星图层作为主要底图
          map.add(satelliteLayerRef.current);
          console.log('✅ 卫星图层已添加（作为主要地面显示）');
          
          // 添加路网图层（可选，显示道路标注）
          map.add(roadNetLayerRef.current);
          console.log('✅ 路网图层已添加');
          
          // 可选：添加3D建筑物（真实建筑轮廓，不是白色方块）
          // 注意：高德地图的3D建筑在卫星图模式下可能显示为白色
          // 如果需要真实建筑外观，可以考虑不添加建筑图层
          try {
            buildingsLayerRef.current = new window.AMap.Buildings({
              zooms: [17, 20], // 只在高zoom级别显示
              zIndex: 3,
              heightFactor: 1,
              // 使用半透明效果，让建筑不完全遮挡卫星图
              wallColor: 'rgba(200, 200, 200, 0.6)',
              roofColor: 'rgba(180, 180, 180, 0.8)'
            });
            // 暂时不添加建筑图层，保持卫星图的真实感
            // 如果需要建筑轮廓，取消下面的注释
            // map.add(buildingsLayerRef.current);
            console.log('ℹ️ 3D建筑图层已创建（未添加，保持卫星图真实感）');
          } catch (e) {
            console.log('3D建筑图层不可用:', e);
          }
          
          setMapState(prev => ({ ...prev, map, isReady: true, isSatelliteMode: true }));
        });
        
      } catch (error) {
        console.error('❌ 地图初始化失败:', error);
      }
    };

    // 检查AMap是否已加载
    if (typeof window.AMap !== 'undefined') {
      initMap();
    } else {
      // 等待AMap加载
      const checkAMap = setInterval(() => {
        if (typeof window.AMap !== 'undefined') {
          clearInterval(checkAMap);
          initMap();
        }
      }, 100);
      
      return () => clearInterval(checkAMap);
    }
    
    return () => {
      if (mapRef.current) {
        mapRef.current.destroy();
        mapRef.current = null;
        setMapState(prev => ({ ...prev, map: null, isReady: false }));
      }
    };
  }, [viewMode]); // 依赖viewMode，切换模式时重新初始化
  
  const updateCenter = (lng: number, lat: number) => {
    if (mapRef.current) {
      try {
        mapRef.current.setCenter([lng, lat]);
        setMapState(prev => ({ ...prev, center: { lng, lat } }));
      } catch (error) {
        console.error('更新地图中心失败:', error);
      }
    }
  };
  
  const updateZoom = (zoom: number) => {
    if (mapRef.current) {
      try {
        const clampedZoom = Math.max(3, Math.min(20, zoom));
        mapRef.current.setZoom(clampedZoom);
        setMapState(prev => ({ ...prev, zoom: clampedZoom }));
      } catch (error) {
        console.error('更新地图缩放失败:', error);
      }
    }
  };
  
  const updateRotation = (rotation: number) => {
    if (mapRef.current) {
      try {
        mapRef.current.setRotation(rotation);
        setMapState(prev => ({ ...prev, rotation }));
      } catch (error) {
        console.error('更新地图旋转失败:', error);
      }
    }
  };
  
  const updatePitch = (pitch: number) => {
    if (mapRef.current) {
      try {
        const clampedPitch = Math.max(0, Math.min(83, pitch));
        mapRef.current.setPitch(clampedPitch);
        setMapState(prev => ({ ...prev, pitch: clampedPitch }));
      } catch (error) {
        console.error('更新地图俯仰角失败:', error);
      }
    }
  };
  
  // 切换卫星图/标准地图模式
  const toggleSatelliteMode = () => {
    if (!mapRef.current) return;
    
    const newMode = !mapState.isSatelliteMode;
    
    try {
      if (newMode) {
        // 切换到卫星图模式
        if (satelliteLayerRef.current) {
          satelliteLayerRef.current.show();
        }
        if (roadNetLayerRef.current) {
          roadNetLayerRef.current.show();
        }
        if (standardLayerRef.current) {
          standardLayerRef.current.hide();
        }
        // 隐藏3D建筑，显示真实卫星影像
        if (buildingsLayerRef.current) {
          mapRef.current.remove(buildingsLayerRef.current);
        }
        // 更新地图特性，减少标准地图元素
        mapRef.current.setFeatures(['bg', 'point']);
        console.log('🛰️ 切换到卫星图模式（真实地面）');
      } else {
        // 切换到标准地图模式
        if (satelliteLayerRef.current) {
          satelliteLayerRef.current.hide();
        }
        if (roadNetLayerRef.current) {
          roadNetLayerRef.current.hide();
        }
        if (standardLayerRef.current) {
          standardLayerRef.current.show();
        }
        // 显示3D建筑
        if (buildingsLayerRef.current) {
          mapRef.current.add(buildingsLayerRef.current);
        }
        // 恢复标准地图特性
        mapRef.current.setFeatures(['bg', 'road', 'building', 'point']);
        console.log('🗺️ 切换到标准地图模式（3D建筑）');
      }
      
      setMapState(prev => ({ ...prev, isSatelliteMode: newMode }));
    } catch (error) {
      console.error('切换地图模式失败:', error);
    }
  };
  
  return (
    <MapContext.Provider value={{
      mapState,
      updateCenter,
      updateZoom,
      updateRotation,
      updatePitch,
      toggleSatelliteMode
    }}>
      {children}
    </MapContext.Provider>
  );
};

export const useMap = () => {
  const context = useContext(MapContext);
  if (!context) throw new Error('useMap must be used within MapProvider');
  return context;
};

