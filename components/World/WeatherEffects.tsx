/**
 * 天气视觉效果组件
 * 根据天气配置渲染雨、雪、雾等效果
 */

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useWeather } from '../../context/WeatherContext';
import { useFlight } from '../../context/FlightContext';

/**
 * 雨效果
 */
const RainEffect: React.FC<{ density: number; speed: number; size: number; color: string; opacity: number }> = ({
  density,
  speed,
  size,
  color,
  opacity,
}) => {
  const { flightStateRef } = useFlight();
  const meshRef = useRef<THREE.Points>(null);
  const materialRef = useRef<THREE.PointsMaterial>(null);

  const [positions, velocities] = useMemo(() => {
    const pos = new Float32Array(density * 3);
    const vel = new Float32Array(density);
    
    for (let i = 0; i < density; i++) {
      // 雨滴分布在相机周围的圆柱体区域
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * 200 + 50; // 50-250米范围
      pos[i * 3] = Math.cos(angle) * radius;
      pos[i * 3 + 1] = Math.random() * 300 - 50; // -50到250米高度
      pos[i * 3 + 2] = Math.sin(angle) * radius;
      vel[i] = 0.8 + Math.random() * 0.4; // 速度变化
    }
    
    return [pos, vel];
  }, [density]);

  useFrame((state, delta) => {
    if (!meshRef.current || !materialRef.current) return;

    const { speedKmh, yaw, heading } = flightStateRef.current;
    const positionsAttr = meshRef.current.geometry.attributes.position as THREE.BufferAttribute;

    // 雨滴下落速度（考虑飞行速度）
    const fallSpeed = speed * delta;
    // 飞行方向影响（斜向雨线）
    const headingRad = ((heading || 0) * Math.PI) / 180;
    const windDriftX = Math.sin(headingRad) * speedKmh * 0.01 * delta;
    const windDriftZ = Math.cos(headingRad) * speedKmh * 0.01 * delta;

    for (let i = 0; i < density; i++) {
      let x = positionsAttr.getX(i);
      let y = positionsAttr.getY(i);
      let z = positionsAttr.getZ(i);

      // 下落
      y -= fallSpeed * velocities[i];
      
      // 风向漂移（与飞行方向一致）
      x += windDriftX;
      z += windDriftZ;

      // 重置到顶部
      if (y < -50) {
        y = 250;
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 200 + 50;
        x = Math.cos(angle) * radius;
        z = Math.sin(angle) * radius;
      }

      positionsAttr.setX(i, x);
      positionsAttr.setY(i, y);
      positionsAttr.setZ(i, z);
    }

    positionsAttr.needsUpdate = true;
    materialRef.current.opacity = opacity;
    materialRef.current.size = size;
  });

  return (
    <points ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        ref={materialRef}
        size={size}
        color={color}
        transparent
        opacity={opacity}
        sizeAttenuation
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
};

/**
 * 雪效果
 */
const SnowEffect: React.FC<{ density: number; speed: number; size: number; opacity: number }> = ({
  density,
  speed,
  size,
  opacity,
}) => {
  const { flightStateRef } = useFlight();
  const meshRef = useRef<THREE.Points>(null);
  const materialRef = useRef<THREE.PointsMaterial>(null);

  const [positions, velocities, phases] = useMemo(() => {
    const pos = new Float32Array(density * 3);
    const vel = new Float32Array(density);
    const phase = new Float32Array(density);
    
    for (let i = 0; i < density; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * 200 + 50;
      pos[i * 3] = Math.cos(angle) * radius;
      pos[i * 3 + 1] = Math.random() * 300 - 50;
      pos[i * 3 + 2] = Math.sin(angle) * radius;
      vel[i] = 0.5 + Math.random() * 0.5; // 雪花下落更慢
      phase[i] = Math.random() * Math.PI * 2; // 飘动相位
    }
    
    return [pos, vel, phase];
  }, [density]);

  useFrame((state, delta) => {
    if (!meshRef.current || !materialRef.current) return;

    const positionsAttr = meshRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const fallSpeed = speed * delta;

    for (let i = 0; i < density; i++) {
      let x = positionsAttr.getX(i);
      let y = positionsAttr.getY(i);
      let z = positionsAttr.getZ(i);

      // 慢速下落
      y -= fallSpeed * velocities[i];
      
      // 飘动效果（正弦波）
      phases[i] += delta * 2;
      x += Math.sin(phases[i]) * 0.3;
      z += Math.cos(phases[i] * 0.7) * 0.3;

      // 重置
      if (y < -50) {
        y = 250;
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 200 + 50;
        x = Math.cos(angle) * radius;
        z = Math.sin(angle) * radius;
      }

      positionsAttr.setX(i, x);
      positionsAttr.setY(i, y);
      positionsAttr.setZ(i, z);
    }

    positionsAttr.needsUpdate = true;
    materialRef.current.opacity = opacity;
    materialRef.current.size = size;
  });

  return (
    <points ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        ref={materialRef}
        size={size}
        color="#ffffff"
        transparent
        opacity={opacity}
        sizeAttenuation
        blending={THREE.NormalBlending}
        depthWrite={false}
      />
    </points>
  );
};

/**
 * 主天气效果组件
 */
const WeatherEffects: React.FC = () => {
  const { visualConfig } = useWeather();
  const { particles } = visualConfig;

  if (!particles.enabled) return null;

  return (
    <group>
      {particles.type === 'rain' && (
        <RainEffect
          density={particles.density}
          speed={particles.speed}
          size={particles.size}
          color={particles.color}
          opacity={particles.opacity}
        />
      )}
      {particles.type === 'snow' && (
        <SnowEffect
          density={particles.density}
          speed={particles.speed}
          size={particles.size}
          opacity={particles.opacity}
        />
      )}
    </group>
  );
};

export default WeatherEffects;

