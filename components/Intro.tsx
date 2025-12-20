import React, { useState } from 'react';
import { useFlight } from '../context/FlightContext';
import { Hand, AlertCircle, Loader2, Sparkles, Wind, Move, ChevronRight, Lock, Unlock, ArrowRightFromLine, ArrowLeftToLine, AlignCenterVertical, GitCommit } from 'lucide-react';

const Intro: React.FC = () => {
  const { isFlightActive, setFlightActive } = useFlight();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEnterFlight = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 640, height: 480 } 
      });
      stream.getTracks().forEach(track => track.stop());
      setFlightActive(true);
    } catch (err: any) {
      console.error("Camera permission failed:", err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
         setError("无法访问摄像头，请在浏览器设置中允许权限。");
      } else {
         setError("摄像头初始化失败，请检查设备设置。");
      }
      setIsLoading(false);
    }
  };

  if (isFlightActive) return null;

  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/80 backdrop-blur-md text-center p-8 overflow-hidden">
      
      {/* Background Ambience */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-to-tr from-sky-purple/20 via-sky-cyan/10 to-transparent rounded-full blur-[120px] pointer-events-none animate-pulse" />

      <div className="relative max-w-6xl w-full flex flex-col items-center z-10">
        
        {/* Title Section */}
        <div className="mb-14 animate-float relative">
           <div className="absolute -inset-10 bg-gradient-to-r from-sky-cyan/20 to-sky-purple/20 blur-3xl rounded-full opacity-50" />
           
           <h1 className="font-display font-black text-6xl md:text-9xl text-transparent bg-clip-text bg-gradient-to-br from-white via-sky-cyan to-sky-purple drop-shadow-[0_0_30px_rgba(0,243,255,0.4)] tracking-wider">
             飞跃世界
           </h1>
           <div className="flex items-center justify-center gap-4 mt-4">
             <div className="h-[1px] w-12 bg-gradient-to-r from-transparent to-sky-gold" />
             <h2 className="font-tech text-xl md:text-2xl text-sky-gold/90 tracking-[0.5em] uppercase font-light">
               SKYSWORD FLIGHT
             </h2>
             <div className="h-[1px] w-12 bg-gradient-to-l from-transparent to-sky-gold" />
           </div>
           
           <p className="font-tech text-white/60 mt-8 max-w-xl mx-auto text-lg tracking-wide leading-relaxed">
             突破现实束缚。仅需肢体动作与 AI 动作捕捉，即可在无尽的程序化世界中御剑翱翔。
           </p>
        </div>

        {/* Start Button - Visual Focus (CTA) */}
        <div className="relative group mb-16">
          <div className="absolute -inset-1 bg-gradient-to-r from-sky-cyan via-white to-sky-purple rounded-lg blur opacity-75 group-hover:opacity-100 transition duration-1000 group-hover:duration-200 animate-tilt"></div>
          <button 
            onClick={handleEnterFlight}
            disabled={isLoading}
            className="relative px-12 py-6 bg-sky-cyan rounded-sm leading-none flex items-center divide-x divide-gray-600 overflow-hidden animate-breathing disabled:animate-none disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {/* Shimmer Effect */}
            <div className="absolute inset-0 -translate-x-full group-hover:animate-shimmer bg-gradient-to-r from-transparent via-white/60 to-transparent skew-x-12 z-20 pointer-events-none" />

            <span className="flex items-center gap-4 px-6 text-black font-tech font-black text-2xl tracking-widest uppercase z-10">
              {isLoading ? <Loader2 className="animate-spin" /> : <Sparkles className="fill-black animate-pulse" />}
              {isLoading ? '正在初始化...' : '开启剑境'}
            </span>
            <span className="pl-6 text-black group-hover:translate-x-1 transition-transform duration-200 z-10">
               <ChevronRight size={32} strokeWidth={3} />
            </span>
          </button>
        </div>

        {/* Instruction Cards - UPDATED ICONS AND TEXT */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 w-full mb-8 px-4 md:px-0 opacity-80 hover:opacity-100 transition-opacity">
          <InstructionCard 
            icon={<AlignCenterVertical className="text-emerald-400" size={32} />}
            title="起飞/降落"
            subtitle="双手 · 合十"
            desc="双手在胸前合十（结印）即可在飞行模式与地面模式间切换。"
            delay="0s"
          />
          <InstructionCard 
            icon={<div className="flex gap-1"><ArrowRightFromLine className="text-sky-cyan" size={32} /> <Unlock size={16} className="text-white/50"/></div>}
            title="高度控制"
            subtitle="右手 · 伸展/收回"
            desc="[飞行] 右手伸出可调整高度，收回贴近身体则锁定高度。"
            delay="0.1s"
          />
           <InstructionCard 
            icon={<Wind className="text-sky-gold" size={32} />}
            title="前进/奔跑"
            subtitle="双臂 · 张开"
            desc="[通用] 张开双臂向前移动。张得越开速度越快。"
            delay="0.2s"
          />
          <InstructionCard 
            icon={<GitCommit className="text-red-400" size={32} />}
            title="后退"
            subtitle="双手 · 叉腰"
            desc="[地面] 双手叉腰即可向后退步。"
            delay="0.3s"
          />
          <InstructionCard 
            icon={<Move className="text-white" size={32} />}
            title="转向"
            subtitle="身体 · 倾斜"
            desc="身体左右倾斜控制方向。地面模式下转向更灵敏。"
            delay="0.4s"
          />
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 font-tech bg-red-950/80 border border-red-500/50 p-4 rounded-lg flex items-center justify-center gap-3 text-red-200 max-w-lg mx-auto backdrop-blur-xl animate-in fade-in slide-in-from-bottom-4">
            <AlertCircle className="shrink-0" />
            <p className="text-lg">{error}</p>
          </div>
        )}
        
        <div className="mt-8 flex gap-8 text-white/20 font-tech text-xs uppercase tracking-[0.2em]">
           <span>需开启摄像头权限</span>
           <span>•</span>
           <span>Edge AI 边缘计算</span>
           <span>•</span>
           <span>WebGL 2.0 渲染</span>
        </div>
      </div>
    </div>
  );
};

const InstructionCard: React.FC<{ icon: React.ReactNode; title: string; subtitle: string; desc: string; delay: string }> = ({ icon, title, subtitle, desc, delay }) => (
  <div 
    className="relative p-[1px] rounded-xl bg-gradient-to-b from-white/10 to-transparent hover:from-sky-cyan/30 hover:to-transparent transition-all duration-300"
    style={{ animationDelay: delay }}
  >
    <div className="relative h-full bg-black/60 backdrop-blur-md rounded-xl p-4 md:p-6 flex flex-col items-center text-center">
      <div className="mb-4 p-3 rounded-full bg-white/5 border border-white/10 text-white">
        {icon}
      </div>
      <h3 className="font-display text-lg md:text-xl font-bold text-white mb-1">{title}</h3>
      <div className="text-[10px] font-tech font-bold text-sky-cyan/80 uppercase tracking-widest mb-3">{subtitle}</div>
      <p className="font-tech text-gray-400 text-xs md:text-sm leading-relaxed">{desc}</p>
    </div>
  </div>
);

export default Intro;