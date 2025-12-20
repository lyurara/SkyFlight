import React, { useEffect, useRef } from 'react';
import { useFlight } from '../../context/FlightContext';

// Standard BlazePose connections for the inner meridians (faint skeleton)
const CONNECTIONS = [
  [11, 12], // Shoulders
  [11, 13], [13, 15], // Left Arm
  [12, 14], [14, 16], // Right Arm
  [11, 23], [12, 24], // Torso sides
  [23, 24], // Hips
];

class Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;

  constructor(x: number, y: number, color: string = '#00f3ff') {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 1.5;
    this.vy = -Math.random() * 2 - 0.5; // Float up
    this.life = 1.0;
    this.maxLife = 0.5 + Math.random() * 0.5;
    this.size = 2 + Math.random() * 4;
    this.color = color;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.life -= 0.05;
    this.size *= 0.95; // Shrink
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.globalAlpha = this.life * 0.5;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1.0;
  }
}

const PoseVisualizer: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { poseLandmarksRef, poseMaskRef, isFlightActive } = useFlight();
  const particlesRef = useRef<Particle[]>([]);

  useEffect(() => {
    if (!isFlightActive || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    
    const width = canvas.width;
    const height = canvas.height;

    let animationFrameId: number;

    const render = () => {
      // 1. Clear
      ctx.clearRect(0, 0, width, height);
      
      const landmarks = poseLandmarksRef.current;
      const mask = poseMaskRef.current;

      // --- MIST / PARTICLES LAYER (Behind) ---
      if (landmarks) {
        // Emit particles from hands (15, 16) and shoulders (11, 12)
        const emitters = [15, 16, 11, 12];
        emitters.forEach(idx => {
            const pt = landmarks[idx];
            if (pt && Math.random() > 0.5) {
                // Scale normalized coords to canvas
                const color = idx === 15 ? '#00f3ff' : (idx === 16 ? '#bc13fe' : '#ffffff');
                particlesRef.current.push(new Particle(pt.x * width, pt.y * height, color));
            }
        });
      }

      // Update and Draw Particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.update();
        if (p.life <= 0) {
            particlesRef.current.splice(i, 1);
        } else {
            p.draw(ctx);
        }
      }

      // --- SILHOUETTE LAYER ---
      if (mask) {
        ctx.save();
        ctx.drawImage(mask, 0, 0, width, height);
        ctx.globalCompositeOperation = 'source-in';
        const gradient = ctx.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, '#ffffff');       // Head glow
        gradient.addColorStop(0.3, '#00f3ff');     // Chest cyan
        gradient.addColorStop(1, '#bc13fe');       // Base purple
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
        ctx.globalCompositeOperation = 'source-over';
        ctx.restore();
      }

      // --- SKELETON & GUIDES LAYER ---
      if (landmarks) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 10;
        
        // 1. Draw Faint Connections
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)'; 
        ctx.lineWidth = 2 * dpr;

        ctx.beginPath();
        CONNECTIONS.forEach(([startIdx, endIdx]) => {
          const start = landmarks[startIdx];
          const end = landmarks[endIdx];
          if (start && end) {
             ctx.moveTo(start.x * width, start.y * height);
             ctx.lineTo(end.x * width, end.y * height);
          }
        });
        ctx.stroke();

        // 2. Draw Left Hand Steering Vectors
        const leftWrist = landmarks[15];
        const leftShoulder = landmarks[11];
        const rightShoulder = landmarks[12];
        const nose = landmarks[0];

        if (leftWrist && leftShoulder && rightShoulder) {
            const shoulderWidth = Math.abs(leftShoulder.x - rightShoulder.x);
            const handRelX = (leftWrist.x - leftShoulder.x) / shoulderWidth;

            // Turn Left Indicator (Hand Out)
            if (handRelX < -0.3) {
                 const startX = leftWrist.x * width;
                 const startY = leftWrist.y * height;
                 
                 ctx.beginPath();
                 ctx.moveTo(startX, startY);
                 ctx.lineTo(startX - 50 * dpr, startY); // Arrow pointing Left (Mirror)
                 ctx.strokeStyle = '#00f3ff';
                 ctx.lineWidth = 4 * dpr;
                 ctx.stroke();
                 
                 ctx.fillStyle = '#00f3ff';
                 ctx.font = `bold ${10 * dpr}px sans-serif`;
                 ctx.fillText("<<<", startX - 60 * dpr, startY + 4 * dpr);
            }
            
            // Turn Right Indicator (Hand Cross Body)
            if (handRelX > 0.1) {
                 const startX = leftWrist.x * width;
                 const startY = leftWrist.y * height;
                 
                 ctx.beginPath();
                 ctx.moveTo(startX, startY);
                 ctx.lineTo(startX + 50 * dpr, startY); // Arrow pointing Right
                 ctx.strokeStyle = '#00f3ff';
                 ctx.lineWidth = 4 * dpr;
                 ctx.stroke();
                 
                 ctx.fillStyle = '#00f3ff';
                 ctx.fillText(">>>", startX + 20 * dpr, startY + 4 * dpr);
            }
        }

        // 3. Draw Gaze Line
        if (nose && leftShoulder && rightShoulder) {
             const midShoulderX = (leftShoulder.x + rightShoulder.x) / 2;
             const gaze = (nose.x - midShoulderX);
             
             if (Math.abs(gaze) > 0.05) {
                 ctx.beginPath();
                 ctx.moveTo(nose.x * width, nose.y * height);
                 ctx.lineTo((nose.x + gaze * 2) * width, (nose.y - 0.1) * height);
                 ctx.strokeStyle = 'rgba(255, 255, 0, 0.5)';
                 ctx.setLineDash([2, 2]);
                 ctx.stroke();
                 ctx.setLineDash([]);
             }
        }
        
        ctx.restore();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [isFlightActive, poseLandmarksRef, poseMaskRef]);

  if (!isFlightActive) return null;

  return (
    <div className="relative w-full h-full">
      {/* Background ambience */}
      <div className="absolute inset-0 bg-sky-cyan/5 rounded-full blur-xl animate-pulse" />
      <canvas 
        ref={canvasRef} 
        className="w-full h-full relative z-10"
        style={{ transform: 'scaleX(-1)', filter: 'drop-shadow(0 0 10px rgba(0,243,255,0.3))' }} 
      />
    </div>
  );
};

export default PoseVisualizer;