import { Landmark, FlightState } from '../types';

// Smoothing factor for controls
const LERP_FACTOR = 0.1; 
const SPEED_LERP_FACTOR = 0.08; // 速度变化稍微慢一些，更真实

let targetSpeed = 0;
let targetSpeedKmh = 0; // 目标真实速度 (km/h)
let targetAltitude = 0.3;
let targetYaw = 0; // Visual Banking (当前显示的倾斜角度)

// ========== 新增：累积航向系统 ==========
// 累积航向角度（用于地图旋转，-180 到 180 度）
let accumulatedHeading = 0;
// 转向输入的死区阈值（增大以减少误触发）
const STEERING_DEAD_ZONE = 0.25; // 从0.15增加到0.25
// 转向速度（度/秒），当用户转头或倾斜时的转向速率
const STEERING_RATE = 90; // 每秒最多转90度
// 上一帧的时间戳
let lastFrameTime = performance.now();
// 自动归中：当长时间没有转向输入时，逐渐将航向归零
let noSteeringFrames = 0;
const AUTO_CENTER_THRESHOLD = 180; // 3秒（60fps）后开始归中
const AUTO_CENTER_RATE = 15; // 每秒归中15度

// State Debouncing for Arm Lock
let lockStateCounter = 0;
const LOCK_CONFIDENCE_THRESHOLD = 5; 

// Toggle Debounce for Ground/Fly switch
let toggleTimer = 0;
const TOGGLE_COOLDOWN = 60; 
let currentCooldown = 0;

// 速度常量
const MAX_SPEED_KMH = 10000; // 最大速度 10000 km/h
const BASE_CRUISE_SPEED = 20; // 基础巡航速度 km/h（起飞后的最低速度）
const BOOST_SPEED_MULTIPLIER = 3.5; // 加速时的速度倍率
const GROUND_MAX_SPEED = 50; // 地面模式最大速度 km/h

const getDist = (a: Landmark, b: Landmark) => {
  return Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2));
};

export const processLandmarks = (
  landmarks: Landmark[],
  current: FlightState
): Partial<FlightState> => {
  if (!landmarks || landmarks.length < 33) return current;

  // Key Landmarks
  const nose = landmarks[0];
  const leftShoulder = landmarks[11];
  const rightShoulder = landmarks[12];
  const leftWrist = landmarks[15];
  const rightWrist = landmarks[16];
  const leftHip = landmarks[23];
  const rightHip = landmarks[24];

  let isGrounded = current.isGrounded;

  // --- 0. TOGGLE MODE: NAMASTE (Wrists Together) ---
  const shoulderWidth = Math.abs(leftShoulder.x - rightShoulder.x) || 0.1;
  const wristDist = getDist(leftWrist, rightWrist);
  const isHandsTogether = wristDist < (shoulderWidth * 0.8);
  
  if (currentCooldown > 0) {
    currentCooldown--;
  }

  if (isHandsTogether && currentCooldown === 0) {
    toggleTimer++;
    if (toggleTimer > 30) { 
      isGrounded = !isGrounded;
      currentCooldown = TOGGLE_COOLDOWN; 
      toggleTimer = 0;
      targetAltitude = isGrounded ? 0 : 0.3;
    }
  } else {
    toggleTimer = Math.max(0, toggleTimer - 1);
  }

  // --- 1. ALTITUDE LOCK (Right Arm) ---
  const rightArmExtension = Math.abs(rightWrist.x - rightShoulder.x);
  const extensionRatio = rightArmExtension / shoulderWidth;
  
  let newAltitudeLocked = current.altitudeLocked;
  if (!isGrounded) {
    if (extensionRatio > 0.5) { 
      lockStateCounter = Math.min(lockStateCounter + 1, LOCK_CONFIDENCE_THRESHOLD + 2);
    } else if (extensionRatio < 0.4) {
      lockStateCounter = Math.max(lockStateCounter - 1, -(LOCK_CONFIDENCE_THRESHOLD + 2));
    }
    if (lockStateCounter >= LOCK_CONFIDENCE_THRESHOLD) newAltitudeLocked = false; 
    if (lockStateCounter <= -LOCK_CONFIDENCE_THRESHOLD) newAltitudeLocked = true; 
  } else {
    newAltitudeLocked = true; 
  }

  // --- 2. ALTITUDE CONTROL (Right Arm Vertical) ---
  if (isGrounded) {
    targetAltitude = 0;
  } else {
    if (!newAltitudeLocked) {
      const shoulderY = rightShoulder.y;
      const wristY = rightWrist.y;
      const SENSITIVITY = 3.0;
      const rawInput = (shoulderY - wristY) * SENSITIVITY;
      const moveSpeed = 0.02; 
      if (Math.abs(rawInput) > 0.1) {
          targetAltitude += rawInput * moveSpeed;
      }
      targetAltitude = Math.max(0.05, Math.min(1.0, targetAltitude));
    }
  }

  // --- 3. SPEED CONTROL (Wingspan) ---
  const wingspan = Math.abs(leftWrist.x - rightWrist.x);
  const spreadRatio = wingspan / shoulderWidth;
  
  let rawSpeedInput = 0;
  let rawSpeedKmh = 0;
  
  if (spreadRatio > 1.5) { 
      rawSpeedInput = (spreadRatio - 1.5) / 2.0;
  }
  
  if (isGrounded) {
      // 地面模式速度计算
      const leftHandOnHip = getDist(leftWrist, leftHip) < (shoulderWidth * 0.6);
      const rightHandOnHip = getDist(rightWrist, rightHip) < (shoulderWidth * 0.6);
      if (leftHandOnHip && rightHandOnHip) {
        rawSpeedInput = -0.2;
        rawSpeedKmh = -10; // 后退 10 km/h
      } else {
        rawSpeedKmh = rawSpeedInput * GROUND_MAX_SPEED;
      }
  } else {
      // 飞行模式速度计算
      // 基础速度 + 姿态控制的额外速度
      // 根据手臂展开程度计算速度
      const speedFactor = Math.min(rawSpeedInput, 1.0);
      // 非线性速度曲线：低速区域更精细，高速需要更大展开
      const normalizedSpeed = Math.pow(speedFactor, 1.5);
      // 计算实际速度 (20 ~ 3000 km/h)
      // 20 km/h 基础速度 + 最多 2980 km/h 的额外速度
      rawSpeedKmh = BASE_CRUISE_SPEED + normalizedSpeed * 2980;
  }
  
  targetSpeed = targetSpeed + (Math.min(rawSpeedInput, 1.0) - targetSpeed) * LERP_FACTOR;
  targetSpeedKmh = targetSpeedKmh + (rawSpeedKmh - targetSpeedKmh) * SPEED_LERP_FACTOR;

  // --- 4. STEERING (增量累积模式) ---
  // 计算帧时间差
  const now = performance.now();
  const deltaTime = (now - lastFrameTime) / 1000; // 转换为秒
  lastFrameTime = now;
  
  // 计算转向输入强度（-1 到 1）
  let steeringInput = 0;

  // Head Gaze Control (Primary steering method)
  // 转头时：头部偏离身体中线 → 产生转向输入
  // MediaPipe坐标是镜像的（摄像头视图）
  // 用户向左歪头 → nose.x增大（镜像中向右） → 我们希望飞行方向向左转（地图向右转，heading减小）
  // 用户向右歪头 → nose.x减小（镜像中向左） → 我们希望飞行方向向右转（地图向左转，heading增大）
  // 因此：nose.x增大 → headOffset为负 → heading减小 ✓
  const midShoulderX = (leftShoulder.x + rightShoulder.x) / 2;
  const headOffset = -(nose.x - midShoulderX) * 5.0; // 取反以匹配真实方向
  if (Math.abs(headOffset) > STEERING_DEAD_ZONE) {
      // 超过死区才产生转向输入
      steeringInput += headOffset * 1.0;
  }
  
  // Body Lean Control (Secondary steering method)
  // 身体倾斜时：肩膀中心偏离髋部中心 → 产生转向输入
  // 用户身体向左倾斜 → midShoulderX增大 → 飞行方向向左转（与头部控制一致）
  const midHipX = (leftHip.x + rightHip.x) / 2;
  const spineTilt = -(midShoulderX - midHipX) * 3.0; // 取反以匹配头部控制的方向
  if (Math.abs(spineTilt) > STEERING_DEAD_ZONE * 0.5) {
      steeringInput += spineTilt * 0.8;
  }

  // 限制转向输入范围
  steeringInput = Math.max(-1.5, Math.min(1.5, steeringInput));
  
  // ========== 增量累积航向 ==========
  // 当用户转头或倾斜时，持续累积航向角度
  // 头回正后，steeringInput 变为0，航向停止变化但保持当前值
  if (Math.abs(steeringInput) > STEERING_DEAD_ZONE) {
      // 有转向输入时，累积航向角度
      // 转向速率与输入强度成正比
      // 注意：这里取反，因为我们希望：
      // - 头往左歪（steeringInput < 0）→ 地图顺时针转（heading增大）
      // - 头往右歪（steeringInput > 0）→ 地图逆时针转（heading减小）
      const turnRate = -steeringInput * STEERING_RATE * deltaTime;
      accumulatedHeading += turnRate;
      
      // 保持航向在 -180 到 180 度范围内
      if (accumulatedHeading > 180) accumulatedHeading -= 360;
      if (accumulatedHeading < -180) accumulatedHeading += 360;
      
      // 重置无转向帧计数
      noSteeringFrames = 0;
  } else {
      // 头回正时，增加无转向帧计数
      noSteeringFrames++;
      
      // 如果长时间没有转向输入，逐渐将航向归零（自动归中）
      // 这可以防止由于姿态识别误差导致的航向漂移
      if (noSteeringFrames > AUTO_CENTER_THRESHOLD && Math.abs(accumulatedHeading) > 1) {
          const centerRate = AUTO_CENTER_RATE * deltaTime;
          if (accumulatedHeading > 0) {
              accumulatedHeading = Math.max(0, accumulatedHeading - centerRate);
          } else {
              accumulatedHeading = Math.min(0, accumulatedHeading + centerRate);
          }
      }
  }
  
  // 视觉倾斜效果（用于HUD显示和镜头倾斜）
  // 这个值会回到0，但不影响实际航向
  targetYaw = targetYaw + (steeringInput - targetYaw) * LERP_FACTOR;

  // Boost Logic
  const isBoosting = !isGrounded && (leftWrist.y < leftShoulder.y - 0.3);
  if (isBoosting) {
      targetSpeed = 1.0; 
      targetYaw *= 0.3; // Stiffen steering during boost
      // 加速时速度大幅提升，最高可达 10000 km/h
      targetSpeedKmh = Math.min(MAX_SPEED_KMH, targetSpeedKmh * BOOST_SPEED_MULTIPLIER);
  }
  
  // 确保速度不超过最大值
  targetSpeedKmh = Math.max(-20, Math.min(MAX_SPEED_KMH, targetSpeedKmh));
  
  // 计算归一化速度（用于视觉效果）
  const normalizedSpeed = isBoosting ? targetSpeed * 1.5 + 0.5 : targetSpeed;
  const normalizedSpeedKmh = targetSpeedKmh / MAX_SPEED_KMH; // 0-1 范围

  return {
    altitude: targetAltitude,
    speed: normalizedSpeed,
    speedKmh: Math.round(targetSpeedKmh), // 返回整数速度值
    yaw: -targetYaw, // Invert for mirror effect (用于视觉倾斜效果)
    heading: accumulatedHeading, // 累积航向（用于实际移动方向）
    isBoosting,
    altitudeLocked: newAltitudeLocked,
    isGrounded, 
    handRatio: parseFloat(extensionRatio.toFixed(2)) 
  };
};