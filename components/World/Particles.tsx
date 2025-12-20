import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FlightState } from '../../types';

interface ParticlesProps {
  flightStateRef: React.MutableRefObject<FlightState>;
}

const Particles: React.FC<ParticlesProps> = ({ flightStateRef }) => {
  const count = 3000; // 增加粒子数量
  const meshRef = useRef<THREE.Points>(null);
  const materialRef = useRef<THREE.PointsMaterial>(null);
  
  const [positions, speeds] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const spd = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 300; // x - 更大范围
      pos[i * 3 + 1] = (Math.random() - 0.5) * 150; // y
      pos[i * 3 + 2] = (Math.random() - 0.5) * 300; // z
      spd[i] = Math.random() + 0.5;
    }
    return [pos, spd];
  }, []);

  useFrame((state, delta) => {
    if (!meshRef.current || !materialRef.current) return;
    
    const { speedKmh, isBoosting, isGrounded } = flightStateRef.current;
    
    // 根据真实速度计算粒子移动速度
    // 高速时粒子飞速掠过，营造速度感
    const speedFactor = isGrounded 
      ? 10 
      : 15 + (speedKmh / 100); // 速度越快，粒子移动越快
    
    const positionsAttr = meshRef.current.geometry.attributes.position as THREE.BufferAttribute;

    for (let i = 0; i < count; i++) {
      let localZ = positionsAttr.getZ(i);
      
      // 高速时增加粒子速度变化
      const particleSpeed = speedFactor * speeds[i];
      localZ += particleSpeed * delta;
      
      // 高速飞行时，粒子范围更大
      const bound = speedKmh > 2000 ? 150 : 100;
      if (localZ > bound) {
        localZ = -bound;
        // 高速时重新随机化X位置，增加变化感
        if (speedKmh > 3000) {
          positionsAttr.setX(i, (Math.random() - 0.5) * 300);
        }
      }
      
      positionsAttr.setZ(i, localZ);
    }
    positionsAttr.needsUpdate = true;
    
    // 动态调整粒子外观
    // 高速时粒子更亮、更长（通过增大size模拟运动模糊）
    const baseSize = 0.4;
    const speedBonus = Math.min(speedKmh / 5000, 1.5); // 最大1.5倍
    materialRef.current.size = baseSize + speedBonus * 0.8;
    
    // 高速时粒子颜色变化
    if (speedKmh > 5000) {
      // 超高速：橙红色
      materialRef.current.color.setHex(0xff6600);
    } else if (speedKmh > 2000) {
      // 高速：金色
      materialRef.current.color.setHex(0xffd700);
    } else if (isBoosting) {
      // 加速中：青蓝色
      materialRef.current.color.setHex(0x00ffff);
    } else {
      // 正常：天蓝色
      materialRef.current.color.setHex(0x00f3ff);
    }
    
    // 高速时不透明度增加
    materialRef.current.opacity = 0.5 + Math.min(speedKmh / 10000, 0.5);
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
        size={0.4}
        color="#00f3ff"
        transparent
        opacity={0.6}
        sizeAttenuation
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};

export default Particles;