import React, { useEffect, useState } from 'react';
import { useFlight } from '../../context/FlightContext';
import { Activity, Gauge, Navigation2, Zap, Hand, Lock, Unlock, Footprints, Plane, ArrowDown, BookOpen } from 'lucide-react';
import clsx from 'clsx';
import PoseVisualizer from './PoseVisualizer';

// 格式化速度显示
const formatSpeed = (speedKmh: number): string => {
  if (speedKmh >= 1000) {
    return `${(speedKmh / 1000).toFixed(1)}k`;
  }
  return `${Math.round(speedKmh)}`;
};

// 获取速度等级颜色
const getSpeedTierColor = (speedKmh: number): string => {
  if (speedKmh >= 8000) return 'text-red-400'; // 极速
  if (speedKmh >= 5000) return 'text-orange-400'; // 超高速
  if (speedKmh >= 2000) return 'text-yellow-400'; // 高速
  if (speedKmh >= 500) return 'text-sky-gold'; // 中速
  return 'text-white'; // 低速
};

const ProgressBar: React.FC<{ value: number; color?: string; label: string; isLocked?: boolean; isNegative?: boolean; speedKmh?: number }> = ({ value, color = "bg-sky-cyan", label, isLocked, isNegative, speedKmh }) => (
  <div className="flex flex-col w-full gap-1">
    <div className="flex justify-between text-xs text-white/70 font-mono uppercase">
      <span>{label}</span>
      <span className={speedKmh !== undefined ? getSpeedTierColor(speedKmh) : ''}>
        {isNegative ? '倒退' : (speedKmh !== undefined ? `${formatSpeed(speedKmh)} km/h` : `${Math.round(value * 100)}%`)}
      </span>
    </div>
    <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden backdrop-blur-sm relative flex items-center">
       {/* Locked Overlay Pattern */}
       {isLocked && <div className="absolute inset-0 z-10 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjZmZmIiBmaWxsLW9wYWNpdHk9IjAuMSIvPgo8cGF0aCBkPSJNLTFIMkw1IDVIMlptNiAwSDVMOCA1SDVaIiBmaWxsPSIjMDAwIiBmaWxsLW9wYWNpdHk9IjAuMSIvPjwvc3ZnPg==')] opacity-50" />}
      
      {isNegative ? (
         // Negative Bar (Right to Left / Red)
         <div 
            className="h-full bg-red-500/80 shadow-[0_0_10px_rgba(239,68,68,0.5)] transition-all duration-200 ease-out absolute right-0"
            style={{ width: '100%' }}
         />
      ) : (
         // Positive Bar
         <div 
            className={clsx("h-full transition-all duration-200 ease-out rounded-full shadow-[0_0_10px_currentColor]", isLocked ? "bg-red-500" : color)} 
            style={{ 
              width: `${Math.min(100, Math.max(0, value * 100))}%`, 
              color: isLocked ? '#ef4444' : (color === 'bg-sky-cyan' ? '#00f3ff' : (color === 'bg-sky-purple' ? '#bc13fe' : '#ffd700'))
            }}
         />
      )}
    </div>
  </div>
);

const Compass: React.FC<{ yaw: number }> = ({ yaw }) => {
  // Convert yaw input (-1.5 to 1.5) to a visual degree angle
  // Assuming positive Yaw is Left banking (0 to 90 degrees)
  const angle = Math.round(yaw * 60); 

  return (
    <div className="absolute top-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 z-20 pointer-events-none select-none">
       {/* Rotating Arrow */}
       <div 
          className="relative transition-transform duration-150 ease-out will-change-transform"
          style={{ transform: `rotate(${-angle}deg)` }}
       >
          <Navigation2 
            size={48} 
            className="text-sky-cyan filter drop-shadow-[0_0_12px_rgba(0,243,255,0.6)]" 
            fill="rgba(0, 243, 255, 0.15)"
            strokeWidth={1.5}
          />
       </div>
       
       {/* Angle Text */}
       <div className="flex items-center gap-2 px-3 py-1 bg-black/40 backdrop-blur-md border border-white/10 rounded-full">
         <span className={clsx("font-mono font-bold text-lg w-10 text-center", Math.abs(angle) > 5 ? "text-sky-gold" : "text-white")}>
           {Math.abs(angle)}°
         </span>
         <span className="text-[9px] text-white/50 font-tech uppercase tracking-widest">
           {angle > 5 ? 'L-TURN' : (angle < -5 ? 'R-TURN' : 'AHEAD')}
         </span>
       </div>
    </div>
  );
};

const HUD: React.FC = () => {
  const { flightStateRef, isFlightActive, setGuideOpen } = useFlight();
  const [hudState, setHudState] = useState({ speed: 0, speedKmh: 0, altitude: 0, yaw: 0, isBoosting: false, altitudeLocked: false, isGrounded: false, handRatio: 0 });

  useEffect(() => {
    let frameId: number;
    const update = () => {
      if (flightStateRef.current) {
        setHudState({ 
          ...flightStateRef.current, 
          handRatio: flightStateRef.current.handRatio || 0,
          speedKmh: flightStateRef.current.speedKmh || 0
        });
      }
      frameId = requestAnimationFrame(update);
    };
    if (isFlightActive) {
      update();
    }
    return () => cancelAnimationFrame(frameId);
  }, [isFlightActive, flightStateRef]);

  if (!isFlightActive) return null;

  return (
    <div className="absolute inset-0 pointer-events-none select-none p-6 flex flex-col justify-between z-10">
      
      {/* 1. Simplified Compass (Arrow) */}
      <Compass yaw={hudState.yaw} />

      {/* 2. Top Bar: Navigation & Speed */}
      <div className="flex justify-between items-start z-10">
        <div className="flex gap-4">
          <div className={clsx("border backdrop-blur-md p-4 rounded-xl flex flex-col gap-2 w-64 transition-colors duration-300", 
             hudState.isGrounded ? "bg-emerald-950/40 border-emerald-500/30" : 
             (hudState.altitudeLocked ? "bg-red-950/40 border-red-500/30" : "bg-glass-black border-white/10")
          )}>
             <div className="flex items-center justify-between mb-1">
               <div className="flex items-center gap-2">
                 {hudState.isGrounded ? (
                    <>
                      <Footprints size={18} className="text-emerald-400" />
                      <span className="font-bold text-sm tracking-wider text-emerald-400">地面模式</span>
                    </>
                 ) : (
                    <>
                      <Activity size={18} className={hudState.altitudeLocked ? "text-red-400" : "text-sky-purple"} />
                      <span className={clsx("font-bold text-sm tracking-wider", hudState.altitudeLocked ? "text-red-400" : "text-sky-cyan")}>飞行高度</span>
                    </>
                 )}
               </div>
               
               {/* Ground/Fly Toggle Indicator */}
               {hudState.isGrounded ? (
                 <Plane size={14} className="text-emerald-400 animate-pulse" />
               ) : (
                 hudState.altitudeLocked ? <Lock size={14} className="text-red-400 animate-pulse" /> : <Unlock size={14} className="text-white/30" />
               )}
             </div>
             
             {hudState.isGrounded ? (
                 <div className="text-xs text-emerald-200/70 font-mono py-2 space-y-1">
                    <div className="flex justify-between"><span>双手张开:</span> <span className="text-white">奔跑</span></div>
                    <div className="flex justify-between"><span>双手自然下垂:</span> <span className="text-white">静止</span></div>
                    <div className="flex justify-between"><span>双手叉腰:</span> <span className="text-white">后退</span></div>
                 </div>
             ) : (
                <>
                  <ProgressBar value={hudState.altitude} label={hudState.altitudeLocked ? "高度已锁定" : "调整中"} color="bg-sky-purple" isLocked={hudState.altitudeLocked} />
                  <div className="flex justify-between items-end mt-2">
                    <div className={clsx("text-[10px] font-mono leading-tight", hudState.altitudeLocked ? "text-red-300" : "text-white/40")}>
                      {hudState.altitudeLocked ? "右臂收回: 保持" : "右臂伸出: 调整"}
                    </div>
                    <div className="text-[9px] font-mono text-white/30 text-right">
                      <div>伸展度: {hudState.handRatio.toFixed(2)}</div>
                    </div>
                  </div>
                </>
             )}
          </div>
        </div>

        {/* Speed / Status Right */}
        <div className={clsx(
          "backdrop-blur-md p-4 rounded-xl flex flex-col gap-2 w-56 text-right border transition-all duration-300",
          hudState.isBoosting && !hudState.isGrounded 
            ? "bg-gradient-to-br from-red-950/60 to-orange-950/40 border-red-500/50 shadow-[0_0_20px_rgba(239,68,68,0.3)]" 
            : "bg-glass-black border-white/10"
        )}>
             <div className="flex items-center gap-2 justify-end mb-1">
               <span className={clsx(
                 "font-bold text-sm tracking-wider transition-colors",
                 hudState.isBoosting && !hudState.isGrounded ? "text-red-400" : "text-sky-gold"
               )}>速度</span>
               <Gauge size={18} className={hudState.isBoosting && !hudState.isGrounded ? "text-red-400" : "text-sky-gold"} />
             </div>
             
             {/* 大号速度显示 */}
             <div className={clsx(
               "text-2xl font-bold font-mono transition-colors",
               getSpeedTierColor(hudState.speedKmh)
             )}>
               {formatSpeed(hudState.speedKmh)}
               <span className="text-xs text-white/50 ml-1">km/h</span>
             </div>
             
             <ProgressBar 
                value={Math.min(1, hudState.speedKmh / 10000)} 
                label={hudState.isGrounded ? (hudState.speed < 0 ? "倒退中" : "移动速度") : "空速"} 
                color={hudState.isBoosting ? "bg-red-500" : "bg-sky-gold"} 
                isNegative={hudState.speed < 0}
                speedKmh={hudState.speedKmh}
             />
             
             {hudState.isBoosting && !hudState.isGrounded && (
               <div className="text-xs text-red-400 font-bold animate-pulse mt-1 flex items-center justify-end gap-1">
                 <Zap size={12} className="animate-bounce" />
                 极速模式激活
               </div>
             )}
             
             {/* 速度等级指示 */}
             {!hudState.isGrounded && hudState.speedKmh >= 2000 && (
               <div className={clsx(
                 "text-[10px] font-mono mt-1 uppercase tracking-wider",
                 hudState.speedKmh >= 8000 ? "text-red-400" : 
                 hudState.speedKmh >= 5000 ? "text-orange-400" : "text-yellow-400"
               )}>
                 {hudState.speedKmh >= 8000 ? "⚡ 极超音速" : 
                  hudState.speedKmh >= 5000 ? "🔥 超高速" : "⚡ 高速巡航"}
               </div>
             )}
        </div>
      </div>

      {/* Center Reticle */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-30">
        <div className={clsx("w-12 h-12 border rounded-full flex items-center justify-center transition-all duration-500", hudState.isGrounded ? "border-emerald-500/50 scale-75" : "border-white/50 scale-100")}>
          <div className={clsx("w-1 h-1 rounded-full", hudState.isGrounded ? "bg-emerald-400" : "bg-sky-cyan")} />
        </div>
        {/* Artificial Horizon Line - Only in Air */}
        {!hudState.isGrounded && (
          <div 
            className="w-32 h-[1px] bg-white/30 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transition-transform duration-100"
            style={{ transform: `translate(-50%, -50%) rotate(${hudState.yaw * 20}deg)` }} // Yaw here is the BANKING angle
          />
        )}
      </div>

      {/* Bottom Area */}
      <div className="flex justify-between items-end pb-2">
        
        {/* Left: Pose Visualizer (The Spirit Projection) */}
        <div className="relative w-40 h-48 bg-glass-black/50 border border-sky-cyan/20 backdrop-blur-md rounded-2xl overflow-hidden shadow-[0_0_20px_rgba(0,243,255,0.1)]">
           <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-sky-cyan to-transparent opacity-50" />
           <div className="p-2 absolute top-2 left-2 text-[10px] text-sky-cyan font-mono tracking-widest opacity-80">
              元神同步
           </div>
           <PoseVisualizer />
        </div>

        {/* Center: Flight Status */}
        <div className="flex items-center gap-8 bg-gradient-to-t from-black/80 to-transparent px-12 py-4 rounded-2xl">
           {hudState.isGrounded ? (
             <>
                <StatusItem 
                 active={Math.abs(hudState.yaw) > 0.3} 
                 icon={<Navigation2 className={hudState.yaw > 0 ? "rotate-45" : "-rotate-45"} />} 
                 label="转向" 
               />
               <StatusItem 
                 active={hudState.speed > 0.1} 
                 icon={<Footprints />} 
                 label="前进" 
               />
               <StatusItem 
                 active={hudState.speed < -0.1} 
                 icon={<ArrowDown />} 
                 label="后退" 
               />
             </>
           ) : (
             <>
               <StatusItem 
                 active={hudState.altitude > 0.4} 
                 icon={<Hand className="rotate-90" />} 
                 label="正在爬升" 
               />
               <StatusItem 
                 active={hudState.speed > 0.3} 
                 icon={<Zap />} 
                 label="推进中" 
               />
               <StatusItem 
                 active={Math.abs(hudState.yaw) > 0.3} 
                 icon={<Navigation2 className={hudState.yaw > 0 ? "rotate-45" : "-rotate-45"} />} 
                 label="正在转向" 
               />
             </>
           )}
        </div>

        {/* Right: Manual Button */}
        <div className="w-40 flex justify-end items-end pointer-events-auto -mr-2 -mb-7">
             <button 
                onClick={() => setGuideOpen(true)}
                className="group flex flex-col items-center gap-2 transition-transform duration-200 active:scale-95"
             >
                <div className="relative p-4 rounded-full bg-glass-black border border-white/20 group-hover:border-sky-gold group-hover:shadow-[0_0_15px_rgba(255,215,0,0.3)] transition-all duration-300">
                   <BookOpen size={24} className="text-white group-hover:text-sky-gold transition-colors" />
                   {/* Spinning Ring Effect */}
                   <div className="absolute inset-0 rounded-full border border-dashed border-white/30 animate-[spin_10s_linear_infinite] group-hover:border-sky-gold/50" />
                </div>
                <span className="font-tech text-xs tracking-[0.2em] text-white/50 group-hover:text-sky-gold uppercase">剑谱 · 指南</span>
             </button>
        </div> 
      </div>
    </div>
  );
};

const StatusItem: React.FC<{ active: boolean; icon: React.ReactNode; label: string }> = ({ active, icon, label }) => (
  <div className={clsx("flex flex-col items-center gap-1 transition-opacity duration-300", active ? "opacity-100 text-sky-cyan" : "opacity-30 text-gray-400")}>
    <div className={clsx("p-2 rounded-full border", active ? "border-sky-cyan bg-sky-cyan/10" : "border-gray-600")}>
      {icon}
    </div>
    <span className="text-[10px] uppercase font-bold tracking-wider">{label}</span>
  </div>
);

export default HUD;