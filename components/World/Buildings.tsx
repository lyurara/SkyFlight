import React, { useRef, useMemo, useEffect, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FlightState } from '../../types';

interface BuildingsProps {
  flightStateRef: React.MutableRefObject<FlightState>;
}

const BuildingShaderMaterial = {
  uniforms: {
    uTime: { value: 0 },
    uOffset: { value: 0 }, // Revert to float for Z-offset
    uFogColor: { value: new THREE.Color('#050505') },
    uFogNear: { value: 100.0 },
    uFogFar: { value: 1500.0 },
  },
  vertexShader: `
    attribute vec3 aInstancePosition;
    attribute vec3 aInstanceScale;
    
    varying vec2 vUv;
    varying float vHeight;
    varying float vDistance;

    uniform float uOffset;

    void main() {
      vUv = uv;
      
      vec3 transformed = position * aInstanceScale;
      vec3 worldPos = transformed + aInstancePosition;
      
      // Infinite Grid Logic (Linear Z)
      float chunkLength = 4000.0; 
      float z = worldPos.z + uOffset;
      z = mod(z + 2000.0, chunkLength) - 2000.0;
      worldPos.z = z;

      vHeight = aInstanceScale.y;

      vec4 mvPosition = modelViewMatrix * vec4(worldPos, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      
      vDistance = length(mvPosition.xyz);
    }
  `,
  fragmentShader: `
    varying vec2 vUv;
    varying float vHeight;
    varying float vDistance;

    uniform vec3 uFogColor;
    uniform float uFogNear;
    uniform float uFogFar;

    void main() {
      vec3 color = vec3(0.05, 0.05, 0.08);

      float windowsX = step(0.4, fract(vUv.x * 4.0)); 
      float windowsY = step(0.4, fract(vUv.y * vHeight * 0.2)); 
      
      float windowLight = windowsX * windowsY;
      
      float noise = fract(sin(dot(vUv * 100.0, vec2(12.9898, 78.233))) * 43758.5453);
      if (noise > 0.7) windowLight = 0.0;

      vec3 emissionColor = mix(vec3(0.0, 0.8, 1.0), vec3(1.0, 0.6, 0.2), noise);
      
      color += emissionColor * windowLight * 2.0;

      if (vUv.y > 0.98) color = vec3(0.1, 0.1, 0.1);

      float fogFactor = smoothstep(uFogNear, uFogFar, vDistance);
      gl_FragColor = vec4(mix(color, uFogColor, fogFactor), 1.0);
    }
  `
};

const Buildings: React.FC<BuildingsProps> = ({ flightStateRef }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const geometryRef = useRef<THREE.BoxGeometry>(null);
  const count = 1500;

  const { positions, scales } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const scl = new Float32Array(count * 3);
    
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 2000; 
      pos[i * 3 + 1] = 0; 
      pos[i * 3 + 2] = (Math.random() - 0.5) * 4000; 

      scl[i * 3] = 10 + Math.random() * 20; 
      scl[i * 3 + 1] = 20 + Math.random() * 150; 
      scl[i * 3 + 2] = 10 + Math.random() * 20; 
    }
    return { positions: pos, scales: scl };
  }, []);

  useEffect(() => {
    if (meshRef.current) {
        meshRef.current.geometry.setAttribute(
            'aInstancePosition', 
            new THREE.InstancedBufferAttribute(positions, 3)
        );
        meshRef.current.geometry.setAttribute(
            'aInstanceScale', 
            new THREE.InstancedBufferAttribute(scales, 3)
        );
    }
  }, [positions, scales]);

  useLayoutEffect(() => {
    if (geometryRef.current) {
      geometryRef.current.translate(0, 0.5, 0);
    }
  }, []);

  useFrame((state, delta) => {
    if (materialRef.current) {
      const { speed } = flightStateRef.current;
      
      const moveSpeed = speed * 1000 + 100;
      materialRef.current.uniforms.uOffset.value -= moveSpeed * delta;
      
      materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <boxGeometry ref={geometryRef} args={[1, 1, 1]} />
      <shaderMaterial
        ref={materialRef}
        attach="material"
        args={[BuildingShaderMaterial]}
        transparent={false}
      />
    </instancedMesh>
  );
};

export default Buildings;