import React from 'react';
import { useFlight } from '../../context/FlightContext';
import { X, Hand, Wind, Move, Lock, Zap, ArrowDown, Footprints, Repeat, ChevronsRight, Eye, Shield } from 'lucide-react';
import clsx from 'clsx';

const GestureGuide: React.FC = () => {
  const { isGuideOpen, setGuideOpen } = useFlight();

  if (!isGuideOpen) return null;

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xl animate-in fade-in duration-300">
      {/* Background Decor */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
         <div className="absolute -top-20 -right-20 w-96 h-96 bg-sky-purple/20 rounded-full blur-[100px]" />
         <div className="absolute -bottom-20 -left-20 w-96 h-96 bg-sky-cyan/20 rounded-full blur-[100px]" />
         <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10 mix-blend-overlay" />
      </div>

      <div className="relative w-full max-w-6xl h-[90vh] flex flex-col bg-glass-black border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between p-8 border-b border-white/10 bg-gradient-to-r from-black/50 via-white/5 to-black/50">
          <div>
            <h2 className="font-display text-4xl text-transparent bg-clip-text bg-gradient-to-r from-sky-cyan to-sky-purple tracking-widest drop-shadow-[0_0_10px_rgba(0,243,255,0.3)]">
              万法归一 · 操控剑谱
            </h2>
            <p className="font-tech text-sky-gold/70 tracking-[0.3em] text-sm mt-2 uppercase">
              Neuro-Kinetic Flight Manual
            </p>
          </div>
          <button 
            onClick={() => setGuideOpen(false)}
            className="p-3 rounded-full border border-white/20 hover:bg-white/10 hover:border-sky-cyan text-white transition-all duration-300 group"
          >
            <X size={24} className="group-hover:rotate-90 transition-transform" />
          </button>
        </div>

        {/* Content Scroll Area */}
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Column 1: Universal */}
            <div className="space-y-6">
              <SectionHeader title="基础身法" subtitle="Universal Basics" color="text-white" />
              
              <ActionCard 
                icon={<Repeat />}
                title="天地切换"
                subtitle="Toggle Mode"
                trigger="双手合十 (结印)"
                desc="在胸前双手合十保持 1 秒，即可在「御剑飞行」与「地面行走」模式间切换。"
                color="border-white/20"
              />

              <ActionCard 
                icon={<Eye />}
                title="心眼御气"
                subtitle="Steering"
                trigger="转头 / 身体倾斜"
                desc="[累积转向] 转头或倾斜身体时持续转向，头回正后方向保持不变。转向速度与偏转幅度成正比。"
                color="border-sky-cyan/30"
              />
            </div>

            {/* Column 2: Flight */}
            <div className="space-y-6">
              <SectionHeader title="御剑术" subtitle="Flight Mode" color="text-sky-purple" />
              
              <ActionCard 
                icon={<Wind />}
                title="御风而行"
                subtitle="Acceleration"
                trigger="双臂张开"
                desc="像鸟儿滑翔一样张开双臂。张开幅度决定飞行速度。"
                color="border-sky-purple/30"
              />

              <ActionCard 
                icon={<div className="flex"><ArrowDown size={16} className="rotate-180"/><Hand size={16} /></div>}
                title="升降控制"
                subtitle="Altitude"
                trigger="右手 · 伸缩"
                desc="右手举起或下压控制高度。手腕高于肩膀时爬升，低于肩膀时下降。"
                color="border-sky-purple/30"
              />

              <ActionCard 
                icon={<Lock size={18} />}
                title="高度锁定"
                subtitle="Altitude Lock"
                trigger="右臂收回"
                desc="将右臂收回贴近身体，系统自动锁定当前高度，解放右手。"
                color="border-red-400/30"
              />
              
              <ActionCard 
                icon={<Zap size={18} />}
                title="极速突进"
                subtitle="Turbo Boost"
                trigger="左手高举"
                desc="高举左手激活推进器，瞬间提升 50% 飞行速度与视野范围。"
                color="border-sky-gold/30"
              />
            </div>

            {/* Column 3: Ground */}
            <div className="space-y-6">
              <SectionHeader title="踏云步" subtitle="Ground Mode" color="text-emerald-400" />
              
              <ActionCard 
                icon={<Footprints />}
                title="疾行"
                subtitle="Run / Walk"
                trigger="双臂张开"
                desc="张开双臂即可向前奔跑。手臂放下自然下垂则停止移动。"
                color="border-emerald-400/30"
              />

              <ActionCard 
                icon={<ArrowDown />}
                title="后撤步"
                subtitle="Retreat"
                trigger="双手叉腰"
                desc="双手置于髋部（叉腰），角色将向后缓慢退步。"
                color="border-emerald-400/30"
              />

               <ActionCard 
                icon={<ChevronsRight />}
                title="原地回旋"
                subtitle="Pivot"
                trigger="静止 + 倾斜"
                desc="停止移动时身体倾斜，可原地 360 度旋转观察周围环境。"
                color="border-emerald-400/30"
              />
            </div>

          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-white/10 bg-black/40 flex justify-center text-white/30 font-tech text-xs tracking-widest uppercase">
           System Status: Online // Motion Capture Active
        </div>

      </div>
    </div>
  );
};

const SectionHeader: React.FC<{ title: string; subtitle: string; color: string }> = ({ title, subtitle, color }) => (
  <div className="flex items-end gap-4 mb-4 border-b border-white/10 pb-2">
    <h3 className={clsx("font-display text-2xl font-bold", color)}>{title}</h3>
    <span className="font-tech text-white/40 text-sm uppercase tracking-wider pb-1">{subtitle}</span>
  </div>
);

const ActionCard: React.FC<{ icon: React.ReactNode; title: string; subtitle: string; trigger: string; desc: string; color: string }> = ({ icon, title, subtitle, trigger, desc, color }) => (
  <div className={clsx("group relative p-5 rounded-xl border bg-gradient-to-br from-white/5 to-transparent hover:from-white/10 transition-all duration-300", color)}>
    {/* Glow Effect */}
    <div className="absolute inset-0 opacity-0 group-hover:opacity-10 bg-white blur-xl transition-opacity duration-500" />
    
    <div className="relative flex gap-4">
      <div className="shrink-0 w-12 h-12 rounded-lg bg-black/50 flex items-center justify-center border border-white/10 text-white group-hover:scale-110 transition-transform duration-300 group-hover:text-sky-cyan">
        {icon}
      </div>
      <div>
        <div className="flex justify-between items-start mb-1">
          <h4 className="font-bold text-white text-lg">{title}</h4>
          <span className="text-[10px] font-tech text-white/40 border border-white/10 px-2 py-0.5 rounded uppercase">{subtitle}</span>
        </div>
        <div className="text-sky-cyan font-mono text-xs mb-2 flex items-center gap-2">
           <div className="w-1.5 h-1.5 rounded-full bg-sky-cyan animate-pulse" />
           {trigger}
        </div>
        <p className="text-sm text-gray-400 leading-relaxed font-sans opacity-80 group-hover:opacity-100 transition-opacity">
          {desc}
        </p>
      </div>
    </div>
  </div>
);

export default GestureGuide;