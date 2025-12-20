import React, { Suspense } from 'react';
import { FlightProvider } from './context/FlightContext';
import { MapProvider } from './context/MapContext';
import { ViewModeProvider, useViewMode } from './context/ViewModeContext';
import { RealMapModeProvider } from './context/RealMapModeContext';
import { WeatherProvider } from './context/WeatherContext';
import { SpiritPointProvider } from './context/SpiritPointContext';
import WebcamController from './components/WebcamController';
import WorldScene from './components/World/Scene';
import HUD from './components/HUD/HUD';
import WeatherPanel from './components/HUD/WeatherPanel';
import Intro from './components/Intro';
import GestureGuide from './components/Guide/GestureGuide';
import ViewModeToggle from './components/ViewModeToggle';
import RealMapController from './components/Map/RealMapController';
import RealMapModeSelector from './components/Map/RealMapModeSelector';
import TravelModePanel from './components/Map/TravelModePanel';
import SpiritToggleButton from './components/HUD/SpiritToggleButton';
import SpiritEncounterUI from './components/HUD/SpiritEncounterUI';

const AppContent: React.FC = () => {
  const { viewMode } = useViewMode();
  
  // 调试日志：确认当前模式
  React.useEffect(() => {
    console.log('🖼️ AppContent 当前视图模式:', viewMode);
    console.log('🖼️ 将渲染:', viewMode === 'simulated' ? '程序化3D地形' : '真实地图');
  }, [viewMode]);
  
  return (
    <main className="relative w-full h-full overflow-hidden" style={{ backgroundColor: '#000' }}>
      {/* 模拟模式：程序化3D地形 - 默认显示 */}
      {viewMode === 'simulated' ? (
        <div className="absolute inset-0" style={{ zIndex: 1 }}>
          <Suspense fallback={
            <div className="absolute inset-0 flex items-center justify-center bg-black text-sky-cyan">
              <div className="text-center">
                <div className="text-2xl mb-2">Loading World Engine...</div>
                <div className="text-sm opacity-60">程序化地形加载中</div>
              </div>
            </div>
          }>
            <WorldScene />
          </Suspense>
        </div>
      ) : (
        <>
          {/* 真实模式：高德地图 */}
          <div 
            id="amap-container" 
            className="absolute inset-0"
            style={{ 
              width: '100%', 
              height: '100%',
              zIndex: 1,
              backgroundColor: '#1a1a1a'
            }}
          />
          
          {/* 真实模式下的3D叠加层（云海、粒子等） */}
          <div className="absolute inset-0" style={{ zIndex: 5, pointerEvents: 'none' }}>
            <Suspense fallback={null}>
              <WorldScene overlayOnly={true} />
            </Suspense>
          </div>
          
          {/* 真实模式地图控制器（独立于Canvas） */}
          <RealMapController />
        </>
      )}

      {/* AI Logic Layer */}
      <div style={{ zIndex: 15 }}>
        <WebcamController />
      </div>

      {/* UI Layer */}
      <div style={{ zIndex: 30 }}>
        <HUD />
        <WeatherPanel />
        <GestureGuide />
        <Intro />
        <ViewModeToggle />
        <RealMapModeSelector />
        <TravelModePanel />
        <SpiritToggleButton />
        <SpiritEncounterUI />
      </div>
      
      {/* Cinematic Overlays */}
      {/* 增强的边缘渐变，营造高空视野的深度感 */}
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/40 via-transparent to-sky-900/30" style={{ zIndex: 25 }} />
      <div 
        className="absolute inset-0 pointer-events-none" 
        style={{ 
          zIndex: 25,
          background: 'radial-gradient(circle at center, transparent 0%, transparent 50%, rgba(30, 58, 138, 0.2) 100%)'
        }} 
      />
      <div className="absolute inset-0 pointer-events-none opacity-[0.05] bg-[url('https://grainy-gradients.vercel.app/noise.svg')] mix-blend-overlay" style={{ zIndex: 25 }} />
    </main>
  );
};

const App: React.FC = () => {
  return (
    <FlightProvider>
      <ViewModeProvider>
        <RealMapModeProvider>
          <MapProvider>
            <WeatherProvider>
              <SpiritPointProvider>
                <AppContent />
              </SpiritPointProvider>
            </WeatherProvider>
          </MapProvider>
        </RealMapModeProvider>
      </ViewModeProvider>
    </FlightProvider>
  );
};

export default App;