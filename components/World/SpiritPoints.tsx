/**
 * 灵气点3D渲染组件
 * 在Three.js场景中渲染灵气点的视觉效果
 */

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSpiritPoint } from '../../context/SpiritPointContext';
import { SpiritPoint } from '../../types/spiritPoint';

// 单个灵气点组件
const SpiritPointMesh: React.FC<{ point: SpiritPoint; userPosition: [number, number] }> = ({ point, userPosition }) => {
  const groupRef = useRef<THREE.Group>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  
  // 计算3D世界位置（简化映射）
  // 将经纬度差值转换为Three.js坐标
  const [userLng, userLat] = userPosition;
  const [pointLng, pointLat] = point.location;
  
  const position = useMemo(() => {
    // 经纬度差值（度）
    const deltaLng = pointLng - userLng;
    const deltaLat = pointLat - userLat;
    
    // 转换为Three.js坐标（缩小比例以便在视野内）
    // 1度约100km，缩小到合理的Three.js尺度
    const scale = 100; // 缩放因子，让5km的距离在Three.js中显示为500单位
    const x = deltaLng * 111000 * Math.cos(userLat * Math.PI / 180) / scale; // 考虑纬度修正
    const z = -deltaLat * 111000 / scale; // Z轴反向（Three.js坐标系）
    
    // 高度：相对于相机的高度
    // 让灵气点在相机前方可见的高度范围内
    const y = 50 + point.altitude * 200; // 50-250的高度范围
    
    console.log(`  灵气点 ${point.name} 位置计算:`, {
      delta: { lng: deltaLng, lat: deltaLat },
      distance: point.distance,
      position: { x: x.toFixed(1), y: y.toFixed(1), z: z.toFixed(1) }
    });
    
    return [x, y, z] as [number, number, number];
  }, [pointLng, pointLat, userLng, userLat, point.altitude, point.name, point.distance]);
  
  // 根据状态确定视觉参数
  const visualParams = useMemo(() => {
    switch (point.state) {
      case 'active':
        return {
          glowScale: 2.5,
          glowOpacity: 0.6,
          particleCount: 200,
          particleSpeed: 1.5,
          color: new THREE.Color(0x4fc3f7), // 亮蓝色
        };
      case 'triggered':
        return {
          glowScale: 4.0,
          glowOpacity: 0.9,
          particleCount: 500,
          particleSpeed: 3.0,
          color: new THREE.Color(0xffd700), // 金色
        };
      default: // idle
        return {
          glowScale: 1.5,
          glowOpacity: 0.3,
          particleCount: 50,
          particleSpeed: 0.5,
          color: new THREE.Color(0x81d4fa), // 淡蓝色
        };
    }
  }, [point.state]);
  
  // 粒子系统
  const particleGeometry = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(visualParams.particleCount * 3);
    
    for (let i = 0; i < visualParams.particleCount; i++) {
      // 在球形区域内随机分布
      const radius = 5 + Math.random() * 10;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geometry;
  }, [visualParams.particleCount]);
  
  // 动画
  useFrame((state) => {
    if (!groupRef.current) return;
    
    const time = state.clock.elapsedTime;
    
    // 上下浮动（sin曲线）
    const floatOffset = Math.sin(time * 0.5) * 2;
    groupRef.current.position.y = position[1] + floatOffset;
    
    // 光晕脉动
    if (glowRef.current) {
      const pulse = 0.8 + Math.sin(time * 2) * 0.2;
      glowRef.current.scale.setScalar(visualParams.glowScale * pulse);
    }
    
    // 粒子旋转
    if (particlesRef.current) {
      particlesRef.current.rotation.y = time * visualParams.particleSpeed * 0.2;
      particlesRef.current.rotation.x = Math.sin(time * 0.3) * 0.2;
    }
    
    // Triggered状态的爆发效果
    if (point.state === 'triggered' && point.triggeredAt) {
      const elapsed = Date.now() - point.triggeredAt;
      const progress = Math.min(elapsed / 1000, 1); // 1秒爆发
      
      if (glowRef.current) {
        const scale = visualParams.glowScale * (1 + progress * 2);
        glowRef.current.scale.setScalar(scale);
        
        // 淡出
        const material = glowRef.current.material as THREE.MeshBasicMaterial;
        material.opacity = visualParams.glowOpacity * (1 - progress);
      }
    }
  });
  
  return (
    <group ref={groupRef} position={position}>
      {/* 核心光点 - 增大尺寸以便看到 */}
      <mesh>
        <sphereGeometry args={[20, 16, 16]} />
        <meshBasicMaterial color={visualParams.color} transparent opacity={0.9} />
      </mesh>
      
      {/* 光晕 - 增大尺寸 */}
      <mesh ref={glowRef}>
        <sphereGeometry args={[40, 16, 16]} />
        <meshBasicMaterial
          color={visualParams.color}
          transparent
          opacity={visualParams.glowOpacity}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      
      {/* 粒子环绕 - 增大尺寸和数量 */}
      <points ref={particlesRef} geometry={particleGeometry}>
        <pointsMaterial
          size={3}
          color={visualParams.color}
          transparent
          opacity={0.8}
          blending={THREE.AdditiveBlending}
          sizeAttenuation={false}
        />
      </points>
    </group>
  );
};

// 主组件
const SpiritPoints: React.FC = () => {
  const { spiritPoints, isEnabled, checkDistance, userLocation } = useSpiritPoint();
  
  // 每帧检查距离
  useFrame(() => {
    if (!isEnabled || spiritPoints.length === 0) return;
    
    checkDistance(userLocation.lng, userLocation.lat);
  });
  
  if (!isEnabled || spiritPoints.length === 0) {
    return null;
  }
  
  // 用户位置作为数组传递
  const userPosition: [number, number] = [userLocation.lng, userLocation.lat];
  
  console.log('🎨 渲染灵气点:', spiritPoints.length, '个，用户位置:', userPosition);
  
  return (
    <group>
      {spiritPoints.map(point => {
        console.log('  - 灵气点:', point.name, '位置:', point.location, '状态:', point.state);
        return (
          <SpiritPointMesh
            key={point.id}
            point={point}
            userPosition={userPosition}
          />
        );
      })}
    </group>
  );
};

export default SpiritPoints;

