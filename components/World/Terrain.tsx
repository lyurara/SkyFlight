import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FlightState } from '../../types';

const TerrainShader = {
  uniforms: {
    uTime: { value: 0 },
    uOffset: { value: new THREE.Vector2(0, 0) },
    uFogColor: { value: new THREE.Color('#aaccff') },
    uFogNear: { value: 100.0 },
    uFogFar: { value: 4000.0 },
    uSunPosition: { value: new THREE.Vector3(100, 200, 100) },
    uWaterLevel: { value: -18.0 }
  },
  vertexShader: `
    varying vec2 vUv;
    varying float vElevation;
    varying float vMoisture;
    varying vec3 vWorldPosition;
    varying vec3 vViewPosition;
    varying float vRiverMask;

    uniform vec2 uOffset;
    uniform float uTime;

    // --- Noise Functions ---
    vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }
    float snoise(vec2 v){
      const vec4 C = vec4(0.211324865405187, 0.366025403784439,
               -0.577350269189626, 0.024390243902439);
      vec2 i  = floor(v + dot(v, C.yy) );
      vec2 x0 = v -   i + dot(i, C.xx);
      vec2 i1;
      i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      vec4 x12 = x0.xyxy + C.xxzz;
      x12.xy -= i1;
      i = mod(i, 289.0);
      vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
      + i.x + vec3(0.0, i1.x, 1.0 ));
      vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
      m = m*m ;
      m = m*m ;
      vec3 x = 2.0 * fract(p * C.www) - 1.0;
      vec3 h = abs(x) - 0.5;
      vec3 ox = floor(x + 0.5);
      vec3 a0 = x - ox;
      m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
      vec3 g;
      g.x  = a0.x  * x0.x  + h.x  * x0.y;
      g.yz = a0.yz * x12.xz + h.yz * x12.yw;
      return 130.0 * dot(m, g);
    }

    float fbm(vec2 x, int octaves) {
        float v = 0.0;
        float a = 0.5;
        vec2 shift = vec2(100.0);
        mat2 rot = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.50));
        for (int i = 0; i < 8; ++i) {
            if(i >= octaves) break;
            v += a * snoise(x);
            x = rot * x * 2.0 + shift;
            a *= 0.5;
        }
        return v;
    }

    void main() {
      vUv = uv;
      
      // Linear scrolling along Y (which is Z in world space)
      vec2 pos = (uv * 3.5) + vec2(0.0, uOffset.y); 

      // 1. Large Scale Terrain (Mountains/Continents)
      float elevation = fbm(pos, 6); 
      
      // 2. Moisture Map (Biomes)
      float moisture = fbm(pos * 0.4 + vec2(42.0, 10.0), 4);
      moisture = (moisture + 1.0) * 0.5; // 0..1

      // 3. River Carving
      float riverNoise = snoise(pos * 0.6 + vec2(5.0, 0.0));
      riverNoise = 1.0 - abs(riverNoise);
      riverNoise = pow(max(0.0, riverNoise), 8.0); 
      vRiverMask = riverNoise;

      // 4. Terrain Shaping
      float height = elevation;
      height = pow(abs(height), 1.2) * sign(height);
      height *= 600.0; 

      float flattening = smoothstep(-100.0, 200.0, height);
      height -= riverNoise * 200.0;

      if (moisture > 0.55 && height > 20.0 && height < 400.0) {
          float canopy = snoise(pos * 20.0); 
          height += canopy * 15.0;
      }

      if (height < -20.0) {
          float wave = sin(pos.x * 30.0 + uTime * 2.0) * cos(pos.y * 30.0 + uTime * 1.5) * 1.5;
          height = -20.0 + wave;
      }

      vElevation = height;
      vMoisture = moisture;

      vec3 newPosition = position + normal * height;
      vec4 worldPosition = modelMatrix * vec4(newPosition, 1.0);
      vWorldPosition = worldPosition.xyz;
      
      vec4 mvPosition = viewMatrix * worldPosition;
      vViewPosition = -mvPosition.xyz;
      
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: `
    varying vec2 vUv;
    varying float vElevation;
    varying float vMoisture;
    varying vec3 vWorldPosition;
    varying vec3 vViewPosition;
    varying float vRiverMask;

    uniform vec3 uFogColor;
    uniform float uFogNear;
    uniform float uFogFar;
    uniform vec3 uSunPosition;
    uniform float uTime;

    // --- Noise Functions ---
    vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }
    float snoise(vec2 v){
      const vec4 C = vec4(0.211324865405187, 0.366025403784439,
               -0.577350269189626, 0.024390243902439);
      vec2 i  = floor(v + dot(v, C.yy) );
      vec2 x0 = v -   i + dot(i, C.xx);
      vec2 i1;
      i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      vec4 x12 = x0.xyxy + C.xxzz;
      x12.xy -= i1;
      i = mod(i, 289.0);
      vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
      + i.x + vec3(0.0, i1.x, 1.0 ));
      vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
      m = m*m ;
      m = m*m ;
      vec3 x = 2.0 * fract(p * C.www) - 1.0;
      vec3 h = abs(x) - 0.5;
      vec3 ox = floor(x + 0.5);
      vec3 a0 = x - ox;
      m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
      vec3 g;
      g.x  = a0.x  * x0.x  + h.x  * x0.y;
      g.yz = a0.yz * x12.xz + h.yz * x12.yw;
      return 130.0 * dot(m, g);
    }
    
    float fbm(vec2 x, int octaves) {
        float v = 0.0;
        float a = 0.5;
        vec2 shift = vec2(100.0);
        mat2 rot = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.50));
        for (int i = 0; i < 6; ++i) {
            if(i >= octaves) break;
            v += a * snoise(x);
            x = rot * x * 2.0 + shift;
            a *= 0.5;
        }
        return v;
    }

    void main() {
      // 1. Enhanced Normal Calculation
      vec3 dx = dFdx(vWorldPosition);
      vec3 dy = dFdy(vWorldPosition);
      vec3 geomNormal = normalize(cross(dx, dy));
      
      float detailNoise = snoise(vWorldPosition.xz * 0.15);
      vec3 detailNormalOffset = vec3(detailNoise * 0.1, 0.0, detailNoise * 0.1);
      
      float slope = 1.0 - geomNormal.y; 

      vec3 cWaterDeep = vec3(0.02, 0.05, 0.15);
      vec3 cWaterShallow = vec3(0.0, 0.25, 0.35);
      vec3 cSand = vec3(0.76, 0.70, 0.55);
      vec3 cGrassLush = vec3(0.15, 0.35, 0.10);
      vec3 cGrassDry = vec3(0.30, 0.35, 0.15);
      vec3 cForest = vec3(0.03, 0.15, 0.03); 
      vec3 cRock = vec3(0.35, 0.33, 0.30); 
      vec3 cRockDark = vec3(0.20, 0.18, 0.15);
      vec3 cSnow = vec3(0.95, 0.95, 0.98);
      vec3 cVillage = vec3(0.35, 0.25, 0.20);

      vec3 albedo = cGrassLush;
      float roughness = 1.0;

      bool isWater = false;

      if (vElevation < -18.0) {
          isWater = true;
          float depth = clamp((-18.0 - vElevation) / 50.0, 0.0, 1.0);
          albedo = mix(cWaterShallow, cWaterDeep, depth);
          
          float wave1 = snoise(vWorldPosition.xz * 0.1 + uTime * 0.5);
          float wave2 = snoise(vWorldPosition.xz * 0.2 - uTime * 0.3);
          geomNormal = normalize(vec3(wave1 * 0.1, 1.0, wave2 * 0.1));
          roughness = 0.2;
      } 
      else {
          if (vRiverMask > 0.5 && vElevation < 30.0) {
             albedo = mix(albedo, vec3(0.2, 0.15, 0.1), 0.5); 
          }
          
          if (vElevation < -5.0) {
              albedo = cSand;
              if (vElevation < -12.0) roughness = 0.4;
          }
          else {
              albedo = mix(cGrassDry, cGrassLush, smoothstep(0.3, 0.7, vMoisture));
              
              if (vMoisture > 0.6 && vElevation < 350.0) {
                  float canopyVar = smoothstep(0.4, 0.6, snoise(vWorldPosition.xz * 0.05));
                  albedo = mix(cForest, albedo, 0.3); 
                  albedo = mix(albedo, vec3(0.1, 0.3, 0.1), canopyVar * 0.5); 
                  geomNormal = normalize(geomNormal + detailNormalOffset * 2.0);
              }

              if (slope < 0.15 && vElevation < 100.0 && vMoisture < 0.55 && vMoisture > 0.2) {
                   float gridScale = 0.025;
                   vec2 gridPos = vWorldPosition.xz * gridScale;
                   float gridLine = min(fract(gridPos.x), fract(gridPos.y));
                   float isField = step(0.05, gridLine); 
                   
                   float fieldId = floor(gridPos.x) + floor(gridPos.y);
                   float fieldType = fract(sin(fieldId)*43758.54);
                   
                   vec3 fieldColor = mix(cGrassDry, cGrassLush, fieldType);
                   if (fieldType > 0.8) fieldColor = vec3(0.5, 0.4, 0.2); 
                   
                   if (isField > 0.5) {
                       albedo = fieldColor;
                       
                       float houseNoise = snoise(vWorldPosition.xz * 0.15);
                       if (houseNoise > 0.7 && fieldType > 0.4) {
                           albedo = vec3(0.8, 0.75, 0.7); 
                           if (houseNoise > 0.85) albedo = vec3(0.3, 0.25, 0.25);
                           float blink = sin(uTime * 3.0 + fieldId) * 0.5 + 0.5;
                           if (houseNoise > 0.92) albedo += vec3(1.0, 0.6, 0.1) * 2.0 * blink;
                       }
                   } else {
                       albedo = cVillage; 
                   }
              }

              if (slope > 0.5) {
                  float strata = snoise(vec2(vWorldPosition.y * 0.05, vWorldPosition.x * 0.01));
                  vec3 rockColor = mix(cRock, cRockDark, smoothstep(-0.5, 0.5, strata));
                  float rockBlend = smoothstep(0.5, 0.7, slope);
                  albedo = mix(albedo, rockColor, rockBlend);
              }

              if (vElevation > 350.0) {
                  float snowLine = 350.0 + (snoise(vWorldPosition.xz * 0.01) * 50.0);
                  float snowFactor = smoothstep(snowLine, snowLine + 50.0, vElevation);
                  snowFactor *= smoothstep(0.7, 0.5, slope);
                  albedo = mix(albedo, cSnow, snowFactor);
                  if (snowFactor > 0.5) roughness = 0.8;
              }
          }
      }

      vec2 cloudUV = vWorldPosition.xz * 0.0003 + vec2(uTime * 0.015, uTime * 0.01);
      float cloudShadow = fbm(cloudUV, 3);
      cloudShadow = smoothstep(0.3, 0.7, cloudShadow);
      albedo *= (1.0 - cloudShadow * 0.4);

      vec3 sunDir = normalize(uSunPosition);
      float diff = max(dot(geomNormal, sunDir), 0.0);
      vec3 ambient = vec3(0.1, 0.15, 0.25) * 0.8;
      
      float spec = 0.0;
      if (diff > 0.0) {
          vec3 viewDir = normalize(vViewPosition);
          vec3 halfDir = normalize(sunDir + viewDir);
          spec = pow(max(dot(geomNormal, halfDir), 0.0), 32.0);
      }
      if (isWater) {
         spec *= 2.0;
         diff *= 1.2; 
      } else {
         spec *= 0.1; 
      }
      
      vec3 lighting = ambient + (vec3(1.0, 0.95, 0.8) * diff) + (vec3(1.0, 1.0, 1.0) * spec);
      vec3 finalColor = albedo * lighting;
      
      float dist = length(vViewPosition);
      float fogFactor = smoothstep(uFogNear, uFogFar, dist);
      
      gl_FragColor = vec4(mix(finalColor, uFogColor, fogFactor), 1.0);
    }
  `,
  side: THREE.FrontSide, 
};

interface TerrainProps {
  flightStateRef: React.MutableRefObject<FlightState>;
}

const Terrain: React.FC<TerrainProps> = ({ flightStateRef }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => new THREE.PlaneGeometry(6000, 6000, 400, 400), []);

  useFrame((state, delta) => {
    if (materialRef.current) {
      const { speed, speedKmh, isGrounded, isBoosting } = flightStateRef.current;
      
      // MOVEMENT LOGIC: Linear Z-Axis Scroll
      // 根据真实速度(km/h)计算地面滚动速度
      // 速度越快，地面移动越快，模拟真实飞行视觉
      let moveSpeed = 0;
      
      if (isGrounded) {
         // 地面模式：基于速度的简单移动
         moveSpeed = speed * 2; 
      } else {
         // 飞行模式：根据真实速度计算
         // 将 km/h 转换为视觉滚动速度
         // 基础速度 + 根据真实速度的非线性增长
         const baseSpeed = 0.3;
         const speedFactor = speedKmh / 1000; // 0-10 范围
         
         // 使用对数曲线让低速时变化明显，高速时不会过于极端
         const visualSpeed = baseSpeed + Math.pow(speedFactor, 0.8) * 2.5;
         moveSpeed = visualSpeed;
         
         // 加速时额外增加速度感
         if (isBoosting) {
           moveSpeed *= 1.5;
         }
      }
      
      // Update uniform to scroll texture
      // Note: uOffset moves the *sampling window*. To move "North" (up texture), we increase Y.
      materialRef.current.uniforms.uOffset.value.y += moveSpeed * delta * 0.2;
      materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -20, 0]} geometry={geometry}>
      <shaderMaterial
        ref={materialRef}
        attach="material"
        args={[TerrainShader]}
        wireframe={false}
      />
    </mesh>
  );
};

export default Terrain;