import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Cloud } from '@react-three/drei';
import * as THREE from 'three';
import { FlightState } from '../../types';
import { useWeather } from '../../context/WeatherContext';

// Configuration for a single layer of clouds
interface CloudLayerConfig {
  y: number;         // Altitude of the layer
  bounds: [number, number, number]; // Spread [x, y, z]
  count: number;     // Number of cloud segments
  volume: number;    // Size of each puff
  color: string;
  baseOpacity: number;
  speedMultiplier: number; // How fast it moves relative to player
  minAltitudeVisibility: number; // Only visible if player is above this (0-1)
  maxAltitudeVisibility: number; // Only visible if player is below this (0-1)
  fadeRange: number; // Softness of visibility transition
  seed: number;
}

const CloudLayer = ({ 
  config, 
  flightStateRef 
}: { 
  config: CloudLayerConfig, 
  flightStateRef: React.MutableRefObject<FlightState> 
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const cloudRef = useRef<any>(null);
  const { visualConfig } = useWeather();
  
  // Create two chunks for infinite scrolling
  const CHUNK_SIZE = 8000;

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const { speed, speedKmh, altitude, isGrounded, isBoosting } = flightStateRef.current;

    // 1. MOVEMENT LOGIC
    // Lower clouds move faster (parallax), Higher clouds move slower
    // Ground mode: slight drift. Flight mode: based on real speed (km/h).
    // 应用天气配置的速度倍率
    let moveSpeed = 0;
    if (isGrounded) {
       moveSpeed = 20 * config.speedMultiplier * visualConfig.clouds.speed; 
    } else {
       // 根据真实速度计算云层移动速度
       // 使用对数曲线，让高速时不会过于极端
       const baseSpeed = 50;
       const speedFactor = Math.log10(1 + speedKmh / 100) * 300;
       moveSpeed = (baseSpeed + speedFactor) * config.speedMultiplier * visualConfig.clouds.speed;
       
       // 加速时云层移动更快
       if (isBoosting) {
         moveSpeed *= 1.3;
       }
    }
    
    groupRef.current.position.z += delta * moveSpeed;
    
    // Loop the clouds
    if (groupRef.current.position.z > CHUNK_SIZE / 2) {
        groupRef.current.position.z -= CHUNK_SIZE;
    }

    // 2. OPACITY / DENSITY LOGIC (The "Sea" Effect)
    // Calculate visibility based on current altitude vs layer config
    // 应用天气配置的不透明度和密度
    let targetOpacity = config.baseOpacity * visualConfig.clouds.opacity * visualConfig.clouds.density;
    
    // Fade in if below min altitude
    if (altitude < config.minAltitudeVisibility) {
        const diff = config.minAltitudeVisibility - altitude;
        if (diff > config.fadeRange) targetOpacity = 0;
        else targetOpacity *= (1 - (diff / config.fadeRange));
    }
    
    // Fade out if above max altitude (optional, usually we want to see them from above)
    if (altitude > config.maxAltitudeVisibility) {
        const diff = altitude - config.maxAltitudeVisibility;
        if (diff > config.fadeRange) targetOpacity = 0;
        else targetOpacity *= (1 - (diff / config.fadeRange));
    }

    // Special Logic: "Sea of Clouds"
    // If we are high up (altitude > 0.5), the lower layers become opaque (The Sea)
    // If we are inside them, they should be semi-transparent
    
    // Apply opacity to children (The Cloud puffs)
    // Note: Drei Cloud doesn't expose a single material easily, 
    // but changing the group scale or visibility is a hack. 
    // Better: traverse and update material opacity.
    groupRef.current.traverse((child: any) => {
        if (child.isMesh && child.material) {
            child.material.opacity = THREE.MathUtils.lerp(child.material.opacity, targetOpacity, 0.05);
            child.material.transparent = true;
            child.material.depthWrite = false;
        }
    });
  });

  return (
    <group ref={groupRef} position={[0, config.y, 0]}>
        {/* Chunk 1 */}
        <group position={[0, 0, -CHUNK_SIZE/2]}>
             <Cloud
                seed={config.seed}
                bounds={[config.bounds[0], config.bounds[1], config.bounds[2]]}
                segments={config.count}
                volume={config.volume}
                opacity={config.baseOpacity} // Initial, updated in useFrame
                fade={4000} // Distance fade
                speed={0.1} // Internal turbulence
                color={config.color}
            />
        </group>
        {/* Chunk 2 (Seamless Loop) */}
        <group position={[0, 0, -CHUNK_SIZE * 1.5]}>
             <Cloud
                seed={config.seed + 1}
                bounds={[config.bounds[0], config.bounds[1], config.bounds[2]]}
                segments={config.count}
                volume={config.volume}
                opacity={config.baseOpacity}
                fade={4000}
                speed={0.1}
                color={config.color}
            />
        </group>
    </group>
  );
};

const Clouds: React.FC<{ flightStateRef: React.MutableRefObject<FlightState> }> = ({ flightStateRef }) => {
  return (
    <group>
        {/* 
          LAYER 1: GROUND MIST / LOW CLOUDS 
          - Very fast moving (high speedMultiplier)
          - Low altitude (Y=100)
          - Disappears when you fly high (to clear the view of the Sea below)
          - 最大高度 10000m，此层在 0-500m 可见
        */}
        <CloudLayer 
          flightStateRef={flightStateRef}
          config={{
            y: 100,
            bounds: [4000, 150, 4000],
            count: 30,
            volume: 100,
            color: "#e0f7fa",
            baseOpacity: 0.3,
            speedMultiplier: 1.2,
            minAltitudeVisibility: -1,
            maxAltitudeVisibility: 0.05, // 500m时淡出 (500/10000=0.05)
            fadeRange: 0.03,
            seed: 10
          }} 
        />

        {/* 
          LAYER 2: LOW CLOUD DECK
          - Y = 800 (约800米)
          - 在 500-2000m 可见
        */}
        <CloudLayer 
          flightStateRef={flightStateRef}
          config={{
            y: 800,
            bounds: [5000, 300, 5000],
            count: 40,
            volume: 200,
            color: "#ffffff",
            baseOpacity: 0.6,
            speedMultiplier: 0.9,
            minAltitudeVisibility: 0.03, // 300m开始可见
            maxAltitudeVisibility: 0.2,  // 2000m时淡出
            fadeRange: 0.05,
            seed: 15
          }} 
        />

        {/* 
          LAYER 3: THE CLOUD SEA (MAIN DECK)
          - The "Floor" of the high altitude world.
          - Y = 2000 (约2000米)
          - Huge volume, dense.
          - 在 1000-5000m 可见
        */}
        <CloudLayer 
          flightStateRef={flightStateRef}
          config={{
            y: 2000,
            bounds: [8000, 600, 8000],
            count: 60,
            volume: 400,
            color: "#ffffff",
            baseOpacity: 0.8,
            speedMultiplier: 0.6,
            minAltitudeVisibility: 0.1,  // 1000m开始可见
            maxAltitudeVisibility: 0.5,  // 5000m时淡出
            fadeRange: 0.1,
            seed: 20
          }} 
        />

        {/* 
          LAYER 4: HIGH ALTITUDE CLOUDS
          - Y = 4500 (约4500米)
          - 在 3000-7000m 可见
        */}
        <CloudLayer 
          flightStateRef={flightStateRef}
          config={{
            y: 4500,
            bounds: [10000, 800, 10000],
            count: 40,
            volume: 500,
            color: "#f0f8ff",
            baseOpacity: 0.5,
            speedMultiplier: 0.4,
            minAltitudeVisibility: 0.3,  // 3000m开始可见
            maxAltitudeVisibility: 0.7,  // 7000m时淡出
            fadeRange: 0.15,
            seed: 25
          }} 
        />

        {/* 
          LAYER 5: UPPER ATMOSPHERE (CIRRUS)
          - Very high (Y=7000)
          - Slow moving
          - 在 5000-10000m 可见
        */}
        <CloudLayer 
          flightStateRef={flightStateRef}
          config={{
            y: 7000,
            bounds: [12000, 500, 12000],
            count: 25,
            volume: 600,
            color: "#e8f4ff",
            baseOpacity: 0.4,
            speedMultiplier: 0.25,
            minAltitudeVisibility: 0.5,  // 5000m开始可见
            maxAltitudeVisibility: 2.0,  // 始终可见
            fadeRange: 0.2,
            seed: 30
          }} 
        />
    </group>
  );
};

export default Clouds;