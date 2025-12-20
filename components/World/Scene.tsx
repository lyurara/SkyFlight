import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { PerspectiveCamera, Sky, Environment, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { useFlight } from '../../context/FlightContext';
import { useWeather } from '../../context/WeatherContext';
import Terrain from './Terrain';
import Particles from './Particles';
import Clouds from './Clouds';
import HorizonEffect from './HorizonEffect';
import WeatherEffects from './WeatherEffects';
import SpiritPoints from './SpiritPoints';

const CameraRig = () => {
  const { flightStateRef } = useFlight();
  const cameraRef = useRef<THREE.PerspectiveCamera>(null);
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!groupRef.current || !cameraRef.current) return;

    const { altitude, yaw, heading, isBoosting, isGrounded, speedKmh } = flightStateRef.current;

    // Flight Dynamics mapping
    let targetY;
    if (isGrounded) {
       // Walking Bobbing
       const speed = Math.abs(flightStateRef.current.speed);
       const bob = Math.sin(state.clock.elapsedTime * 10) * speed * 0.5;
       targetY = 2 + bob; 
    } else {
       // DRASTICALLY INCREASED HEIGHT RANGE for "Sea of Clouds" effect
       // 最大高度扩展到 10000 米
       targetY = 0 + (altitude * 10000); 
    }
    
    // Smooth transition for altitude
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, delta * 0.8);

    // Banking (Roll / Rotation Z) - 使用瞬时yaw做视觉倾斜效果
    // yaw 是瞬时转向输入，用于飞机倾斜的视觉反馈
    const speedBankMultiplier = 1 + Math.min(speedKmh / 10000, 0.5); // 高速时倾斜更明显
    const targetBank = isGrounded ? 0 : -yaw * 0.8 * speedBankMultiplier; 
    
    // Pitch (Rotation X) - 高空俯视效果 + 高速低头效果
    let targetPitch;
    if (isGrounded) {
      targetPitch = 0;
    } else {
      const heightFactor = Math.min(altitude * 0.3, 0.25);
      const boostFactor = isBoosting ? 0.12 : 0; // 加速时更明显的俯冲
      // 高速飞行时自动低头，模拟真实飞行的俯冲姿态
      const speedPitchFactor = Math.min(speedKmh / 15000, 0.15);
      targetPitch = 0.15 + heightFactor + boostFactor + speedPitchFactor;
    }
    
    // Turning (Rotation Y) - 使用累积航向做实际方向
    // heading 是累积航向（度），转换为弧度用于相机旋转
    const headingRad = (heading || 0) * Math.PI / 180;
    const targetTurn = -headingRad;

    // Apply rotations
    groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, targetBank, delta * 1.5);
    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetPitch, delta * 2);
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetTurn, delta * 1.5);

    // Dynamic FOV (Warp effect) - 根据速度动态调整
    // 高速时FOV更大，产生强烈的速度感和隧道视觉
    let targetFOV;
    if (isGrounded) {
      targetFOV = 50;
    } else if (isBoosting) {
      // 加速时根据实际速度调整FOV
      const speedFovBonus = Math.min(speedKmh / 10000, 1) * 30;
      targetFOV = 100 + speedFovBonus; // 最高可达130度
    } else {
      // 正常飞行：基于高度和速度
      const baseFov = 65 + (altitude * 15);
      const speedFovBonus = Math.min(speedKmh / 8000, 1) * 20;
      targetFOV = baseFov + speedFovBonus; // 最高可达100度
    }
    
    // 更快的FOV变化响应，增强速度感
    const fovLerpSpeed = speedKmh > 5000 ? 4 : 2;
    cameraRef.current.fov = THREE.MathUtils.lerp(cameraRef.current.fov, targetFOV, delta * fovLerpSpeed);
    cameraRef.current.updateProjectionMatrix();

    // Camera Shake - 根据速度调整震动强度
    // 高速飞行时轻微震动，极速时剧烈震动
    const shakeIntensity = speedKmh > 8000 ? 1.5 : 
                           speedKmh > 5000 ? 1.0 : 
                           speedKmh > 2000 ? 0.5 : 0.2;
    
    if (isBoosting || speedKmh > 5000) {
        const shake = shakeIntensity * (speedKmh > 8000 ? 1.5 : 1);
        cameraRef.current.position.x = (Math.random() - 0.5) * shake;
        cameraRef.current.position.y += (Math.random() - 0.5) * shake * 0.5;
        // 高速时增加Z轴轻微震动，增强冲击感
        if (speedKmh > 5000) {
          cameraRef.current.position.z = (Math.random() - 0.5) * shake * 0.3;
        }
    } else {
        cameraRef.current.position.x = 0;
        cameraRef.current.position.z = 0;
    }
  });

  return (
    <group ref={groupRef}>
      <PerspectiveCamera ref={cameraRef} makeDefault position={[0, 0, 0]} near={1} far={20000} />
    </group>
  );
};

interface WorldSceneProps {
  overlayOnly?: boolean; // 只渲染叠加层（云海、粒子），不渲染地形
}

const WorldScene: React.FC<WorldSceneProps> = ({ overlayOnly = false }) => {
  const { flightStateRef } = useFlight();
  const { visualConfig } = useWeather();

  // 调试日志：确认场景渲染模式
  React.useEffect(() => {
    console.log('🌍 WorldScene 渲染:', overlayOnly ? '叠加层模式' : '完整场景模式');
  }, [overlayOnly]);

  return (
    <div className="absolute inset-0">
      <Canvas gl={{ 
        antialias: true, 
        toneMapping: THREE.ACESFilmicToneMapping, 
        toneMappingExposure: visualConfig.colorGrading.brightness * 0.6,
        alpha: overlayOnly // 真实模式下背景透明
      }}>
        
        {!overlayOnly && (
          <>
            {/* Realistic Sky / Atmosphere - 仅模拟模式，使用天气配置 */}
            <Sky 
              distance={450000} 
              sunPosition={[100, 10, 100]}
              inclination={0} 
              azimuth={0.25} 
              turbidity={10} 
              rayleigh={6}
              mieCoefficient={0.008} 
              mieDirectionalG={0.85}
            />
            
            {/* 天气雾效 - 仅模拟模式 */}
            {visualConfig.fog.enabled && (
              <fog 
                attach="fog" 
                args={[
                  visualConfig.fog.color, 
                  visualConfig.fog.near, 
                  visualConfig.fog.far
                ]} 
              />
            )}
            
            {/* 天气光照 */}
            <ambientLight 
              intensity={visualConfig.lighting.ambientIntensity} 
              color={visualConfig.lighting.ambientColor} 
            />
            <directionalLight 
              position={[100, 100, 50]} 
              intensity={visualConfig.lighting.sunIntensity} 
              color={visualConfig.lighting.sunColor} 
              castShadow 
            />
            
            {/* World Objects - 仅模拟模式 */}
            <Terrain flightStateRef={flightStateRef} />
            
            {/* 地平线大气效果 */}
            <HorizonEffect flightStateRef={flightStateRef} />
            
            <Stars radius={8000} depth={50} count={2000} factor={4} saturation={0} fade speed={1} />
            <Environment preset="park" />
          </>
        )}
        
        <CameraRig />
        
        {/* 云海和粒子 - 两种模式都显示 */}
        <Clouds flightStateRef={flightStateRef} />
        <Particles flightStateRef={flightStateRef} />
        
        {/* 灵气点 - 真实模式下显示 */}
        {overlayOnly && <SpiritPoints />}
        
        {/* 天气效果（雨、雪） */}
        <WeatherEffects />
      </Canvas>
    </div>
  );
};

export default WorldScene;