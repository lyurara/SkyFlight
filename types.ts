import React from 'react';

export interface FlightState {
  speed: number;       // 0.0 to 1.0 (or higher with boost) - normalized speed
  speedKmh: number;    // Actual speed in km/h (0 to 10000)
  altitude: number;    // 0.0 to 1.0 (normalized height)
  yaw: number;         // -1.0 to 1.0 (Banking/Turning intensity for visual effect)
  heading: number;     // -180 to 180 (Accumulated heading in degrees for actual direction)
  isBoosting: boolean; // Turbo mode
  isFlying: boolean;   // Active state
  altitudeLocked: boolean; // True if altitude is fixed
  isGrounded: boolean; // True if walking on ground
  handRatio?: number;  // Debug: Current hand extension ratio
}

// MediaPipe Types (Partial definition for global access)
export interface Landmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export interface PoseResults {
  poseLandmarks: Landmark[];
  poseWorldLandmarks: Landmark[];
  segmentationMask: any;
}

declare global {
  interface Window {
    Pose: any;
    Camera: any;
  }

  // Augment global JSX namespace to support R3F elements
  namespace JSX {
    interface IntrinsicElements {
      mesh: any;
      group: any;
      points: any;
      bufferGeometry: any;
      bufferAttribute: any;
      pointsMaterial: any;
      shaderMaterial: any;
      instancedMesh: any;
      boxGeometry: any;
      fog: any;
      ambientLight: any;
      directionalLight: any;
      primitive: any;
      spotLight: any;
      hemisphereLight: any;
      pointLight: any;
      [elemName: string]: any;
    }
  }
}
