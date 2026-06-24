import React, { useState, useEffect } from 'react';
import { Sparkles, Info, ArrowUp, ArrowDown, HelpCircle, Compass } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { InteractionMetrics, PorcelainWare } from './types';
import { porcelainData } from './porcelainData';
import ThreeExhibitionHall from './components/ThreeExhibitionHall';
import CameraInteractionEngine from './components/CameraInteractionEngine';
import DetailPopup from './components/DetailPopup';
import InteractiveCrackleOverlay from './components/InteractiveCrackleOverlay';

export default function App() {
  const [metrics, setMetrics] = useState<InteractionMetrics>({
    contourActivity: 0,
    handHeight: 0,
    swipeDirection: 'none',
    swipeVelocity: 0,
    bodyPresence: true,
    hologramHealth: 1.0,
    glazeDepth: 0.0,
    particleCohesion: 1.0,
  });

  const [selectedWare, setSelectedWare] = useState<PorcelainWare>(porcelainData[0]);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [useWebcam, setUseWebcam] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0.0); // 0 to 1 based on depth
  const [showSwipeIndicator, setShowSwipeIndicator] = useState(false);

  // Sync scroll wheel events to camera gallery roaming (3D stack parallax)
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      setScrollProgress(prev => {
        const next = prev + e.deltaY * 0.0006;
        return Math.max(0, Math.min(1.0, next));
      });
    };
    window.addEventListener('wheel', handleWheel, { passive: true });
    return () => window.removeEventListener('wheel', handleWheel);
  }, []);

  // Sync touch swipe for mobile gallery roaming
  useEffect(() => {
    let startY = 0;
    const handleTouchStart = (e: TouchEvent) => {
      startY = e.touches[0].clientY;
    };
    const handleTouchMove = (e: TouchEvent) => {
      const currentY = e.touches[0].clientY;
      const dy = startY - currentY;
      startY = currentY;
      setScrollProgress(prev => {
        const next = prev + dy * 0.003;
        return Math.max(0, Math.min(1.0, next));
      });
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });

    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
    };
  }, []);

  // Show a quick, satisfying flash toast when swipe is detected
  useEffect(() => {
    if (metrics.swipeDirection !== 'none') {
      setShowSwipeIndicator(true);
      const t = setTimeout(() => {
        setShowSwipeIndicator(false);
      }, 1000);
      return () => clearTimeout(t);
    }
  }, [metrics.swipeDirection]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#dbe3e0] flex flex-col md:flex-row font-sans text-[#2f3e39] select-none">
      {/* 1. Procedural Celadon Cracks overlay (Interaction layer) */}
      <InteractiveCrackleOverlay metrics={metrics} />

      {/* 2. Interactive Three.js virtual exhibition background */}
      <ThreeExhibitionHall
        metrics={metrics}
        selectedWare={selectedWare}
        onSelectWare={setSelectedWare}
        scrollProgress={scrollProgress}
        onOpenDetails={(ware) => {
          setSelectedWare(ware);
          setIsDetailOpen(true);
        }}
      />

      {/* 3. Aesthetic Floating Lyrics/Quotes in Negative Space (Top-right & Bottom-right margin) */}
      <div className="absolute top-8 right-8 text-right pointer-events-none z-20 flex flex-col items-end gap-1 select-none">
        <span className="font-serif text-sm md:text-base text-[#5f8776]/50 tracking-[0.3em] font-medium leading-relaxed">
          雨过天青云破处
        </span>
        <span className="font-serif text-xs text-[#5f8776]/35 tracking-[0.2em]">
          这般颜色做将来
        </span>
      </div>

      <div className="absolute bottom-8 right-8 text-right pointer-events-none z-20 flex flex-col items-end gap-1 select-none">
        <span className="font-serif text-sm md:text-base text-[#5f8776]/40 tracking-[0.25em] font-medium">
          大巧若拙 · 极致简约
        </span>
        <span className="text-[10px] font-mono text-[#5f8776]/30 tracking-widest mt-1">
          THE ART OF SONG PORCELAIN
        </span>
      </div>

      {/* 4. Left Sidebar - Interactive Exhibition Console (Glassmorphic Pane) */}
      <div className="relative z-40 w-full md:w-[420px] h-1/2 md:h-full bg-white/40 backdrop-blur-xl border-b md:border-b-0 md:border-r border-[#5f8776]/10 flex flex-col justify-between overflow-y-auto shrink-0 shadow-2xl pointer-events-auto">
        
        {/* Header Branding */}
        <div className="p-6 md:p-8 flex flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#5f8776]" />
            <span className="text-[10px] font-mono font-bold tracking-[0.25em] text-[#5f8776] uppercase">
              AI INNOVATION EXHIBITION
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-serif font-bold tracking-wider text-[#2f3e39] leading-tight">
            宋瓷数智非遗 · 交互体验馆
          </h1>
          <p className="text-xs font-sans text-gray-500 leading-relaxed font-normal">
            融合现代计算机视觉与大宋美学。本页所有交互均支持真实摄像头捕捉以及下方仿真控制板双重操作，完美复现宋代青瓷的釉质演变与冰裂纹生态。
          </p>
        </div>

        {/* Middle Module: Webcam Analyzer & Simulation Controller */}
        <div className="px-6 md:px-8 pb-4 flex flex-col gap-6">
          <CameraInteractionEngine
            metrics={metrics}
            setMetrics={setMetrics}
            useWebcam={useWebcam}
            setUseWebcam={setUseWebcam}
          />
        </div>

        {/* Bottom Module: Interactive Cheat-Sheet */}
        <div className="p-6 md:p-8 bg-[#5f8776]/5 border-t border-[#5f8776]/10 flex flex-col gap-3">
          <h4 className="text-[10px] font-mono font-bold tracking-widest text-[#2f3e39] flex items-center gap-1.5 uppercase">
            <HelpCircle className="w-3.5 h-3.5 text-[#5f8776]" />
            HOW TO INTERACT · 交互指引
          </h4>
          <div className="grid grid-cols-2 gap-3 text-[11px] font-sans text-gray-500 leading-relaxed">
            <div className="flex flex-col gap-0.5">
              <span className="font-semibold text-gray-700">1. 冰裂纹触发生长</span>
              <span>移动身体或在屏幕上点击/拖拽，触发金丝铁线。</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-semibold text-gray-700">2. 釉层高低厚润</span>
              <span>手掌升高，则青釉层厚度加深，降低则折射淡雅。</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-semibold text-gray-700">3. 粒子聚散有序</span>
              <span>手势左/右划动，触发星空釉彩离子散射与汇聚。</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-semibold text-gray-700">4. 离场粒子破碎</span>
              <span>摄像头无人或关闭在场状态，青瓷瞬间飘落瓦解。</span>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Upper Floating Dashboard (On Main 3D Stage) */}
      <div className="absolute top-6 left-6 md:left-[444px] right-6 z-40 flex justify-between items-center pointer-events-none">
        
        {/* Active Exhibit Details Indicator */}
        <div className="flex items-center gap-4 bg-white/75 backdrop-blur-md border border-[#5f8776]/10 px-5 py-3 rounded-2xl shadow-sm pointer-events-auto">
          <div className="flex flex-col">
            <span className="text-[9px] font-sans font-semibold tracking-wider text-[#5f8776] uppercase">
              {selectedWare.kiln} · CURRENT CENTER
            </span>
            <span className="text-sm font-serif font-bold text-[#2f3e39] mt-0.5">
              {selectedWare.chineseName}
            </span>
          </div>
          <button
            onClick={() => setIsDetailOpen(true)}
            className="p-2 rounded-xl bg-[#5f8776]/10 hover:bg-[#5f8776]/20 text-[#5f8776] hover:scale-105 cursor-pointer transition-all flex items-center gap-1.5 text-xs font-sans font-medium"
          >
            <Info className="w-4 h-4" />
            EXAMINE · 考据
          </button>
        </div>

        {/* Gallery Corridor Scroll / Roam Progress Controller */}
        <div className="hidden lg:flex items-center gap-3 bg-white/75 backdrop-blur-md border border-[#5f8776]/10 px-4 py-2.5 rounded-2xl shadow-sm pointer-events-auto select-none">
          <Compass className="w-4 h-4 text-[#5f8776] shrink-0" />
          <div className="flex flex-col">
            <span className="text-[8px] font-sans font-semibold text-gray-400 uppercase">Gallery Depth · 走廊深度</span>
            <div className="flex items-center gap-2 mt-0.5">
              <button
                onClick={() => setScrollProgress(prev => Math.max(0, prev - 0.1))}
                className="p-1 rounded-md hover:bg-slate-100 cursor-pointer text-[#5f8776]"
                title="Roam backward"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={scrollProgress}
                onChange={(e) => setScrollProgress(parseFloat(e.target.value))}
                className="w-24 accent-[#5f8776] cursor-pointer h-1 bg-slate-200 rounded"
              />
              <button
                onClick={() => setScrollProgress(prev => Math.min(1.0, prev + 0.1))}
                className="p-1 rounded-md hover:bg-slate-100 cursor-pointer text-[#5f8776]"
                title="Roam forward"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 6. Live Gesture Action Toast Overlays (Dynamic Feedback) */}
      <AnimatePresence>
        {showSwipeIndicator && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: -20 }}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-50 bg-[#3a4e45]/90 backdrop-blur-md text-white border border-[#5f8776]/20 px-6 py-3.5 rounded-2xl flex items-center gap-3 shadow-[0_10px_30px_rgba(95,135,118,0.3)] pointer-events-none"
          >
            <Sparkles className="w-5 h-5 text-[#dfb85e] animate-bounce" />
            <div className="flex flex-col">
              <span className="text-xs font-serif font-semibold tracking-wide">
                SWIPE GESTURE DETECTED · 触发横扫划动
              </span>
              <span className="text-[10px] font-sans text-[#c4ded3] mt-0.5">
                Glaze particles dispersed & scattering across the screen orderely.
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 7. Detailed Culture Modal (Examine Popup) */}
      <AnimatePresence>
        {isDetailOpen && (
          <DetailPopup
            ware={selectedWare}
            onClose={() => setIsDetailOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
