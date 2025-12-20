import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useFlight } from '../../context/FlightContext';
import { useMap } from '../../context/MapContext';
import { useViewMode } from '../../context/ViewModeContext';
import { useRealMapMode } from '../../context/RealMapModeContext';
import { useWeather } from '../../context/WeatherContext';
import { useSpiritPoint } from '../../context/SpiritPointContext';
import FlightInfoPanel from '../HUD/FlightInfoPanel';
import { 
  calculateBearing, 
  calculateDistance, 
  interpolateLocation,
  calculateBearingDifference,
  smoothBearing
} from '../../utils/navigationUtils';

/**
 * RealMapController组件
 * 独立于Three.js Canvas，使用requestAnimationFrame同步地图
 * 确保在真实模式下地图能够正确响应飞行状态
 */
const RealMapController: React.FC = () => {
  const { flightStateRef } = useFlight();
  const { mapState } = useMap();
  const { viewMode } = useViewMode();
  const { updateWeatherByLocation, isAutoUpdateEnabled } = useWeather();
  const { updateUserLocation, checkDistance } = useSpiritPoint();
  const { 
    realMapMode, 
    travelRoute, 
    travelControl,
    updateProgress,
    currentLocation,
    setCurrentLocation
  } = useRealMapMode();
  
  // 虚拟位置状态（模拟飞行中的地理坐标）
  const positionRef = useRef({
    lng: 116.397428, // 初始经度（北京天安门）
    lat: 39.90923    // 初始纬度
  });
  
  // UI显示状态
  const [displayState, setDisplayState] = useState({
    position: { lng: 116.397428, lat: 39.90923 },
    altitude: 0,
    heading: 0,
    isGrounded: true,
    altitudeLocked: false,
    locationName: '北京市东城区',
    speedKmh: 0
  });
  
  // 上次缩放级别（用于平滑过渡）
  // 初始值设为地面模式的zoom
  const currentZoomRef = useRef(20);
  const currentPitchRef = useRef(70);
  
  // 上一帧时间
  const lastTimeRef = useRef(performance.now());
  
  // 动画帧ID
  const animationFrameRef = useRef<number | null>(null);
  
  // 防抖：记录上一次的isGrounded状态，避免频繁切换
  const lastGroundedStateRef = useRef(true);
  const groundedStateTimerRef = useRef(0);
  const GROUNDED_STATE_DEBOUNCE = 1.0; // 1秒防抖时间
  
  // 起飞/降落动画状态
  const isTakingOffRef = useRef(false); // 是否正在起飞
  const isLandingRef = useRef(false); // 是否正在降落
  const takeoffStartTimeRef = useRef(0); // 起飞开始时间
  const takeoffStartPositionRef = useRef({ lng: 0, lat: 0 }); // 起飞起始位置
  const TAKEOFF_DURATION = 3.0; // 起飞持续时间（秒）
  const TAKEOFF_TARGET_ALTITUDE = 0.1138; // 起飞目标高度（归一化值，精确对应300m）
  
  // 旅行模式状态
  const targetHeadingRef = useRef(0); // 目标航向
  const currentHeadingRef = useRef(0); // 当前航向（平滑过渡）
  
  // 地名缓存（避免闭包陷阱）
  const locationNameRef = useRef('北京市东城区');
  
  // 标记是否已初始化旅行起点（避免重复初始化）
  const travelInitializedRef = useRef(false);
  
  // 天气更新节流
  const lastWeatherUpdateTimeRef = useRef(0);
  const WEATHER_UPDATE_INTERVAL = 5 * 60 * 1000; // 5分钟更新一次天气
  
  // 地图更新节流（性能优化）
  const lastMapUpdateTimeRef = useRef(0);
  
  // 根据速度动态调整地图更新间隔（性能优化）
  const getMapUpdateInterval = (speedKmh: number): number => {
    if (speedKmh >= 5000) return 100;  // 极速：每100ms更新一次
    if (speedKmh >= 2000) return 150;  // 高速：每150ms
    if (speedKmh >= 500) return 200;   // 中速：每200ms
    return 16; // 低速：每帧更新（约60fps）
  };
  
  // 当旅行开始时，同步位置到起点
  useEffect(() => {
    // 当进入旅行模式且有有效路线时
    if (realMapMode === 'travel' && travelRoute && travelRoute.isActive) {
      // 避免重复初始化（只在首次进入旅行模式时初始化）
      if (travelInitializedRef.current) {
        return;
      }
      
      // 将位置设置为起点
      positionRef.current = {
        lng: travelRoute.startPoint.lng,
        lat: travelRoute.startPoint.lat,
      };
      // 初始化航向朝向终点
      const initialBearing = calculateBearing(travelRoute.startPoint, travelRoute.endPoint);
      currentHeadingRef.current = initialBearing;
      targetHeadingRef.current = initialBearing;
      
      // 更新地名缓存
      locationNameRef.current = travelRoute.startPoint.name || '起点';
      
      // 立即更新显示状态，显示起点位置和地名
      setDisplayState({
        position: { lng: travelRoute.startPoint.lng, lat: travelRoute.startPoint.lat },
        altitude: 0,
        heading: initialBearing,
        isGrounded: true,
        altitudeLocked: false,
        locationName: locationNameRef.current,
        speedKmh: 0
      });
      
      // 强制立即更新地名（重置节流时间和位置）
      lastGeocodingTimeRef.current = 0;
      lastLocationRef.current = { lng: 0, lat: 0 };
      
      // 标记已初始化
      travelInitializedRef.current = true;
      
      console.log('🛫 旅行模式启动，起点:', travelRoute.startPoint.name, '→ 终点:', travelRoute.endPoint.name);
      console.log('📍 初始位置:', positionRef.current);
      console.log('🧭 初始航向:', initialBearing);
      
      // 如果地图已就绪，立即设置中心；否则等待地图就绪
      if (mapState.isReady && mapState.map) {
        try {
          mapState.map.setCenter([travelRoute.startPoint.lng, travelRoute.startPoint.lat]);
          mapState.map.setRotation(initialBearing);
          console.log('📍 地图中心已设置到起点');
        } catch (e) {
          console.error('设置地图中心失败:', e);
        }
      }
    } else if (realMapMode !== 'travel') {
      // 退出旅行模式时重置标记
      travelInitializedRef.current = false;
    }
  }, [realMapMode, travelRoute, mapState.isReady, mapState.map]);
  
  // 当地图就绪后，如果已在旅行模式，同步位置到起点
  useEffect(() => {
    if (mapState.isReady && mapState.map && realMapMode === 'travel' && travelRoute && travelRoute.isActive) {
      // 确保地图中心在起点位置
      try {
        mapState.map.setCenter([positionRef.current.lng, positionRef.current.lat]);
        const bearing = calculateBearing(travelRoute.startPoint, travelRoute.endPoint);
        mapState.map.setRotation(bearing);
        console.log('🗺️ 地图就绪，同步到旅行起点:', positionRef.current);
      } catch (e) {
        console.error('地图同步失败:', e);
      }
    }
  }, [mapState.isReady, mapState.map]);
  
  // 逆地理编码缓存
  const geocoderRef = useRef<any>(null);
  const lastGeocodingTimeRef = useRef(0);
  const lastLocationRef = useRef({ lng: 0, lat: 0 });
  
  // 根据速度动态调整更新间隔
  // 高速飞行时更频繁更新，低速时减少API调用
  const getGeocodingInterval = (speedKmh: number): number => {
    if (speedKmh >= 5000) return 2000;  // 极速：每2秒
    if (speedKmh >= 2000) return 3000;  // 高速：每3秒
    if (speedKmh >= 500) return 4000;   // 中速：每4秒
    return 5000;                         // 低速：每5秒
  };
  
  // 初始化逆地理编码器
  useEffect(() => {
    if (typeof window.AMap !== 'undefined') {
      window.AMap.plugin('AMap.Geocoder', () => {
        geocoderRef.current = new window.AMap.Geocoder({
          radius: 5000, // 增加搜索半径
          extensions: 'all' // 获取更详细的地址信息
        });
        console.log('✅ 逆地理编码器初始化成功');
      });
    }
  }, []);
  
  // 获取地名 - 增强版
  const updateLocationName = useCallback(async (lng: number, lat: number, speedKmh: number = 0) => {
    if (!geocoderRef.current) {
      console.log('⚠️ 逆地理编码器未初始化');
      return;
    }
    
    const now = performance.now();
    const interval = getGeocodingInterval(speedKmh);
    
    if (now - lastGeocodingTimeRef.current < interval) return;
    
    // 检查位置是否有明显变化（避免静止时重复请求）
    const distanceMoved = Math.sqrt(
      Math.pow((lng - lastLocationRef.current.lng) * 85000, 2) +
      Math.pow((lat - lastLocationRef.current.lat) * 111000, 2)
    );
    
    // 至少移动100米才更新（除非是首次或强制更新）
    if (distanceMoved < 100 && lastGeocodingTimeRef.current > 0) return;
    
    lastGeocodingTimeRef.current = now;
    lastLocationRef.current = { lng, lat };
    
    geocoderRef.current.getAddress([lng, lat], (status: string, result: any) => {
      if (status === 'complete' && result.info === 'OK') {
        const address = result.regeocode.addressComponent;
        // 根据飞行高度/速度选择不同级别的地名
        // 高速飞行时显示省市级别，低速时显示区县级别
        let name: string;
        if (speedKmh >= 5000) {
          // 极速：显示省份
          name = address.province || '未知区域';
        } else if (speedKmh >= 2000) {
          // 高速：显示城市
          name = address.city || address.province || '未知区域';
        } else if (speedKmh >= 500) {
          // 中速：显示城市+区
          const city = address.city || address.province || '';
          const district = address.district || '';
          name = district ? `${city}${district}` : city || '未知区域';
        } else {
          // 低速/静止：显示详细地址
          const city = address.city || address.province || '';
          const district = address.district || '';
          const street = address.street || '';
          name = street ? `${district}${street}` : (district || city || '未知位置');
        }
        
        locationNameRef.current = name;
        setDisplayState(prev => ({ ...prev, locationName: name }));
        console.log(`📍 位置更新: ${name} (${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E) @ ${speedKmh}km/h`);
      } else {
        console.log('❌ 逆地理编码失败:', status);
      }
    });
  }, []);
  
  useEffect(() => {
    // 只在真实模式下运行
    if (viewMode !== 'real') {
      return;
    }
    
    console.log('🗺️ RealMapController: 开始地图同步');
    
    const updateMap = () => {
      const now = performance.now();
      const delta = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;
      
      // 检查地图是否就绪
      if (!mapState.isReady || !mapState.map) {
        animationFrameRef.current = requestAnimationFrame(updateMap);
        return;
      }
      
      const { speed, speedKmh, yaw, altitude, isGrounded, altitudeLocked } = flightStateRef.current;
      
      // ========== 模式选择 ==========
      if (realMapMode === 'travel' && travelRoute && travelRoute.isActive && !travelRoute.isPaused) {
        // ========== 旅行模式 ==========
        updateTravelMode(delta, speed, speedKmh || 0, altitude, isGrounded, altitudeLocked);
      } else {
        // ========== 自由漫游模式 ==========
        updateFreeRoamingMode(delta, speed, yaw, altitude, isGrounded, altitudeLocked);
      }
      
      // 继续下一帧
      animationFrameRef.current = requestAnimationFrame(updateMap);
    };
    
    // 自由漫游模式更新
    const updateFreeRoamingMode = (delta: number, speed: number, yaw: number, altitude: number, isGrounded: boolean, altitudeLocked: boolean) => {
      // ========== 0. 防抖处理isGrounded状态 ==========
      // 只有当isGrounded状态持续稳定一段时间后才真正切换
      let stableIsGrounded = lastGroundedStateRef.current;
      
      if (isGrounded !== lastGroundedStateRef.current) {
        // 状态发生变化，开始计时
        groundedStateTimerRef.current += delta;
        
        // 如果状态持续变化超过防抖时间，则接受新状态
        if (groundedStateTimerRef.current >= GROUNDED_STATE_DEBOUNCE) {
          stableIsGrounded = isGrounded;
          const wasGrounded = lastGroundedStateRef.current;
          lastGroundedStateRef.current = isGrounded;
          groundedStateTimerRef.current = 0;
          
          // 触发起飞或降落动画
          if (wasGrounded && !isGrounded) {
            // 从地面切换到飞行：开始起飞
            console.log('🛫 开始起飞动画');
            isTakingOffRef.current = true;
            isLandingRef.current = false;
            takeoffStartTimeRef.current = performance.now();
            takeoffStartPositionRef.current = { ...positionRef.current };
          } else if (!wasGrounded && isGrounded) {
            // 从飞行切换到地面：开始降落
            console.log('🛬 开始降落动画');
            isTakingOffRef.current = false;
            isLandingRef.current = true;
            takeoffStartTimeRef.current = performance.now();
            takeoffStartPositionRef.current = { ...positionRef.current };
          }
          
          console.log(`🔄 模式切换: ${isGrounded ? '地面模式' : '飞行模式'}`);
        }
      } else {
        // 状态保持不变，重置计时器
        groundedStateTimerRef.current = 0;
      }
      
      // 使用稳定的状态进行后续计算
      const effectiveIsGrounded = stableIsGrounded;
      
      // ========== 0.5. 处理起飞/降落动画 ==========
      let effectiveAltitude = altitude;
      let shouldFreezePosition = false;
      
      if (isTakingOffRef.current) {
        // 起飞动画进行中
        const elapsed = (performance.now() - takeoffStartTimeRef.current) / 1000;
        const progress = Math.min(elapsed / TAKEOFF_DURATION, 1.0);
        
        // 使用缓动函数（ease-out）让起飞更自然
        const easedProgress = 1 - Math.pow(1 - progress, 3);
        
        // 高度从0平滑过渡到目标高度
        effectiveAltitude = easedProgress * TAKEOFF_TARGET_ALTITUDE;
        
        // 起飞期间锁定位置
        shouldFreezePosition = true;
        positionRef.current = { ...takeoffStartPositionRef.current };
        
        // 起飞完成
        if (progress >= 1.0) {
          isTakingOffRef.current = false;
          // 使用getActualAltitude计算实际高度
          const actualAlt = Math.pow(effectiveAltitude, 1.8) * 15000;
          console.log('✅ 起飞完成，高度:', Math.round(actualAlt), 'm');
        }
      } else if (isLandingRef.current) {
        // 降落动画进行中
        const elapsed = (performance.now() - takeoffStartTimeRef.current) / 1000;
        const progress = Math.min(elapsed / TAKEOFF_DURATION, 1.0);
        
        // 使用缓动函数（ease-in）让降落更自然
        const easedProgress = Math.pow(progress, 2);
        
        // 高度从当前高度平滑过渡到0
        const startAltitude = altitude;
        effectiveAltitude = startAltitude * (1 - easedProgress);
        
        // 降落期间锁定位置
        shouldFreezePosition = true;
        positionRef.current = { ...takeoffStartPositionRef.current };
        
        // 降落完成
        if (progress >= 1.0) {
          isLandingRef.current = false;
          effectiveAltitude = 0;
          console.log('✅ 降落完成');
        }
      }
      
      // ========== 1. 获取当前航向（确保位置和旋转使用同一个值） ==========
      const accumulatedHeading = flightStateRef.current.heading || 0;
      
      // ========== 2. 更新位置 ==========
      if (!shouldFreezePosition) {
        // 正常飞行时才更新位置
        // 使用speedKmh来计算实际移动距离，更准确
        const currentSpeedKmh = flightStateRef.current.speedKmh || 0;
        
        // 将km/h转换为m/s，然后计算移动距离
        const speedMs = Math.abs(currentSpeedKmh) / 3.6; // km/h -> m/s
        
        // 地面模式需要更大的速度倍率才能感受到明显移动
        // 地面模式：5倍放大（从10倍降低到5倍，提高控制精度）
        // 让50km/h的奔跑速度感觉像250km/h的飞行，既有移动感又不失控
        // 飞行模式：1倍正常，保持真实的飞行速度感
        const speedMultiplier = effectiveIsGrounded ? 5 : 1;
        const moveDistance = speedMs * delta * speedMultiplier;
        
        // 判断是否后退（地面模式双手叉腰）
        const isBackward = currentSpeedKmh < 0;
        
        // 真实地图模式的移动逻辑：
        // 在真实地图模式下，用户应该始终向屏幕上方移动（视觉上地图向下退）
        // 当地图旋转时，屏幕上方指向的地理方向会变化
        // 公式：屏幕上方的地理方向 = -地图旋转角度
        // 例如：地图顺时针旋转45°（-45°），则屏幕上方指向+45°（东北方向）
        const moveDirection = -accumulatedHeading;
        const headingRad = (moveDirection * Math.PI) / 180;
        
        // 计算移动方向：后退时方向相反
        const directionMultiplier = isBackward ? -1 : 1;
        // 注意：cos对应纬度（南北），sin对应经度（东西）
        const latChange = (moveDistance * Math.cos(headingRad) * directionMultiplier) / 111000;
        const lngChange = (moveDistance * Math.sin(headingRad) * directionMultiplier) / (111000 * Math.cos(positionRef.current.lat * Math.PI / 180));
        
        // 调试日志
        if (currentSpeedKmh > 100 && Math.random() < 0.05) {
          console.log('🛫 移动调试:', {
            mapRotation: accumulatedHeading.toFixed(1) + '°',
            moveDirection: moveDirection.toFixed(1) + '°',
            latChange: (latChange * 111000).toFixed(2) + 'm',
            lngChange: (lngChange * 111000 * Math.cos(positionRef.current.lat * Math.PI / 180)).toFixed(2) + 'm',
            speed: currentSpeedKmh.toFixed(0) + 'km/h'
          });
        }
        
        positionRef.current.lat += latChange;
        positionRef.current.lng += lngChange;
      }
      
      // ========== 3. 同步更新地图中心和旋转（确保同步，避免不一致） ==========
      try {
        // 先更新旋转
        mapState.map.setRotation(accumulatedHeading);
        // 再更新中心（这样地图旋转和位置是同步的）
        mapState.map.setCenter([positionRef.current.lng, positionRef.current.lat]);
      } catch (e) {}
      
      // ========== 4. 更新缩放级别 ==========
      updateZoomLevel(effectiveAltitude, effectiveIsGrounded);
      
      // ========== 5. 更新俯仰角 ==========
      updatePitchAngle(effectiveAltitude, effectiveIsGrounded);
      
      // ========== 6. 更新地图特性（根据高度） ==========
      updateMapFeatures(effectiveAltitude, effectiveIsGrounded);
      
      // ========== 7. 更新UI显示状态 ==========
      const speedKmh = flightStateRef.current.speedKmh || 0;
      setDisplayState({
        position: { ...positionRef.current },
        altitude: effectiveAltitude, // 使用动画后的高度
        heading: accumulatedHeading, // 显示累积航向
        isGrounded: effectiveIsGrounded, // 使用稳定的状态
        altitudeLocked: altitudeLocked,
        locationName: locationNameRef.current, // 使用ref避免闭包陷阱
        speedKmh: speedKmh
      });
      
      // 更新灵气点系统的用户位置和距离检测
      updateUserLocation(positionRef.current.lng, positionRef.current.lat);
      checkDistance(positionRef.current.lng, positionRef.current.lat);
      
      // 更新地名（节流，根据速度动态调整）
      updateLocationName(positionRef.current.lng, positionRef.current.lat, speedKmh);
      
      // 更新天气（如果启用自动更新）
      const weatherNow = performance.now();
      if (isAutoUpdateEnabled && weatherNow - lastWeatherUpdateTimeRef.current >= WEATHER_UPDATE_INTERVAL) {
        lastWeatherUpdateTimeRef.current = weatherNow;
        updateWeatherByLocation(positionRef.current.lng, positionRef.current.lat).catch(err => {
          console.error('天气更新失败:', err);
        });
      }
    };
    
    // 旅行模式更新
    const updateTravelMode = (delta: number, speed: number, speedKmh: number, altitude: number, isGrounded: boolean, altitudeLocked: boolean) => {
      if (!travelRoute) return;
      
      // ========== 1. 计算目标方向 ==========
      const targetBearing = calculateBearing(positionRef.current, travelRoute.endPoint);
      targetHeadingRef.current = targetBearing;
      
      // 平滑过渡当前航向
      currentHeadingRef.current = smoothBearing(currentHeadingRef.current, targetBearing, 0.08);
      
      // ========== 2. 根据速度和控制移动 ==========
      // 旅行模式下的基础速度（米/秒）
      // 无论地面还是飞行模式，旅行模式都使用统一的飞行速度
      const baseSpeed = 100; // 基础速度 100 m/s (约360km/h)
      
      // 旅行模式下始终有一个最小速度，用户动作可以加速
      // 基础自动速度 0.6，用户动作可以额外增加 0-0.4
      const autoSpeed = 0.6; // 自动飞行的基础速度
      const userBoost = travelControl.canControlSpeed ? speed * 0.4 : 0; // 用户动作的加速
      const controlledSpeed = autoSpeed + userBoost;
      
      // 应用速度倍率（用户可以通过UI调节 0.5x-3.0x）
      const actualSpeed = baseSpeed * controlledSpeed * travelControl.speedMultiplier;
      const moveDistance = actualSpeed * delta;
      
      // 根据当前航向移动
      // 注意：calculateBearing 返回的是标准方位角（0=北，90=东，180=南，270=西）
      // 转换为弧度进行计算
      const headingRad = currentHeadingRef.current * Math.PI / 180;
      
      // 纬度变化：向北为正（cos(0)=1），向南为负（cos(180)=-1）
      const latChange = (moveDistance * Math.cos(headingRad)) / 111000;
      // 经度变化：向东为正（sin(90)=1），向西为负（sin(270)=-1）
      const lngChange = (moveDistance * Math.sin(headingRad)) / (111000 * Math.cos(positionRef.current.lat * Math.PI / 180));
      
      positionRef.current.lat += latChange;
      positionRef.current.lng += lngChange;
      
      // ========== 3. 更新旅行进度 ==========
      const distanceToEnd = calculateDistance(positionRef.current, travelRoute.endPoint);
      const progress = 1 - (distanceToEnd / travelRoute.totalDistance);
      updateProgress(Math.max(0, Math.min(1, progress)));
      
      // 更新当前位置到context
      setCurrentLocation({
        lng: positionRef.current.lng,
        lat: positionRef.current.lat,
      });
      
      // ========== 4. 更新地图 ==========
      try {
        mapState.map.setCenter([positionRef.current.lng, positionRef.current.lat]);
      } catch (e) {}
      
      // 更新缩放级别
      updateZoomLevel(altitude, isGrounded);
      
      // 更新旋转角度（根据飞行方向）
      // 高德地图的rotation: 0=北在上，正值顺时针旋转
      // 我们希望飞行方向在屏幕上方，所以需要将地图旋转到航向的相反方向
      try {
        mapState.map.setRotation(currentHeadingRef.current);
      } catch (e) {}
      
      // 更新俯仰角
      updatePitchAngle(altitude, isGrounded);
      
      // 更新地图特性（根据高度）
      updateMapFeatures(altitude, isGrounded);
      
      // ========== 5. 更新UI显示状态 ==========
      setDisplayState({
        position: { ...positionRef.current },
        altitude: altitude,
        heading: currentHeadingRef.current,
        isGrounded: isGrounded,
        altitudeLocked: altitudeLocked,
        locationName: locationNameRef.current, // 使用ref避免闭包陷阱
        speedKmh: speedKmh
      });
      
      // 更新灵气点系统的用户位置和距离检测
      updateUserLocation(positionRef.current.lng, positionRef.current.lat);
      checkDistance(positionRef.current.lng, positionRef.current.lat);
      
      // 更新地名（节流，根据速度动态调整）
      updateLocationName(positionRef.current.lng, positionRef.current.lat, speedKmh);
      
      // 更新天气（旅行模式下也需要）
      const weatherNow2 = performance.now();
      if (isAutoUpdateEnabled && weatherNow2 - lastWeatherUpdateTimeRef.current >= WEATHER_UPDATE_INTERVAL) {
        lastWeatherUpdateTimeRef.current = weatherNow2;
        updateWeatherByLocation(positionRef.current.lng, positionRef.current.lat).catch(err => {
          console.error('天气更新失败:', err);
        });
      }
    };
    
    // 将归一化高度(0-1)转换为实际高度(米)
    // 使用对数曲线，让低空和高空都有足够的控制精度
    const getActualAltitude = (normalizedAlt: number): number => {
      // altitude 0.0 -> 0m (地面)
      // altitude 0.1 -> 50m (低空)
      // altitude 0.15 -> 150m (起飞目标，约500m实际高度)
      // altitude 0.2 -> 150m (建筑高度)
      // altitude 0.3 -> 300m (低空巡航)
      // altitude 0.4 -> 600m (中低空)
      // altitude 0.5 -> 1200m (中空)
      // altitude 0.6 -> 2500m (中高空)
      // altitude 0.7 -> 5000m (高空)
      // altitude 0.8 -> 8000m (很高)
      // altitude 0.9 -> 12000m (极高)
      // altitude 1.0 -> 15000m (平流层边缘)
      const maxAltitude = 15000; // 最大高度15km
      // 使用指数曲线，让高度变化更真实
      return Math.pow(normalizedAlt, 1.8) * maxAltitude;
    };
    
    // 更新缩放级别
    // 设计理念：高度提升时，地面景物应该明显变小，可视范围应该明显扩大
    // 高德地图zoom: 3(最远,省级) - 20(最近,街道级)
    // 使用简化的非线性映射，与模拟模式保持一致的控制体验
    const updateZoomLevel = (altitude: number, isGrounded: boolean) => {
      let targetZoom: number;
      
      if (isGrounded) {
        // 地面模式：最高街道级视野
        targetZoom = 20;
      } else {
        // 飞行模式：使用简化的非线性映射
        // altitude: 0-1, zoom: 20(最近) - 3(最远)
        // 使用指数曲线，让低空时变化更敏感，高空时变化更平缓
        // Math.pow(altitude, 0.6) 让低空控制更精细
        const zoomRange = 17; // 20 - 3 = 17
        targetZoom = 20 - Math.pow(altitude, 0.6) * zoomRange;
        
        targetZoom = Math.max(3, Math.min(20, targetZoom));
      }
      
      // 提高插值速度，让缩放响应更灵敏
      const interpolationSpeed = 0.5;
      const oldZoom = currentZoomRef.current;
      currentZoomRef.current += (targetZoom - currentZoomRef.current) * interpolationSpeed;
      
      // 调试日志：每秒输出一次（可选）
      // if (Math.random() < 0.016) { // 约60fps下每秒1次
      //   const actualAltM = getActualAltitude(altitude);
      //   console.log('🔍 缩放状态:', {
      //     altitude: altitude.toFixed(3),
      //     actualAltM: Math.round(actualAltM) + 'm',
      //     targetZoom: targetZoom.toFixed(2),
      //     currentZoom: currentZoomRef.current.toFixed(2),
      //     change: (currentZoomRef.current - oldZoom).toFixed(3),
      //     isGrounded
      //   });
      // }
      
      try {
        // 直接使用setZoom设置缩放级别
        // 注意：需要在MapContext中启用zoomEnable: true才能工作
        mapState.map.setZoom(currentZoomRef.current);
        
        // 验证设置是否成功（调试用，正常运行时可以移除）
        const actualZoom = mapState.map.getZoom();
        if (Math.abs(actualZoom - currentZoomRef.current) > 0.5) {
          console.warn('⚠️ Zoom设置可能失败！目标:', currentZoomRef.current.toFixed(2), '实际:', actualZoom.toFixed(2));
        }
      } catch (e) {
        console.error('❌ 设置zoom异常:', e);
      }
    };
    
    // 更新俯仰角
    // 设计理念：人是站着飞行的，需要保留天空视野，同时随高度有俯视感
    // 高德地图pitch: 0=垂直俯视，90=完全水平
    const updatePitchAngle = (altitude: number, isGrounded: boolean) => {
      let targetPitch: number;
      if (isGrounded) {
        // 地面模式：接近水平视角，能看到较多天空
        targetPitch = 70;
      } else {
        // 飞行模式：使用简化的线性映射
        // altitude: 0 -> pitch: 70° (接近水平，看到天空)
        // altitude: 1 -> pitch: 25° (俯视，看到大范围地面)
        // 使用平方根函数，让低空时俯仰变化更缓慢，高空时变化更明显
        targetPitch = 70 - Math.sqrt(altitude) * 45;
        targetPitch = Math.max(25, Math.min(70, targetPitch));
      }
      
      // 提高俯仰角插值速度，让视角变化更灵敏（从0.08提升到0.15）
      currentPitchRef.current += (targetPitch - currentPitchRef.current) * 0.15;
      
      try {
        mapState.map.setPitch(currentPitchRef.current);
      } catch (e) {}
    };
    
    // 更新地图特性（根据高度和速度动态调整地图显示内容）
    // 设计理念：卫星图模式下保持真实地面，不显示3D建筑方块
    // 高速时简化显示以提升性能
    const updateMapFeatures = (altitude: number, isGrounded: boolean) => {
      if (!mapState.map) return;
      
      const actualAltM = getActualAltitude(altitude);
      const speedKmh = flightStateRef.current.speedKmh || 0;
      
      try {
        // 卫星图模式下，不显示'building'特性，避免白色3D方块遮挡真实地面
        // 只显示背景(bg)和标注点(point)
        // 道路由单独的RoadNet图层控制，不需要在features中设置
        
        if (speedKmh >= 5000) {
          // 极速（5000+ km/h）：最简化，只显示背景
          mapState.map.setFeatures(['bg']);
        } else if (speedKmh >= 2000) {
          // 高速（2000+ km/h）：背景+标注
          mapState.map.setFeatures(['bg', 'point']);
        } else {
          // 低速/中速：根据高度调整
          if (isGrounded || actualAltM < 1000) {
            // 地面或低空：显示背景和标注（卫星图模式下不显示building）
            mapState.map.setFeatures(['bg', 'point']);
          } else if (actualAltM < 3000) {
            // 中低空：背景和标注
            mapState.map.setFeatures(['bg', 'point']);
          } else {
            // 高空：只显示背景
            mapState.map.setFeatures(['bg']);
          }
        }
      } catch (e) {
        // 某些地图版本可能不支持setFeatures，静默失败
      }
    };
    
    // 开始动画循环
    animationFrameRef.current = requestAnimationFrame(updateMap);
    
    // 清理
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };
  }, [viewMode, mapState.isReady, mapState.map, updateLocationName, realMapMode, travelRoute, travelControl, updateProgress, setCurrentLocation]);
  
  // 渲染飞行信息面板
  return (
    <FlightInfoPanel
      position={displayState.position}
      altitude={displayState.altitude}
      heading={displayState.heading}
      isGrounded={displayState.isGrounded}
      altitudeLocked={displayState.altitudeLocked}
      locationName={displayState.locationName}
      speedKmh={displayState.speedKmh}
    />
  );
};

export default RealMapController;

