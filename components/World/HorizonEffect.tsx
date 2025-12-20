import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface HorizonEffectProps {
  flightStateRef: React.MutableRefObject<any>;
}

/**
 * 地平线大气效果组件
 * 在视野边缘创建渐变雾化效果，增强高空飞行的真实感
 */
const HorizonEffect: React.FC<HorizonEffectProps> = ({ flightStateRef }) => {
  const horizonRingRef = useRef<THREE.Mesh>(null);
  const atmosphereRef = useRef<THREE.Mesh>(null);

  // 创建地平线环形雾效
  const horizonGeometry = useMemo(() => {
    return new THREE.RingGeometry(8000, 15000, 64);
  }, []);

  const horizonMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.4 },
        uColor: { value: new THREE.Color('#87ceeb') }
      },
      vertexShader: `
        varying vec2 vUv;
        varying float vDistance;
        
        void main() {
          vUv = uv;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vDistance = length(mvPosition.xyz);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uColor;
        varying vec2 vUv;
        varying float vDistance;
        
        void main() {
          // 径向渐变
          float radialGradient = smoothstep(0.0, 1.0, vUv.y);
          
          // 添加微妙的波动效果
          float wave = sin(vUv.x * 20.0 + uTime * 0.5) * 0.1 + 0.9;
          
          // 距离衰减
          float distanceFade = 1.0 - smoothstep(5000.0, 15000.0, vDistance);
          
          float alpha = radialGradient * wave * distanceFade * uOpacity;
          
          gl_FragColor = vec4(uColor, alpha);
        }
      `
    });
  }, []);

  // 创建大气散射球体
  const atmosphereGeometry = useMemo(() => {
    return new THREE.SphereGeometry(18000, 64, 64);
  }, []);

  const atmosphereMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uSunPosition: { value: new THREE.Vector3(100, 10, 100).normalize() }
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;
        
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vPosition = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uSunPosition;
        varying vec3 vNormal;
        varying vec3 vPosition;
        
        void main() {
          // 大气散射效果
          vec3 viewDirection = normalize(vPosition - cameraPosition);
          float atmosphere = pow(0.7 - dot(vNormal, viewDirection), 2.0);
          
          // 太阳方向的散射
          float sunScatter = max(dot(normalize(vPosition), uSunPosition), 0.0);
          sunScatter = pow(sunScatter, 4.0);
          
          // 天空颜色渐变
          vec3 skyColor = mix(
            vec3(0.53, 0.81, 0.92), // 天蓝色
            vec3(0.95, 0.95, 0.98), // 接近白色
            sunScatter
          );
          
          // 地平线雾化
          float horizonFade = smoothstep(-0.2, 0.2, vNormal.y);
          vec3 horizonColor = mix(
            vec3(0.72, 0.84, 0.95), // 地平线雾色
            skyColor,
            horizonFade
          );
          
          float alpha = atmosphere * 0.3;
          
          gl_FragColor = vec4(horizonColor, alpha);
        }
      `
    });
  }, []);

  useFrame((state) => {
    if (!horizonRingRef.current || !atmosphereRef.current) return;

    const { altitude, isGrounded } = flightStateRef.current;

    // 更新shader时间
    if (horizonMaterial.uniforms) {
      horizonMaterial.uniforms.uTime.value = state.clock.elapsedTime;
    }
    if (atmosphereMaterial.uniforms) {
      atmosphereMaterial.uniforms.uTime.value = state.clock.elapsedTime;
    }

    // 根据高度调整地平线环的位置和透明度
    if (!isGrounded) {
      const targetY = altitude * 10000 - 500; // 略低于相机
      horizonRingRef.current.position.y = THREE.MathUtils.lerp(
        horizonRingRef.current.position.y,
        targetY,
        0.05
      );

      // 高度越高，地平线效果越明显
      const targetOpacity = Math.min(altitude * 0.6, 0.5);
      if (horizonMaterial.uniforms) {
        horizonMaterial.uniforms.uOpacity.value = THREE.MathUtils.lerp(
          horizonMaterial.uniforms.uOpacity.value,
          targetOpacity,
          0.05
        );
      }
    } else {
      // 地面时隐藏效果
      if (horizonMaterial.uniforms) {
        horizonMaterial.uniforms.uOpacity.value = THREE.MathUtils.lerp(
          horizonMaterial.uniforms.uOpacity.value,
          0,
          0.05
        );
      }
    }

    // 大气层跟随相机
    atmosphereRef.current.position.copy(state.camera.position);
  });

  return (
    <group>
      {/* 地平线环形雾效 */}
      <mesh
        ref={horizonRingRef}
        geometry={horizonGeometry}
        material={horizonMaterial}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={-1}
      />

      {/* 大气散射球体 */}
      <mesh
        ref={atmosphereRef}
        geometry={atmosphereGeometry}
        material={atmosphereMaterial}
        renderOrder={-2}
      />
    </group>
  );
};

export default HorizonEffect;

